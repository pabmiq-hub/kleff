ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.solidario_prizes ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.solidario_donations ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'es';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'solidario_donations_language_check') THEN
    ALTER TABLE public.solidario_donations ADD CONSTRAINT solidario_donations_language_check CHECK (language IN ('es','ca','en'));
  END IF;
END $$;