CREATE TABLE IF NOT EXISTS public.kon_reminder_claims (
  event_id uuid NOT NULL REFERENCES public.kon_events(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL REFERENCES public.kon_participants(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'retry')),
  attempts integer NOT NULL DEFAULT 1,
  due_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, participant_id)
);
GRANT ALL ON public.kon_reminder_claims TO service_role;
ALTER TABLE public.kon_reminder_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kon_events ALTER COLUMN reminder_mode SET DEFAULT '24h';