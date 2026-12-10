-- Solidario: premios con varias unidades, entidades colaboradoras con logo y aviso «muchos más por llegar».
-- Cada unidad de un premio se sortea por separado; un número sigue optando a un solo premio (ticket_id único).
ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS more_prizes_coming boolean NOT NULL DEFAULT false;
ALTER TABLE public.solidario_prizes ADD COLUMN IF NOT EXISTS units int NOT NULL DEFAULT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'solidario_prizes_units_check') THEN
    ALTER TABLE public.solidario_prizes ADD CONSTRAINT solidario_prizes_units_check CHECK (units BETWEEN 1 AND 99);
  END IF;
END $$;

-- Un resultado por unidad sorteada. (prize_id, unit) único: dos sorteos simultáneos no se llevan la misma unidad.
CREATE TABLE IF NOT EXISTS public.solidario_prize_wins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prize_id uuid NOT NULL REFERENCES public.solidario_prizes(id) ON DELETE CASCADE,
  ticket_id uuid NOT NULL UNIQUE REFERENCES public.solidario_tickets(id) ON DELETE CASCADE,
  unit int NOT NULL CHECK (unit >= 1),
  drawn_at timestamptz NOT NULL DEFAULT now(),
  notified_at timestamptz,
  UNIQUE (prize_id, unit)
);
GRANT ALL ON public.solidario_prize_wins TO service_role;
ALTER TABLE public.solidario_prize_wins ENABLE ROW LEVEL SECURITY;

-- Los resultados ya sorteados pasan a la tabla nueva.
INSERT INTO public.solidario_prize_wins (prize_id, ticket_id, unit, drawn_at, notified_at)
SELECT id, winner_ticket_id, 1, coalesce(drawn_at, now()), winner_notified_at
FROM public.solidario_prizes WHERE winner_ticket_id IS NOT NULL
ON CONFLICT DO NOTHING;
COMMENT ON COLUMN public.solidario_prizes.winner_ticket_id IS 'DEPRECATED: replaced by solidario_prize_wins';
COMMENT ON COLUMN public.solidario_prizes.drawn_at IS 'DEPRECATED: replaced by solidario_prize_wins.drawn_at';
COMMENT ON COLUMN public.solidario_prizes.winner_notified_at IS 'DEPRECATED: replaced by solidario_prize_wins.notified_at';

-- Entidades que han donado: nombre, logo y web. Se muestran en el formulario y en la página de premios.
CREATE TABLE IF NOT EXISTS public.solidario_sponsors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.solidario_events(id) ON DELETE CASCADE,
  name text NOT NULL,
  logo_url text,
  website text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS solidario_sponsors_event_idx ON public.solidario_sponsors(event_id);
GRANT ALL ON public.solidario_sponsors TO service_role;
ALTER TABLE public.solidario_sponsors ENABLE ROW LEVEL SECURITY;

-- Misma función que en db/solidario.sql; ahora un número premiado es el que figura en solidario_prize_wins
-- (se sigue mirando la columna antigua por si queda algún resultado sin pasar).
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
          AND NOT EXISTS (SELECT 1 FROM solidario_prize_wins w WHERE w.ticket_id = t.id)
          AND NOT EXISTS (SELECT 1 FROM solidario_prizes p WHERE p.winner_ticket_id = t.id)
        ORDER BY t.number DESC LIMIT (have - target)
      ) RETURNING number
    ) SELECT array_agg(number) INTO removed FROM del;
  END IF;
  RETURN jsonb_build_object('added', added, 'removed', coalesce(removed, '{}'::int[]), 'total', total);
END $$;
REVOKE ALL ON FUNCTION public.solidario_sync_tickets(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.solidario_sync_tickets(uuid,text) TO service_role;
