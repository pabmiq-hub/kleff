-- Solidario: número de caja para la entrega física de los premios.
-- box_start es la primera caja del premio; con varias unidades ocupa box_start … box_start + units - 1 (la unidad n es la caja box_start + n - 1).
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE public.solidario_prizes ADD COLUMN IF NOT EXISTS box_start int;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'solidario_prizes_box_start_check') THEN
    ALTER TABLE public.solidario_prizes ADD CONSTRAINT solidario_prizes_box_start_check CHECK (box_start BETWEEN 1 AND 9999);
  END IF;
  -- Dos premios de la misma edición nunca comparten un número de caja.
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'solidario_prizes_box_overlap') THEN
    ALTER TABLE public.solidario_prizes ADD CONSTRAINT solidario_prizes_box_overlap
      EXCLUDE USING gist (event_id WITH =, int4range(box_start, box_start + units) WITH &&) WHERE (box_start IS NOT NULL);
  END IF;
END $$;
-- Entrega: cuándo se ha dado en mano cada unidad sorteada.
ALTER TABLE public.solidario_prize_wins ADD COLUMN IF NOT EXISTS delivered_at timestamptz;
