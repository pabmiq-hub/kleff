-- Create a series and attach its editions as one transaction, with caller RLS.
CREATE OR REPLACE FUNCTION public.kon_create_series_from_event(
  _event_id uuid, _previous_event_id uuid, _name text, _slug text
) RETURNS SETOF public.kon_event_series
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_current public.kon_events;
  v_previous public.kon_events;
  v_series public.kon_event_series;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Solo el administrador puede crear una serie' USING ERRCODE = '42501';
  END IF;
  IF nullif(btrim(_name), '') IS NULL OR length(btrim(_name)) > 200 THEN
    RAISE EXCEPTION 'Indica un nombre de serie de hasta 200 caracteres';
  END IF;
  IF _slug IS NULL OR length(_slug) > 100 OR _slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN
    RAISE EXCEPTION 'El enlace debe contener letras, números y guiones';
  END IF;
  -- Lock in a deterministic order so concurrent requests cannot split editions.
  PERFORM id FROM public.kon_events
    WHERE id = _event_id OR id = _previous_event_id ORDER BY id FOR UPDATE;
  SELECT * INTO v_current FROM public.kon_events WHERE id = _event_id;
  IF NOT FOUND OR v_current.organizer_id IS NULL THEN
    RAISE EXCEPTION 'No se encontró el evento actual';
  END IF;
  IF v_current.series_id IS NOT NULL THEN
    RAISE EXCEPTION 'El evento actual ya pertenece a una serie. Recarga la página';
  END IF;
  IF _previous_event_id IS NOT NULL THEN
    SELECT * INTO v_previous FROM public.kon_events WHERE id = _previous_event_id;
    IF NOT FOUND OR v_previous.id = v_current.id
      OR v_previous.organizer_id IS DISTINCT FROM v_current.organizer_id
      OR v_previous.date >= v_current.date THEN
      RAISE EXCEPTION 'Selecciona un evento anterior del mismo organizador';
    END IF;
    IF v_previous.series_id IS NOT NULL THEN
      RAISE EXCEPTION 'El evento anterior ya pertenece a una serie. Selecciona otro';
    END IF;
  END IF;
  INSERT INTO public.kon_event_series (organizer_id, name, slug)
    VALUES (v_current.organizer_id, btrim(_name), _slug) RETURNING * INTO v_series;
  UPDATE public.kon_events SET series_id = v_series.id
    WHERE id = _event_id OR id = _previous_event_id;
  RETURN NEXT v_series;
END;
$$;
REVOKE ALL ON FUNCTION public.kon_create_series_from_event(uuid, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.kon_create_series_from_event(uuid, uuid, text, text) TO authenticated;

-- Only public identifying information; never registrations or private settings.
CREATE OR REPLACE FUNCTION public.get_series_current_event(_slug text)
RETURNS TABLE(event_id uuid, series_name text, organizer_slug text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id, s.name, o.slug
  FROM public.kon_event_series s
  JOIN public.kon_events e ON e.series_id = s.id
  LEFT JOIN public.kon_organizers o ON o.user_id = s.organizer_id
  WHERE s.slug = _slug AND e.status IN ('pending', 'active')
    AND e.registration_open AND NOT coalesce(e.is_test_event, false)
    AND e.date >= (now() AT TIME ZONE 'Europe/Madrid')::date
  ORDER BY e.date, e.event_time NULLS LAST, e.id LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_series_current_event(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_series_current_event(text) TO anon, authenticated, service_role;
NOTIFY pgrst, 'reload schema';
