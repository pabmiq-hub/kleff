/**
 * Canonical (Spanish) page path used as the key for content_overrides.
 *
 * The same page lives under a different URL per language
 * (/sobre-nosotros, /en/about, /ca/qui-som). Overrides must be keyed by ONE
 * path, otherwise edits made in one language (and their automatic
 * translations) are invisible in the others.
 */
const LOCALE_TO_CANONICAL: Record<string, string> = {
  // English
  "/about": "/sobre-nosotros",
  "/activities": "/actividades",
  "/contact": "/contacto",
  "/media": "/medios",
  "/how-it-works": "/como-funciona",
  "/hidden-roles": "/roles-ocultos",
  "/tournaments": "/torneos",
  "/slow-friending": "/slow-friending-ludico",
  // Catalan
  "/qui-som": "/sobre-nosotros",
  "/activitats": "/actividades",
  "/contacte": "/contacto",
  "/mitjans": "/medios",
  "/com-funciona": "/como-funciona",
  "/rols-ocults": "/roles-ocultos",
  "/tornejos": "/torneos",
  "/slow-friending-ludic": "/slow-friending-ludico",
};

/** Strips the /en or /ca prefix and maps the localized slug to the Spanish one. */
export function canonicalPagePath(pathname: string): string {
  let p = pathname.replace(/\/+$/, "");
  if (p === "") p = "/";
  const m = p.match(/^\/(en|ca)(\/.*)?$/);
  if (m) {
    p = m[2] ?? "/";
    if (p === "") p = "/";
  }
  return LOCALE_TO_CANONICAL[p] ?? p;
}
