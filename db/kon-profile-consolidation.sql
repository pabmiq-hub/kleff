-- Konektum: un único perfil por persona (kon_global_participants).
-- Cada inscripción se enlaza sola a su perfil por correo normalizado y el perfil
-- guarda el historial real: inscritos, asistidos, bajas y no presentados.
-- Idempotente: se puede ejecutar varias veces. Los datos originales de las
-- inscripciones (kon_participants) no se reescriben; solo se rellena el enlace.

ALTER TABLE public.kon_global_participants
  ADD COLUMN IF NOT EXISTS first_name text,
  ADD COLUMN IF NOT EXISTS last_name text,
  ADD COLUMN IF NOT EXISTS birth_date date,
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS events_registered integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS events_cancelled integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS events_no_show integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_attended_on date;

CREATE OR REPLACE FUNCTION public.kon_normalize_email(_email text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT nullif(lower(btrim(_email)), '')
$$;

-- Teléfonos: sin espacios ni signos; los móviles/fijos españoles de 9 cifras
-- reciben +34 para que «600 11 22 33» y «+34600112233» sean la misma persona.
CREATE OR REPLACE FUNCTION public.kon_normalize_phone(_phone text)
RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE d text;
BEGIN
  IF _phone IS NULL THEN RETURN NULL; END IF;
  d := regexp_replace(_phone, '[^0-9+]', '', 'g');
  IF d LIKE '00%' THEN d := '+' || substr(d, 3); END IF;
  d := CASE WHEN left(d, 1) = '+' THEN '+' ELSE '' END || replace(d, '+', '');
  IF d ~ '^[6-9][0-9]{8}$' THEN RETURN '+34' || d; END IF;
  IF d ~ '^34[6-9][0-9]{8}$' THEN RETURN '+' || d; END IF;
  IF length(replace(d, '+', '')) < 7 THEN RETURN NULL; END IF;
  RETURN d;
END;
$$;

-- Recalcula el historial y los datos habituales de los perfiles indicados.
-- Por evento (sin eventos de prueba ni participantes ficticios):
--   asistido       = hizo check-in y no es baja
--   baja           = todas sus inscripciones en ese evento están canceladas
--   no presentado  = evento finalizado, sin check-in y sin baja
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

-- Enlaza cada inscripción con su perfil (lo crea si es la primera vez).
-- Nunca bloquea una inscripción: cualquier fallo se registra y se sigue.
CREATE OR REPLACE FUNCTION public.kon_participants_link_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_org uuid;
  v_email text := public.kon_normalize_email(NEW.email);
  v_phone text := public.kon_normalize_phone(NEW.phone);
  v_gid uuid;
BEGIN
  IF coalesce(NEW.is_fake, false) THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' AND NEW.global_participant_id IS NOT NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.global_participant_id IS NOT NULL
     AND v_email IS NOT DISTINCT FROM public.kon_normalize_email(OLD.email) THEN
    RETURN NEW;
  END IF;
  IF v_email IS NULL AND v_phone IS NULL THEN RETURN NEW; END IF;

  BEGIN
    SELECT organizer_id INTO v_org FROM public.kon_events WHERE id = NEW.event_id;
    IF v_org IS NULL THEN RETURN NEW; END IF;

    IF v_email IS NOT NULL THEN
      SELECT id INTO v_gid FROM public.kon_global_participants
       WHERE organizer_id = v_org AND email = v_email;
    ELSE
      SELECT id INTO v_gid FROM public.kon_global_participants
       WHERE organizer_id = v_org AND phone = v_phone;
    END IF;

    IF v_gid IS NULL THEN
      INSERT INTO public.kon_global_participants (organizer_id, email, phone, display_name)
      VALUES (v_org, v_email, CASE WHEN v_email IS NULL THEN v_phone END,
              coalesce(nullif(btrim(NEW.name), ''), 'Participante'))
      ON CONFLICT DO NOTHING
      RETURNING id INTO v_gid;
      IF v_gid IS NULL THEN
        SELECT id INTO v_gid FROM public.kon_global_participants
         WHERE organizer_id = v_org
           AND ((v_email IS NOT NULL AND email = v_email) OR (v_email IS NULL AND phone = v_phone));
      END IF;
    END IF;

    IF v_gid IS NOT NULL THEN NEW.global_participant_id := v_gid; END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'kon_participants_link_profile: %', SQLERRM;
  END;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.kon_participants_sync_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ids uuid[];
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_ids := ARRAY[OLD.global_participant_id];
  ELSIF TG_OP = 'INSERT' THEN
    v_ids := ARRAY[NEW.global_participant_id];
  ELSE
    v_ids := ARRAY[NEW.global_participant_id, OLD.global_participant_id];
  END IF;
  v_ids := array_remove(v_ids, NULL);
  IF cardinality(v_ids) > 0 THEN
    BEGIN
      PERFORM public.kon_sync_global_profiles(v_ids);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'kon_participants_sync_profile: %', SQLERRM;
    END;
  END IF;
  RETURN NULL;
END;
$$;

-- Al finalizar (o reabrir) un evento cambian los «no presentados».
CREATE OR REPLACE FUNCTION public.kon_events_sync_profiles()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  BEGIN
    PERFORM public.kon_sync_global_profiles(ARRAY(
      SELECT DISTINCT global_participant_id FROM public.kon_participants
       WHERE event_id = NEW.id AND global_participant_id IS NOT NULL));
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'kon_events_sync_profiles: %', SQLERRM;
  END;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.kon_sync_global_profiles(uuid[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kon_participants_link_profile() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kon_participants_sync_profile() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kon_events_sync_profiles() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kon_sync_global_profiles(uuid[]) TO service_role;

DROP TRIGGER IF EXISTS kon_participants_zz_link_profile ON public.kon_participants;
DROP TRIGGER IF EXISTS kon_participants_zz_sync_profile ON public.kon_participants;
DROP TRIGGER IF EXISTS kon_events_zz_sync_profiles ON public.kon_events;

-- ── Unificación del histórico ────────────────────────────────────────────────
-- 1) Un perfil por cada correo que aún no lo tenga (nombre de su inscripción más reciente).
INSERT INTO public.kon_global_participants (organizer_id, email, display_name)
SELECT DISTINCT ON (e.organizer_id, public.kon_normalize_email(p.email))
       e.organizer_id, public.kon_normalize_email(p.email),
       coalesce(nullif(btrim(p.name), ''), 'Participante')
  FROM public.kon_participants p
  JOIN public.kon_events e ON e.id = p.event_id
 WHERE p.global_participant_id IS NULL
   AND NOT coalesce(p.is_fake, false)
   AND e.organizer_id IS NOT NULL
   AND public.kon_normalize_email(p.email) IS NOT NULL
 ORDER BY e.organizer_id, public.kon_normalize_email(p.email), p.created_at DESC
ON CONFLICT DO NOTHING;

-- 2) Enlazar las inscripciones sueltas con el perfil de su correo.
UPDATE public.kon_participants p
   SET global_participant_id = g.id
  FROM public.kon_events e, public.kon_global_participants g
 WHERE e.id = p.event_id
   AND p.global_participant_id IS NULL
   AND NOT coalesce(p.is_fake, false)
   AND g.organizer_id = e.organizer_id
   AND g.email = public.kon_normalize_email(p.email);

-- 3) Teléfonos de los perfiles en un único formato, salvo que dos perfiles
--    distintos acabaran compartiendo número (esos se dejan para revisión manual).
UPDATE public.kon_global_participants g
   SET phone = n.norm
  FROM (
    SELECT id, public.kon_normalize_phone(phone) AS norm,
           count(*) OVER (PARTITION BY organizer_id, public.kon_normalize_phone(phone)) AS claimants
      FROM public.kon_global_participants
     WHERE phone IS NOT NULL) n
 WHERE n.id = g.id AND n.norm IS NOT NULL AND n.claimants = 1 AND g.phone <> n.norm;

-- 4) Recalcular el historial de todos los perfiles con inscripciones.
--    Los perfiles sin ninguna inscripción conservada se dejan como estaban.
SELECT public.kon_sync_global_profiles(ARRAY(
  SELECT DISTINCT global_participant_id FROM public.kon_participants
   WHERE global_participant_id IS NOT NULL));

CREATE TRIGGER kon_participants_zz_link_profile
  BEFORE INSERT OR UPDATE OF email, phone ON public.kon_participants
  FOR EACH ROW EXECUTE FUNCTION public.kon_participants_link_profile();

CREATE TRIGGER kon_participants_zz_sync_profile
  AFTER INSERT OR DELETE OR UPDATE OF global_participant_id, event_id, checked_in, cancelled_at,
        is_fake, first_name, last_name, birth_date, gender, phone
  ON public.kon_participants
  FOR EACH ROW EXECUTE FUNCTION public.kon_participants_sync_profile();

CREATE TRIGGER kon_events_zz_sync_profiles
  AFTER UPDATE OF status, is_test_event ON public.kon_events
  FOR EACH ROW EXECUTE FUNCTION public.kon_events_sync_profiles();
