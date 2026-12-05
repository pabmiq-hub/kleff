-- Konektum: catálogo de juegos por evento (página pública /juegos-slow-friending)
ALTER TABLE public.kon_events ADD COLUMN IF NOT EXISTS games_catalog_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.kon_events ADD COLUMN IF NOT EXISTS games_catalog jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.kon_events ADD COLUMN IF NOT EXISTS games_catalog_note text;
