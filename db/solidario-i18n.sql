-- Solidario en castellano, catalán e inglés sin duplicar ediciones.
-- El castellano vive en las columnas de siempre; i18n guarda solo las traducciones
-- ({"ca": {...}, "en": {...}}) y lo que falte se muestra en castellano.
ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.solidario_prizes ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;
-- Idioma en el que la persona rellenó el formulario: sus correos salen en ese idioma.
ALTER TABLE public.solidario_donations ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'es';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'solidario_donations_language_check') THEN
    ALTER TABLE public.solidario_donations ADD CONSTRAINT solidario_donations_language_check CHECK (language IN ('es','ca','en'));
  END IF;
END $$;
