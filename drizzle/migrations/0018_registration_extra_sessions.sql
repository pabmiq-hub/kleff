ALTER TABLE public.registration_forms
  ADD COLUMN IF NOT EXISTS extra_sessions jsonb NOT NULL DEFAULT '[]'::jsonb;