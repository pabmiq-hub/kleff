-- Interruptor del alquiler de juegos: apagado, la zona de socios muestra
-- «Próximamente» y no se aceptan solicitudes. Nace apagado (en standby).
ALTER TABLE public.rental_settings ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT false;
