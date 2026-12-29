import {execFileSync} from "node:child_process";
import {describe,it,expect} from "vitest";
const url=process.env["APP_SUPABASE_DATABASE_URL"];
describe.skipIf(!url)("Konektum juegos y montaje real con rollback",()=>{
 it("conserva juegos, rechaza accesos revocados, guarda deltas y copia sin compartir preparados",()=>{
  const output=execFileSync("psql",[url!,"-X","-v","ON_ERROR_STOP=1","-q"],{encoding:"utf8",input:`BEGIN;
DO $$
DECLARE eid uuid:=gen_random_uuid(); cid uuid:=gen_random_uuid(); gid uuid; other uuid; n integer;
BEGIN
 IF NOT public.tiene_permiso((SELECT user_id FROM public.user_roles WHERE role='super_admin' LIMIT 1),'konektum',NULL) THEN RAISE EXCEPTION 'Superadmin lost access'; END IF;
 IF public.tiene_permiso(gen_random_uuid(),'konektum',NULL) THEN RAISE EXCEPTION 'Unknown user accepted'; END IF;
 INSERT INTO public.kon_events(id,name,date,status,slug,is_test_event) VALUES(eid,'Prueba montaje',current_date,'pending','zz-'||eid,true);
 UPDATE public.kon_events SET montaje_enabled=true,montaje_password='CLAVE1',montaje_token='test-active' WHERE id=eid;
 INSERT INTO public.kon_event_games(event_id,title,title_key) VALUES(eid,'Ázul','ignored') RETURNING id INTO gid;
 INSERT INTO public.kon_event_games(event_id,title,title_key,montaje_done) VALUES(eid,'Dixit','ignored',true) RETURNING id INTO other;
 IF jsonb_array_length((SELECT games_catalog FROM public.kon_events WHERE id=eid))<>2 THEN RAISE EXCEPTION 'Flag not synchronized'; END IF;
 BEGIN
  PERFORM public.kon_montaje_save(eid,'revoked',ARRAY[gid],'[]','[]');
  RAISE EXCEPTION 'Revoked key accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM='Revoked key accepted' THEN RAISE; END IF; END;
 IF NOT EXISTS(SELECT 1 FROM public.kon_event_games WHERE id=gid) THEN RAISE EXCEPTION 'Revoked write applied'; END IF;
 PERFORM public.kon_montaje_save(eid,'test-active','{}',jsonb_build_array(jsonb_build_object('id',gid,'done',true)),'[{"title":"Catan","montaje_done":false}]');
 IF NOT EXISTS(SELECT 1 FROM public.kon_event_games WHERE id=other AND montaje_done) THEN RAISE EXCEPTION 'Overwrote other mark'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.kon_event_games WHERE id=gid AND montaje_done) THEN RAISE EXCEPTION 'Did not mark'; END IF;
 PERFORM public.kon_montaje_save(eid,'test-active','{}','[]','[{"title":"AZUL"}]');
 IF (SELECT count(*) FROM public.kon_event_games WHERE event_id=eid)<>3 THEN RAISE EXCEPTION 'Duplicate title'; END IF;
 INSERT INTO public.kon_events(id,name,date,status,slug,is_test_event,games_catalog,montaje_enabled,montaje_password,montaje_token)
 SELECT cid,'Copia montaje',current_date,'pending','zz-'||cid,true,games_catalog,true,montaje_password,montaje_token FROM public.kon_events WHERE id=eid;
 IF (SELECT count(*) FROM public.kon_event_games WHERE event_id=cid)<>3 THEN RAISE EXCEPTION 'Copy lost games'; END IF;
 IF EXISTS(SELECT 1 FROM public.kon_event_games WHERE event_id=cid AND montaje_done) THEN RAISE EXCEPTION 'Copy kept marks'; END IF;
 IF EXISTS(SELECT 1 FROM public.kon_events WHERE id=cid AND (montaje_enabled OR montaje_token IS NOT NULL OR montaje_password IS NOT NULL)) THEN RAISE EXCEPTION 'Copy shared access'; END IF;
 PERFORM public.kon_montaje_save(eid,'test-active',ARRAY[gid],'[]','[]');
 IF EXISTS(SELECT 1 FROM public.kon_event_games WHERE id=gid) THEN RAISE EXCEPTION 'Remove failed'; END IF;
 IF has_table_privilege('anon','public.kon_event_games','SELECT') OR has_table_privilege('authenticated','public.kon_event_games','SELECT') THEN RAISE EXCEPTION 'Games table publicly accessible'; END IF;
 IF has_function_privilege('anon','public.kon_montaje_save(uuid,text,uuid[],jsonb,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'Save publicly accessible'; END IF;
 IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='kon_events_public' AND column_name IN('montaje_password','montaje_token')) THEN RAISE EXCEPTION 'Public view leaks access'; END IF;
END $$;
SELECT 'checked-games';
ROLLBACK;`,stdio:["pipe","pipe","pipe"]});
  expect(output).toContain("checked-games");
 });
});
