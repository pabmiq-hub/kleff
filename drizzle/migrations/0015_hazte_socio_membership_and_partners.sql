DO $$
BEGIN
  IF to_regclass('public.cuentas_colaboracion') IS NOT NULL THEN
    ALTER TABLE public.cuentas_colaboracion
      ADD COLUMN IF NOT EXISTS logo_url text,
      ADD COLUMN IF NOT EXISTS descuento_porcentaje numeric(5,2),
      ADD COLUMN IF NOT EXISTS activa boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS web_url text;

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'cuentas_colaboracion_descuento_check'
    ) THEN
      ALTER TABLE public.cuentas_colaboracion
        ADD CONSTRAINT cuentas_colaboracion_descuento_check
        CHECK (descuento_porcentaje IS NULL OR (descuento_porcentaje >= 0 AND descuento_porcentaje <= 100));
    END IF;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.membership_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  notes text,
  locale text NOT NULL DEFAULT 'es' CHECK (locale IN ('es', 'ca', 'en')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  invitation_id uuid REFERENCES public.invitations(id) ON DELETE SET NULL,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS membership_applications_status_created_idx
  ON public.membership_applications (status, created_at DESC);

CREATE INDEX IF NOT EXISTS membership_applications_email_idx
  ON public.membership_applications (lower(email));

GRANT ALL ON public.membership_applications TO service_role;

ALTER TABLE public.membership_applications ENABLE ROW LEVEL SECURITY;