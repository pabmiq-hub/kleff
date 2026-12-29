-- Event games keep their own metadata, independent of club ownership.
CREATE TABLE public.kon_event_games (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 event_id uuid NOT NULL REFERENCES public.kon_events(id) ON DELETE CASCADE,
 library_id uuid REFERENCES public.bgg_games(id) ON DELETE SET NULL,
 title text NOT NULL, title_key text NOT NULL,
 image_url text, year_published integer, min_players integer, max_players integer,
 duration_minutes integer, montaje_done boolean NOT NULL DEFAULT false,
 UNIQUE(event_id,title_key)
);
CREATE INDEX kon_event_games_library_idx ON public.kon_event_games(library_id);
GRANT ALL ON public.kon_event_games TO service_role;
REVOKE ALL ON public.kon_event_games FROM anon, authenticated;
ALTER TABLE public.kon_event_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kon_events
 ADD COLUMN montaje_enabled boolean NOT NULL DEFAULT false,
 ADD COLUMN montaje_password text,
 ADD COLUMN montaje_token text,
 ADD COLUMN montaje_fails integer NOT NULL DEFAULT 0,
 ADD COLUMN montaje_fail_at timestamptz;
INSERT INTO public.kon_event_games(event_id,library_id,title,title_key,image_url,year_published,min_players,max_players,duration_minutes)
SELECT e.id,g.id,g.title,lower(trim(regexp_replace(g.title,'\s+',' ','g'))),coalesce(g.image_url,g.thumbnail_url),g.year_published,g.min_players,g.max_players,coalesce(g.duration_minutes,g.max_playtime,g.min_playtime)
FROM public.kon_events e CROSS JOIN LATERAL jsonb_array_elements_text(coalesce(e.games_catalog,'[]'::jsonb)) i
JOIN public.bgg_games g ON g.id::text=i.value
ON CONFLICT(event_id,title_key) DO NOTHING;
-- Preserve the existing availability flag used by emails and participant navigation.
UPDATE public.kon_events e SET games_catalog=coalesce((SELECT jsonb_agg(g.id ORDER BY g.title,g.id) FROM public.kon_event_games g WHERE g.event_id=e.id),'[]'::jsonb)
WHERE jsonb_array_length(coalesce(e.games_catalog,'[]'::jsonb))>0;
CREATE OR REPLACE FUNCTION public.kon_games_sync_catalog() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE public.kon_events e SET games_catalog=coalesce((SELECT jsonb_agg(g.id ORDER BY g.title,g.id) FROM public.kon_event_games g WHERE g.event_id=e.id),'[]'::jsonb)
 WHERE e.id=CASE WHEN TG_OP='DELETE' THEN OLD.event_id ELSE NEW.event_id END;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.kon_games_sync_catalog() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER kon_games_sync_catalog AFTER INSERT OR UPDATE OR DELETE ON public.kon_event_games FOR EACH ROW EXECUTE FUNCTION public.kon_games_sync_catalog();
-- Copying an event copies games, never its preparations or access credentials.
CREATE OR REPLACE FUNCTION public.kon_games_copy_catalog() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.kon_event_games(event_id,library_id,title,title_key,image_url,year_published,min_players,max_players,duration_minutes)
 SELECT NEW.id,g.library_id,g.title,g.title_key,g.image_url,g.year_published,g.min_players,g.max_players,g.duration_minutes
 FROM public.kon_event_games g WHERE g.id::text IN(SELECT jsonb_array_elements_text(coalesce(NEW.games_catalog,'[]'::jsonb)))
 ON CONFLICT(event_id,title_key) DO NOTHING;
 UPDATE public.kon_events SET montaje_enabled=false,montaje_password=NULL,montaje_token=NULL,montaje_fails=0,montaje_fail_at=NULL WHERE id=NEW.id;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.kon_games_copy_catalog() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER kon_games_copy_catalog AFTER INSERT ON public.kon_events FOR EACH ROW EXECUTE FUNCTION public.kon_games_copy_catalog();
CREATE OR REPLACE FUNCTION public.kon_montaje_fail(_event uuid) RETURNS integer
LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$
 UPDATE public.kon_events SET montaje_fails=CASE WHEN montaje_fail_at IS NULL OR montaje_fail_at<now()-interval '15 minutes' THEN 1 ELSE montaje_fails+1 END,
 montaje_fail_at=CASE WHEN montaje_fail_at IS NULL OR montaje_fail_at<now()-interval '15 minutes' THEN now() ELSE montaje_fail_at END WHERE id=_event RETURNING montaje_fails;
$$;
REVOKE ALL ON FUNCTION public.kon_montaje_fail(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.kon_montaje_fail(uuid) TO service_role;
