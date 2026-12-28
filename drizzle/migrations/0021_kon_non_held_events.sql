-- A non-held event is archived without notifying or rewriting registrations.
ALTER TABLE public.kon_events DROP CONSTRAINT kon_events_status_check;
ALTER TABLE public.kon_events ADD CONSTRAINT kon_events_status_check
  CHECK (status IN ('pending', 'active', 'completed', 'not_held'));

CREATE OR REPLACE FUNCTION public.kon_close_without_notifying(_event_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE v_status text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Solo el administrador puede cerrar sin notificar' USING ERRCODE = '42501';
  END IF;
  SELECT status INTO v_status FROM public.kon_events WHERE id = _event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No se encontró el evento'; END IF;
  IF v_status = 'not_held' THEN RETURN; END IF;
  IF v_status NOT IN ('pending', 'active') THEN
    RAISE EXCEPTION 'Solo puedes marcar como no celebrado un evento próximo o en curso';
  END IF;
  UPDATE public.kon_events SET status = 'not_held', registration_open = false,
    scheduled_email_at = NULL, selection_deadline_hours = NULL
    WHERE id = _event_id;
END;
$$;
REVOKE ALL ON FUNCTION public.kon_close_without_notifying(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.kon_close_without_notifying(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.kon_sync_global_profiles(_ids uuid[])
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH per_event AS (
    SELECT p.global_participant_id AS gid, p.event_id, e.status, e.date,
           bool_or(p.checked_in IS TRUE AND p.cancelled_at IS NULL) AS attended,
           bool_and(p.cancelled_at IS NOT NULL) AS cancelled
      FROM public.kon_participants p
      JOIN public.kon_events e ON e.id = p.event_id
     WHERE p.global_participant_id = ANY(_ids)
       AND NOT coalesce(p.is_fake, false)
       AND NOT coalesce(e.is_test_event, false)
       AND e.status <> 'not_held'
     GROUP BY p.global_participant_id, p.event_id, e.status, e.date
  ), stats AS (
    SELECT gid,
           count(*) AS registered,
           count(*) FILTER (WHERE attended) AS attended,
           count(*) FILTER (WHERE cancelled AND NOT attended) AS cancelled,
           count(*) FILTER (WHERE NOT attended AND NOT cancelled AND status = 'completed') AS no_show,
           max(date) FILTER (WHERE attended) AS last_attended
      FROM per_event GROUP BY gid
  ), latest AS (
    SELECT g.id,
           n.first_name, n.last_name, b.birth_date, s.gender,
           public.kon_normalize_phone(ph.phone) AS phone
      FROM public.kon_global_participants g
      LEFT JOIN LATERAL (
        SELECT p.first_name, p.last_name FROM public.kon_participants p
         WHERE p.global_participant_id = g.id
           AND nullif(btrim(p.first_name), '') IS NOT NULL
           AND nullif(btrim(p.last_name), '') IS NOT NULL
         ORDER BY p.created_at DESC LIMIT 1) n ON true
      LEFT JOIN LATERAL (
        SELECT p.birth_date FROM public.kon_participants p
         WHERE p.global_participant_id = g.id AND p.birth_date IS NOT NULL
         ORDER BY p.created_at DESC LIMIT 1) b ON true
      LEFT JOIN LATERAL (
        SELECT p.gender FROM public.kon_participants p
         WHERE p.global_participant_id = g.id AND nullif(btrim(p.gender), '') IS NOT NULL
         ORDER BY p.created_at DESC LIMIT 1) s ON true
      LEFT JOIN LATERAL (
        SELECT p.phone FROM public.kon_participants p
         WHERE p.global_participant_id = g.id
           AND public.kon_normalize_phone(p.phone) IS NOT NULL
         ORDER BY p.created_at DESC LIMIT 1) ph ON true
     WHERE g.id = ANY(_ids)
  ), phones AS (
    -- Solo se rellena un teléfono vacío, y solo si nadie más lo tiene ya.
    SELECT l.id, l.phone,
           count(*) OVER (PARTITION BY g.organizer_id, l.phone) AS claimants
      FROM latest l JOIN public.kon_global_participants g ON g.id = l.id
     WHERE l.phone IS NOT NULL AND g.phone IS NULL
  )
  UPDATE public.kon_global_participants g SET
    events_registered = coalesce(st.registered, 0),
    events_attended   = coalesce(st.attended, 0),
    events_cancelled  = coalesce(st.cancelled, 0),
    events_no_show    = coalesce(st.no_show, 0),
    last_attended_on  = st.last_attended,
    first_name = coalesce(l.first_name, g.first_name),
    last_name  = coalesce(l.last_name, g.last_name),
    birth_date = coalesce(l.birth_date, g.birth_date),
    gender     = coalesce(l.gender, g.gender),
    phone = CASE
      WHEN ph.id IS NOT NULL AND ph.claimants = 1 AND NOT EXISTS (
        SELECT 1 FROM public.kon_global_participants o
         WHERE o.organizer_id = g.organizer_id AND o.phone = ph.phone AND o.id <> g.id)
      THEN ph.phone ELSE g.phone END
  FROM latest l
  LEFT JOIN stats st ON st.gid = l.id
  LEFT JOIN phones ph ON ph.id = l.id
  WHERE g.id = l.id
$$;
NOTIFY pgrst, 'reload schema';
