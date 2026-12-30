-- Idioma de la invitación de socio y estado de la zona de socios
-- (primeros pasos vistos y condiciones de alquiler aceptadas).
ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS locale text NOT NULL DEFAULT 'es';
ALTER TABLE public.invitations DROP CONSTRAINT IF EXISTS invitations_locale_check;
ALTER TABLE public.invitations
  ADD CONSTRAINT invitations_locale_check CHECK (locale IN ('es', 'ca', 'en'));

CREATE TABLE IF NOT EXISTS public.member_state (
  user_id uuid PRIMARY KEY,
  onboarded_at timestamptz,
  rental_terms_version integer,
  rental_terms_accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.member_state FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.member_state TO service_role;
ALTER TABLE public.member_state ENABLE ROW LEVEL SECURITY;

-- Los socios que ya existían no ven la guía de primeros pasos automáticamente.
INSERT INTO public.member_state (user_id, onboarded_at)
SELECT id, now() FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;
