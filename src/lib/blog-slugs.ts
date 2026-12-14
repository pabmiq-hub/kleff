// Per-language blog URLs. One rule set shared by the public resolver, the
// sitemap, the admin editor and the backfill, so they never disagree on which
// address is the canonical one for a language.

export type BlogLocale = "es" | "ca" | "en";
export const BLOG_LOCALES: BlogLocale[] = ["es", "ca", "en"];

export interface BlogSlugRow {
  slug: string;
  slug_es?: string | null;
  slug_ca?: string | null;
  slug_en?: string | null;
  old_slugs?: string[] | null;
}

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,200}$/;

/** Title -> URL slug: no accents, lowercase, hyphens, cut at a word boundary. */
export function slugify(text: string, max = 70): string {
  const clean = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/·/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max + 1);
  const at = cut.lastIndexOf("-");
  return (at > 20 ? cut.slice(0, at) : clean.slice(0, max)).replace(/-+$/g, "");
}

/** The slug a post answers to in a language; the legacy slug covers a missing one. */
export function localeSlug(row: BlogSlugRow, locale: BlogLocale): string {
  return row[`slug_${locale}`] || row.slug;
}

export function postPath(locale: BlogLocale, slug: string): string {
  return locale === "es" ? `/${slug}` : `/${locale}/${slug}`;
}

export function postPaths(row: BlogSlugRow): Record<BlogLocale, string> {
  return {
    es: postPath("es", localeSlug(row, "es")),
    ca: postPath("ca", localeSlug(row, "ca")),
    en: postPath("en", localeSlug(row, "en")),
  };
}

/** Does this post answer to `slug` at all (current, other language, legacy or retired)? */
export function answersTo(row: BlogSlugRow, slug: string): boolean {
  return (
    row.slug === slug ||
    BLOG_LOCALES.some((l) => row[`slug_${l}`] === slug) ||
    (row.old_slugs ?? []).includes(slug)
  );
}

/**
 * Among the posts that answer to `slug`, the one that owns it in this language
 * wins; then a current slug of another language; then legacy and retired ones.
 */
export function pickPost<T extends BlogSlugRow>(rows: T[], slug: string, locale: BlogLocale): T | null {
  const rank = (r: T) =>
    localeSlug(r, locale) === slug ? 0
    : BLOG_LOCALES.some((l) => r[`slug_${l}`] === slug) ? 1
    : r.slug === slug ? 2
    : (r.old_slugs ?? []).includes(slug) ? 3
    : 9;
  const sorted = rows.filter((r) => rank(r) < 9).sort((a, b) => rank(a) - rank(b));
  return sorted[0] ?? null;
}

/** Where a visitor asking for `slug` in `locale` must be sent, or null when already there. */
export function redirectFor(row: BlogSlugRow, slug: string, locale: BlogLocale): string | null {
  const canonical = localeSlug(row, locale);
  return canonical === slug ? null : postPath(locale, canonical);
}

/** First free variant of `base` (base, base-2, base-3…). */
export function firstFree(base: string, taken: (s: string) => boolean): string {
  if (!taken(base)) return base;
  for (let i = 2; i < 500; i++) if (!taken(`${base}-${i}`)) return `${base}-${i}`;
  return `${base}-${Date.now()}`;
}
