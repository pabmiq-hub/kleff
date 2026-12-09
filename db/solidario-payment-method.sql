-- Cómo dice la persona que hará el abono (transferencia, Bizum o efectivo).
-- Es solo informativo para saber dónde buscar el pago: validar sigue siendo manual.
-- Vacío en las aportaciones anteriores y en las altas manuales sin indicar.
ALTER TABLE public.solidario_donations ADD COLUMN IF NOT EXISTS payment_method text;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'solidario_donations_payment_method_check') THEN
    ALTER TABLE public.solidario_donations ADD CONSTRAINT solidario_donations_payment_method_check CHECK (payment_method IN ('transfer','bizum','cash'));
  END IF;
END $$;
