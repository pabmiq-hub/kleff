-- Inscripciones con varias fechas: event_date/event_location siguen siendo la
-- primera fecha; aquí van solo las fechas adicionales, cada una con su lugar
-- opcional: [{ "starts_at": "<ISO>", "location": "<texto>" | null }].
ALTER TABLE public.registration_forms
  ADD COLUMN IF NOT EXISTS extra_sessions jsonb NOT NULL DEFAULT '[]'::jsonb;
