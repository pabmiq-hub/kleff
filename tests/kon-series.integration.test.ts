import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const databaseUrl = process.env["APP_SUPABASE_DATABASE_URL"];
describe.skipIf(!databaseUrl)("series de Konektum: transacción real con rollback", () => {
  it("vincula exactamente dos ediciones, conserva sus datos y rechaza errores sin asociaciones parciales", () => {
    const result = execFileSync("psql", [databaseUrl!, "-X", "-v", "ON_ERROR_STOP=1", "-q"], {
      encoding: "utf8",
      input: `BEGIN;
        SELECT set_config('request.jwt.claim.sub', (SELECT user_id::text FROM public.user_roles WHERE role='super_admin' LIMIT 1), true);
        SET LOCAL ROLE authenticated;
        DO $$
        DECLARE
          org uuid := auth.uid();
          a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); d uuid := gen_random_uuid();
          series public.kon_event_series;
          today date := (now() AT TIME ZONE 'Europe/Madrid')::date;
          before_event jsonb; before_previous jsonb; total integer; n integer;
          slug text := 'zz-series-check-' || replace(a::text, '-', '');
        BEGIN
          IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Test needs an administrator'; END IF;
          INSERT INTO kon_events(id,organizer_id,name,date,status,slug) VALUES
            (a,org,'Prueba: edición actual',today+10,'pending',slug || '-actual'),
            (b,org,'Prueba: edición anterior',today-10,'completed',slug),
            (c,org,'Prueba: siguiente edición',today+20,'pending',slug || '-siguiente'),
            (d,org,'Prueba: otra edición',today+30,'pending',slug || '-otra');
          SELECT to_jsonb(e)-'series_id'-'updated_at' INTO before_event FROM kon_events e WHERE id=a;
          SELECT to_jsonb(e)-'series_id'-'updated_at' INTO before_previous FROM kon_events e WHERE id=b;
          SELECT count(*) INTO total FROM kon_event_series;
          BEGIN
            PERFORM kon_create_series_from_event(a,c,'No debe crearse',slug);
            RAISE EXCEPTION 'Accepted a later event';
          EXCEPTION WHEN raise_exception THEN
            IF SQLERRM='Accepted a later event' THEN RAISE; END IF;
          END;
          IF (SELECT count(*) FROM kon_event_series)<>total OR EXISTS(SELECT 1 FROM kon_events WHERE id IN(a,b,c) AND series_id IS NOT NULL) THEN RAISE EXCEPTION 'Partial write after error'; END IF;
          PERFORM set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
          BEGIN
            PERFORM kon_create_series_from_event(a,b,'No autorizado',slug);
            RAISE EXCEPTION 'Accepted a non-admin';
          EXCEPTION WHEN insufficient_privilege THEN NULL;
          END;
          PERFORM set_config('request.jwt.claim.sub', org::text, true);
          SELECT * INTO series FROM kon_create_series_from_event(a,b,'Prueba de serie',slug);
          SELECT count(*) INTO n FROM kon_events WHERE series_id=series.id;
          IF n<>2 THEN RAISE EXCEPTION 'Expected exactly two editions'; END IF;
          IF (SELECT to_jsonb(e)-'series_id'-'updated_at' FROM kon_events e WHERE id=a) IS DISTINCT FROM before_event OR (SELECT to_jsonb(e)-'series_id'-'updated_at' FROM kon_events e WHERE id=b) IS DISTINCT FROM before_previous THEN RAISE EXCEPTION 'Changed unrelated event data'; END IF;
          BEGIN
            PERFORM kon_create_series_from_event(c,b,'No debe reasociar',slug || '-2');
            RAISE EXCEPTION 'Reassigned an existing edition';
          EXCEPTION WHEN raise_exception THEN
            IF SQLERRM='Reassigned an existing edition' THEN RAISE; END IF;
          END;
          BEGIN
            PERFORM kon_create_series_from_event(c,NULL,'Duplicado',slug);
            RAISE EXCEPTION 'Accepted duplicate slug';
          EXCEPTION WHEN unique_violation THEN NULL;
          END;
          IF (SELECT series_id FROM kon_events WHERE id=c) IS NOT NULL THEN RAISE EXCEPTION 'Partial write after slug conflict'; END IF;
          IF (SELECT event_id FROM get_series_current_event(slug)) IS DISTINCT FROM a THEN RAISE EXCEPTION 'Did not resolve upcoming edition'; END IF;
          UPDATE kon_events SET series_id=series.id WHERE id=c;
          IF (SELECT event_id FROM get_series_current_event(slug)) IS DISTINCT FROM a THEN RAISE EXCEPTION 'Did not choose earliest edition'; END IF;
          UPDATE kon_events SET registration_open=false WHERE id=a;
          IF (SELECT event_id FROM get_series_current_event(slug)) IS DISTINCT FROM c THEN RAISE EXCEPTION 'Resolved closed registrations'; END IF;
          UPDATE kon_events SET is_test_event=true WHERE id=c;
          IF EXISTS(SELECT 1 FROM get_series_current_event(slug)) THEN RAISE EXCEPTION 'Resolved a test or past edition'; END IF;
          IF has_function_privilege('anon','public.kon_create_series_from_event(uuid,uuid,text,text)','EXECUTE') THEN RAISE EXCEPTION 'Anon can create series'; END IF;
          RAISE NOTICE 'series integration OK: atomic creation, validation, permissions, preservation and public resolution';
        END $$;
        ROLLBACK;`,
      stdio: ["pipe", "pipe", "pipe"],
    });
    expect(result).toContain("set_config");
  });
});
