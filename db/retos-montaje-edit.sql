-- Montaje: la casilla «preparado» de cada juego se guarda en el servidor para que todo el equipo vea lo mismo.
-- No forma parte de lo que recibe el participante.
ALTER TABLE public.reto_games ADD COLUMN IF NOT EXISTS montaje_done boolean NOT NULL DEFAULT false;
