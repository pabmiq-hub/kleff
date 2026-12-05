ALTER TABLE public.kon_participants ADD COLUMN IF NOT EXISTS first_name text, ADD COLUMN IF NOT EXISTS last_name text;
ALTER TABLE public.kon_event_waitlist ADD COLUMN IF NOT EXISTS first_name text, ADD COLUMN IF NOT EXISTS last_name text;
COMMENT ON COLUMN public.kon_participants.first_name IS 'Explicit given name supplied at registration; NULL for unreviewed historical names.';
COMMENT ON COLUMN public.kon_participants.last_name IS 'Explicit surname supplied at registration; original name remains available.';