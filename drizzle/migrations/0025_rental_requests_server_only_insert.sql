-- Las solicitudes de alquiler solo se crean desde el servidor (createRentalRequest),
-- que comprueba condiciones aceptadas, cuota, espera y bloqueo por retraso.
DROP POLICY IF EXISTS "rental_requests_insert_self" ON public.rental_requests;
REVOKE INSERT ON public.rental_requests FROM anon, authenticated;
