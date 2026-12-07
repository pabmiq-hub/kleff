-- Solidario (aportaciones benéficas con rifa). Service-role only: el público y el panel pasan por funciones de servidor.
CREATE TABLE IF NOT EXISTS public.solidario_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  event_date timestamptz,
  location text,
  cover_url text,
  description text NOT NULL DEFAULT '',
  payment_info text NOT NULL DEFAULT '',
  legal_info text NOT NULL DEFAULT '',
  prizes_intro text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','open','closed')),
  euros_per_ticket numeric(10,2) NOT NULL DEFAULT 3 CHECK (euros_per_ticket > 0),
  bonus_enabled boolean NOT NULL DEFAULT false,
  bonus_every numeric(10,2) NOT NULL DEFAULT 10 CHECK (bonus_every > 0),
  bonus_tickets int NOT NULL DEFAULT 1 CHECK (bonus_tickets BETWEEN 1 AND 100),
  results_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.solidario_donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.solidario_events(id) ON DELETE CASCADE,
  nickname text NOT NULL,
  email text NOT NULL,
  email_key text NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','cancelled')),
  is_repeat boolean NOT NULL DEFAULT false,
  reminders int NOT NULL DEFAULT 0,
  reminder_sent_at timestamptz,
  tickets_email_sent_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS solidario_donations_event_idx ON public.solidario_donations(event_id, email_key);
CREATE TABLE IF NOT EXISTS public.solidario_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.solidario_events(id) ON DELETE CASCADE,
  email_key text NOT NULL,
  number int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, number)
);
CREATE INDEX IF NOT EXISTS solidario_tickets_person_idx ON public.solidario_tickets(event_id, email_key);
CREATE TABLE IF NOT EXISTS public.solidario_prizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.solidario_events(id) ON DELETE CASCADE,
  title text NOT NULL,
  donor text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  image_url text,
  sort_order int NOT NULL DEFAULT 0,
  winner_ticket_id uuid UNIQUE REFERENCES public.solidario_tickets(id) ON DELETE SET NULL,
  drawn_at timestamptz,
  winner_notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS solidario_prizes_event_idx ON public.solidario_prizes(event_id);

-- Ajusta los números de una persona a lo que le corresponde por su total validado, bajo bloqueo de la edición.
-- La fórmula es la misma que ticketsFor() en src/lib/solidario.ts. Nunca retira un número ya premiado.
CREATE OR REPLACE FUNCTION public.solidario_sync_tickets(_event uuid, _email_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ev record; total numeric; target int; have int; n int; i int; added int[] := '{}'; removed int[];
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('solidario:' || _event::text));
  SELECT euros_per_ticket, bonus_enabled, bonus_every, bonus_tickets INTO ev FROM solidario_events WHERE id = _event;
  IF NOT FOUND THEN RAISE EXCEPTION 'solidario event not found'; END IF;
  SELECT coalesce(sum(amount),0) INTO total FROM solidario_donations WHERE event_id = _event AND email_key = _email_key AND status = 'confirmed';
  target := floor(total / ev.euros_per_ticket)::int
    + CASE WHEN ev.bonus_enabled THEN floor(total / ev.bonus_every)::int * ev.bonus_tickets ELSE 0 END;
  SELECT count(*) INTO have FROM solidario_tickets WHERE event_id = _event AND email_key = _email_key;
  IF target > have THEN
    SELECT coalesce(max(number),0) INTO n FROM solidario_tickets WHERE event_id = _event;
    FOR i IN 1..(target - have) LOOP
      n := n + 1;
      INSERT INTO solidario_tickets(event_id, email_key, number) VALUES (_event, _email_key, n);
      added := added || n;
    END LOOP;
  ELSIF target < have THEN
    WITH del AS (
      DELETE FROM solidario_tickets WHERE id IN (
        SELECT t.id FROM solidario_tickets t
        WHERE t.event_id = _event AND t.email_key = _email_key
          AND NOT EXISTS (SELECT 1 FROM solidario_prizes p WHERE p.winner_ticket_id = t.id)
        ORDER BY t.number DESC LIMIT (have - target)
      ) RETURNING number
    ) SELECT array_agg(number) INTO removed FROM del;
  END IF;
  RETURN jsonb_build_object('added', added, 'removed', coalesce(removed, '{}'::int[]), 'total', total);
END $$;
REVOKE ALL ON FUNCTION public.solidario_sync_tickets(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.solidario_sync_tickets(uuid,text) TO service_role;

GRANT ALL ON public.solidario_events, public.solidario_donations, public.solidario_tickets, public.solidario_prizes TO service_role;
ALTER TABLE public.solidario_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solidario_donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solidario_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solidario_prizes ENABLE ROW LEVEL SECURITY;
