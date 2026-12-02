import type { PageSchema } from "./schemas";

/** Pages whose texts are not clickable on the live site: edited by sections only. */
const SECTIONS_ONLY = new Set(["slowfriending"]);

export type CatalogEntry = { key: string; label: string; path: string; visual: boolean };

/**
 * Built-in pages offered in /admin/content. Derived from the registered
 * schemas, so a page with a schema can never be missing from the list.
 */
export function builtinCatalog(schemas: PageSchema[]): CatalogEntry[] {
  return schemas.map((p) => ({
    key: p.key,
    label: p.label,
    path: p.path,
    visual: !SECTIONS_ONLY.has(p.key),
  }));
}
