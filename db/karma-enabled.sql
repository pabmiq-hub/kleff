-- Interruptor general de Karma: apagado, el módulo desaparece de la zona de socios
-- (menú, tarjeta, carnet, /app/karma) y no se aceptan contribuciones ni canjes.
-- Los puntos y el historial se conservan.
ALTER TABLE public.karma_settings ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT true;
