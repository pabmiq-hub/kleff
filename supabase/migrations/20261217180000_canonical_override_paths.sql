-- Overrides edited from /en/* or /ca/* were stored under a localized path
-- (e.g. '/about'). Move them to the canonical Spanish path so every language
-- reads the same rows. Rows that would collide with an existing canonical row
-- are left untouched.
WITH map(old_path, new_path) AS (
  VALUES
    ('/about','/sobre-nosotros'),('/activities','/actividades'),
    ('/contact','/contacto'),('/media','/medios'),
    ('/how-it-works','/como-funciona'),('/hidden-roles','/roles-ocultos'),
    ('/tournaments','/torneos'),('/slow-friending','/slow-friending-ludico'),
    ('/qui-som','/sobre-nosotros'),('/activitats','/actividades'),
    ('/contacte','/contacto'),('/mitjans','/medios'),
    ('/com-funciona','/como-funciona'),('/rols-ocults','/roles-ocultos'),
    ('/tornejos','/torneos'),('/slow-friending-ludic','/slow-friending-ludico')
)
UPDATE public.content_overrides o
SET page_path = m.new_path
FROM map m
WHERE o.page_path = m.old_path
  AND NOT EXISTS (
    SELECT 1 FROM public.content_overrides x
    WHERE x.page_path = m.new_path
      AND x.element_id = o.element_id
      AND x.property = o.property
      AND x.status = o.status
      AND x.locale = o.locale
  );
