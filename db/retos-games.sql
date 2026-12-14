-- Juegos disponibles en un reto: el administrador los elige de la ludoteca o de Ludoya
-- y los participantes los ven en su panel. Solo accesible con la clave de servicio.
CREATE TABLE IF NOT EXISTS public.reto_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.reto_events(id) ON DELETE CASCADE,
  title text NOT NULL,
  title_key text NOT NULL,
  image_url text,
  year_published int,
  min_players int,
  max_players int,
  duration_minutes int,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, title_key)
);
GRANT ALL ON public.reto_games TO service_role;
ALTER TABLE public.reto_games ENABLE ROW LEVEL SECURITY;
