-- Enlace privado de montaje de un reto: lista de juegos con su ubicación en la ludoteca,
-- protegida por contraseña o por la clave del enlace directo. Solo accesible con la clave de servicio.
ALTER TABLE public.reto_events
  ADD COLUMN IF NOT EXISTS montaje_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS montaje_password text,
  ADD COLUMN IF NOT EXISTS montaje_token text,
  ADD COLUMN IF NOT EXISTS montaje_fails int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS montaje_fail_at timestamptz;

-- Cuenta un intento fallido de contraseña de forma atómica; la ventana se reinicia a los 15 minutos.
CREATE OR REPLACE FUNCTION public.reto_montaje_fail(_event uuid)
RETURNS int LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
  UPDATE public.reto_events
     SET montaje_fails = CASE WHEN montaje_fail_at IS NULL OR montaje_fail_at < now() - interval '15 minutes' THEN 1 ELSE montaje_fails + 1 END,
         montaje_fail_at = CASE WHEN montaje_fail_at IS NULL OR montaje_fail_at < now() - interval '15 minutes' THEN now() ELSE montaje_fail_at END
   WHERE id = _event
  RETURNING montaje_fails;
$$;
REVOKE ALL ON FUNCTION public.reto_montaje_fail(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reto_montaje_fail(uuid) TO service_role;
