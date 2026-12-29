CREATE OR REPLACE FUNCTION public.kon_game_key(_title text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT trim(regexp_replace(lower(translate(_title,'ÁÀÄÂÃÅÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇáàäâãåéèëêíìïîóòöôõúùüûñç','AAAAAAEEEEIIIIOOOOOUUUUNCaaaaaaeeeeiiiiooooouuuunc')),'[^a-z0-9]+',' ','g'));
$$;
CREATE OR REPLACE FUNCTION public.kon_games_key_trigger() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN NEW.title_key=public.kon_game_key(NEW.title); RETURN NEW; END $$;
CREATE TRIGGER kon_games_key BEFORE INSERT OR UPDATE OF title ON public.kon_event_games FOR EACH ROW EXECUTE FUNCTION public.kon_games_key_trigger();
UPDATE public.kon_event_games SET title_key=public.kon_game_key(title);
-- A single locked save commits deltas, and rechecks revocation immediately before writing.
CREATE OR REPLACE FUNCTION public.kon_montaje_save(_event uuid,_key text,_removed uuid[],_marks jsonb,_added jsonb) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE ev public.kon_events;
BEGIN
 SELECT * INTO ev FROM public.kon_events WHERE id=_event FOR UPDATE;
 IF NOT FOUND OR NOT ev.montaje_enabled OR ev.montaje_token IS DISTINCT FROM _key OR _key IS NULL THEN RAISE EXCEPTION 'El acceso ya no es válido'; END IF;
 DELETE FROM public.kon_event_games WHERE event_id=_event AND id=ANY(_removed);
 UPDATE public.kon_event_games g SET montaje_done=m.done FROM jsonb_to_recordset(_marks) m(id uuid,done boolean) WHERE g.event_id=_event AND g.id=m.id AND m.done IS NOT NULL;
 INSERT INTO public.kon_event_games(event_id,library_id,title,title_key,image_url,year_published,min_players,max_players,duration_minutes,montaje_done)
 SELECT _event,a.library_id,a.title,public.kon_game_key(a.title),a.image_url,a.year_published,a.min_players,a.max_players,a.duration_minutes,coalesce(a.montaje_done,false)
 FROM jsonb_to_recordset(_added) a(library_id uuid,title text,image_url text,year_published integer,min_players integer,max_players integer,duration_minutes integer,montaje_done boolean)
 ON CONFLICT(event_id,title_key) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.kon_montaje_save(uuid,text,uuid[],jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.kon_montaje_save(uuid,text,uuid[],jsonb,jsonb) TO service_role;
