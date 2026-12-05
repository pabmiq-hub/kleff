CREATE TABLE IF NOT EXISTS public.kon_profile_recovery_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.kon_profile_recovery_codes TO service_role;
ALTER TABLE public.kon_profile_recovery_codes ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS kon_profile_recovery_codes_email_idx ON public.kon_profile_recovery_codes (email, created_at DESC);
CREATE INDEX IF NOT EXISTS kon_participants_email_lower_idx ON public.kon_participants (lower(email));