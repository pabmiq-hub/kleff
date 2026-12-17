// Writes the legal pages (ES/CA/EN) from src/cms/legalCopy.ts into content_sections.
// Usage: bun scripts/seed-legal.ts > /tmp/legal.sql && psql "$APP_SUPABASE_DATABASE_URL" -f /tmp/legal.sql
import { LEGAL_KINDS, legalSections, type LegalLocale } from "../src/cms/legalCopy";

const rows: string[] = [];
for (const locale of ["es", "ca", "en"] as LegalLocale[]) {
  for (const kind of LEGAL_KINDS) {
    for (const [key, content] of Object.entries(legalSections(kind, locale))) {
      rows.push(`('${key}', '${locale}', $legal$${JSON.stringify(content)}$legal$::jsonb, 1, null)`);
    }
  }
}
console.log(`begin;
insert into public.content_sections (section_key, locale, content, schema_version, updated_by)
values
${rows.join(",\n")}
on conflict (section_key, locale) do update set content = excluded.content, updated_at = now(), updated_by = null;
commit;`);
