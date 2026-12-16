-- Formas de abono: se añaden PayPal y Otros, y cada edición elige cuáles ofrece su formulario.
-- Las ediciones que ya existen conservan las tres de siempre; las nuevas empiezan con todas.
ALTER TABLE public.solidario_donations DROP CONSTRAINT IF EXISTS solidario_donations_payment_method_check;
ALTER TABLE public.solidario_donations ADD CONSTRAINT solidario_donations_payment_method_check
  CHECK (payment_method IN ('transfer','bizum','cash','paypal','other'));

ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS payment_methods text[] NOT NULL DEFAULT '{transfer,bizum,cash}';
ALTER TABLE public.solidario_events ALTER COLUMN payment_methods SET DEFAULT '{transfer,bizum,cash,paypal,other}';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'solidario_events_payment_methods_check') THEN
    ALTER TABLE public.solidario_events ADD CONSTRAINT solidario_events_payment_methods_check
      CHECK (cardinality(payment_methods) >= 1 AND payment_methods <@ ARRAY['transfer','bizum','cash','paypal','other']);
  END IF;
END $$;
