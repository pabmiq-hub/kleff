import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const url = process.env["APP_SUPABASE_DATABASE_URL"];
describe.skipIf(!url)("Konektum: cierre silencioso real con rollback", () => {
  it("conserva inscripciones, evita penalizaciones y envíos, y exige administrador", () => {
    const output = execFileSync("psql", [url!, "-X", "-v", "ON_ERROR_STOP=1", "-q"], {
      encoding: "utf8",
      input: `BEGIN;
SELECT set_config('request.jwt.claim.sub', (SELECT user_id::text FROM public.user_roles WHERE role='super_admin' LIMIT 1), true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  org uuid := auth.uid(); eid uuid := gen_random_uuid(); pid uuid := gen_random_uuid();
  gid uuid; before_p jsonb; log_count integer; profile public.kon_global_participants;
BEGIN
  INSERT INTO public.kon_events(id, organizer_id, name, date, status, slug, scheduled_email_at)
    VALUES(eid, org, 'Prueba cierre silencioso', current_date, 'pending', 'zz-not-held-' || eid, now()+interval '1 day');
  INSERT INTO public.kon_participants(id, event_id, name, first_name, last_name, email, checked_in, is_fake)
    VALUES(pid, eid, 'Prueba Silenciosa', 'Prueba', 'Silenciosa', 'zz-' || pid || '@example.invalid', false, false);
  SELECT to_jsonb(p), global_participant_id INTO before_p, gid FROM public.kon_participants p WHERE id=pid;
  IF gid IS NULL THEN RAISE EXCEPTION 'Profile not linked'; END IF;
  SELECT count(*) INTO log_count FROM public.kon_email_logs WHERE event_id=eid;
  PERFORM set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  BEGIN
    PERFORM public.kon_close_without_notifying(eid);
    RAISE EXCEPTION 'Non-admin was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claim.sub', org::text, true);
  PERFORM public.kon_close_without_notifying(eid);
  PERFORM public.kon_close_without_notifying(eid);
  IF NOT EXISTS(SELECT 1 FROM public.kon_events WHERE id=eid AND status='not_held' AND NOT registration_open AND scheduled_email_at IS NULL) THEN RAISE EXCEPTION 'Not closed'; END IF;
  IF (SELECT to_jsonb(p) FROM public.kon_participants p WHERE id=pid) IS DISTINCT FROM before_p THEN RAISE EXCEPTION 'Registration was changed'; END IF;
  SELECT * INTO profile FROM public.kon_global_participants WHERE id=gid;
  IF profile.events_registered<>0 OR profile.events_attended<>0 OR profile.events_cancelled<>0 OR profile.events_no_show<>0 THEN RAISE EXCEPTION 'Non-held event counted in history'; END IF;
  IF (SELECT count(*) FROM public.kon_email_logs WHERE event_id=eid)<>log_count THEN RAISE EXCEPTION 'Created email logs'; END IF;
  IF has_function_privilege('anon','public.kon_close_without_notifying(uuid)','EXECUTE') THEN RAISE EXCEPTION 'Anon can close'; END IF;
END $$;
ROLLBACK;`,
      stdio: ["pipe", "pipe", "pipe"],
    });
    expect(output).toContain("set_config");
  });
});