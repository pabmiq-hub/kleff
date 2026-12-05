CREATE OR REPLACE FUNCTION public.kon_validate_name_parts() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.name IS DISTINCT FROM OLD.name AND NEW.first_name IS NOT DISTINCT FROM OLD.first_name AND NEW.last_name IS NOT DISTINCT FROM OLD.last_name THEN
      NEW.first_name := NULL;
      NEW.last_name := NULL;
    END IF;
  END IF;
  IF NEW.first_name IS NOT NULL OR NEW.last_name IS NOT NULL THEN
    IF NEW.first_name IS NULL OR NEW.last_name IS NULL OR btrim(NEW.first_name) = '' OR btrim(NEW.last_name) = '' OR length(NEW.first_name) > 100 OR length(NEW.last_name) > 150 THEN
      RAISE EXCEPTION 'Completa el nombre y los apellidos';
    END IF;
    NEW.first_name := regexp_replace(btrim(NEW.first_name), '\s+', ' ', 'g');
    NEW.last_name := regexp_replace(btrim(NEW.last_name), '\s+', ' ', 'g');
    NEW.name := NEW.first_name || ' ' || NEW.last_name;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER kon_participant_name_parts BEFORE INSERT OR UPDATE OF name, first_name, last_name ON public.kon_participants FOR EACH ROW EXECUTE FUNCTION public.kon_validate_name_parts();
CREATE TRIGGER kon_waitlist_name_parts BEFORE INSERT OR UPDATE OF name, first_name, last_name ON public.kon_event_waitlist FOR EACH ROW EXECUTE FUNCTION public.kon_validate_name_parts();