import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { assertSuperAdmin } from "@/lib/assert-role.server";
import { BLOG_LOCALES, SLUG_PATTERN, firstFree, localeSlug, pickPost, postPaths, redirectFor, slugify, type BlogSlugRow } from "@/lib/blog-slugs";
import { PAGE_SLUGS } from "@/i18n/config";
// sanitizeHtml is imported lazily inside admin handlers so public blog reads
// do not load CMS-only sanitizing code.

const LOCALES = ["es", "ca", "en"] as const;
type Locale = (typeof LOCALES)[number];
const localeSchema = z.enum(LOCALES);

export interface BlogPostSummary {
  id: string;
  slug: string;
  published_at: string;
  cover_image_url: string | null;
  author_name: string | null;
  title: string;
  excerpt: string;
}

export interface BlogPostFull extends BlogPostSummary {
  content: string;
  /** Address of this post in each language (for hreflang and the language switcher). */
  paths: Record<Locale, string>;
  /** Set when the requested slug is not this language's own: where to send the visitor. */
  redirectTo: string | null;
  translationMissing: boolean;
  seo_title: string | null;
  meta_description: string | null;
  keywords: string[];
}

// ---------------------------------------------------------------------------
// PUBLIC reads
// ---------------------------------------------------------------------------

export const listBlogPosts = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ locale: localeSchema.default("es") }).parse(data))
  .handler(async ({ data }): Promise<{ posts: BlogPostSummary[] }> => {
    const { data: rows, error } = await supabaseAdmin
      .from("blog_posts")
      .select(
        "id, slug, slug_es, slug_ca, slug_en, published_at, cover_image_url, author_name, title_es, title_ca, title_en, excerpt_es, excerpt_ca, excerpt_en",
      )
      .eq("status", "published")
      .order("published_at", { ascending: false });

    if (error) {
      console.error("listBlogPosts error", error);
      return { posts: [] };
    }

    const posts: BlogPostSummary[] = (rows ?? []).map((r) => ({
      id: r.id,
      slug: localeSlug(r, data.locale),
      published_at: r.published_at,
      cover_image_url: r.cover_image_url,
      author_name: r.author_name,
      title: pickLocaleString(data.locale, r.title_es, r.title_ca, r.title_en),
      excerpt: pickLocaleString(data.locale, r.excerpt_es, r.excerpt_ca, r.excerpt_en),
    }));
    return { posts };
  });

export const getBlogPostBySlug = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ slug: z.string().regex(SLUG_PATTERN), locale: localeSchema.default("es") }).parse(data))
  .handler(async ({ data }): Promise<{ post: BlogPostFull | null }> => {
    // A post answers to its slug in any language, to the legacy shared slug and
    // to retired ones; pickPost() decides which post owns it in this language.
    const s = data.slug; // validated: [a-z0-9-] only, safe inside the filter
    const { data: rows, error } = await supabaseAdmin
      .from("blog_posts")
      .select("*")
      .or(`slug_es.eq.${s},slug_ca.eq.${s},slug_en.eq.${s},slug.eq.${s},old_slugs.cs.{${s}}`)
      .eq("status", "published")
      .limit(10);
    const row = pickPost(rows ?? [], s, data.locale);

    if (error) {
      console.error("getBlogPostBySlug error", error);
      return { post: null };
    }
    if (!row) return { post: null };

    const titleInLocale = pickLocaleStringStrict(data.locale, row.title_es, row.title_ca, row.title_en);
    const excerptInLocale = pickLocaleStringStrict(data.locale, row.excerpt_es, row.excerpt_ca, row.excerpt_en);
    const contentInLocale = pickLocaleStringStrict(data.locale, row.content_es, row.content_ca, row.content_en);
    const translationMissing = !titleInLocale || !contentInLocale;

    const extra = row as unknown as Record<string, unknown>;
    const seoTitle = pickLocaleStringStrict(
      data.locale,
      (extra.seo_title_es as string | null) ?? null,
      (extra.seo_title_ca as string | null) ?? null,
      (extra.seo_title_en as string | null) ?? null,
    );
    const metaDesc = pickLocaleStringStrict(
      data.locale,
      (extra.meta_description_es as string | null) ?? null,
      (extra.meta_description_ca as string | null) ?? null,
      (extra.meta_description_en as string | null) ?? null,
    );

    return {
      post: {
        id: row.id,
        slug: localeSlug(row, data.locale),
        paths: postPaths(row),
        redirectTo: redirectFor(row, s, data.locale),
        published_at: row.published_at,
        cover_image_url: row.cover_image_url,
        author_name: row.author_name,
        title: titleInLocale ?? row.title_en ?? row.title_es ?? row.title_ca ?? row.slug,
        excerpt: excerptInLocale ?? row.excerpt_en ?? row.excerpt_es ?? row.excerpt_ca ?? "",
        content: contentInLocale ?? row.content_en ?? row.content_es ?? row.content_ca ?? "",
        translationMissing,
        seo_title: seoTitle,
        meta_description: metaDesc,
        keywords: (extra.keywords as string[] | null) ?? [],
      },
    };
  });

export const listBlogSlugsForSitemap = createServerFn({ method: "GET" }).handler(async () => {
  const { data: rows } = await supabaseAdmin
    .from("blog_posts")
    .select("slug, slug_es, slug_ca, slug_en, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });
  return { posts: (rows ?? []).map((r) => ({ published_at: r.published_at, paths: postPaths(r) })) };
});

// ---------------------------------------------------------------------------
// ADMIN: list (includes drafts and translation status)
// ---------------------------------------------------------------------------

export interface AdminBlogPostRow {
  id: string;
  wp_id: number | null;
  slug: string;
  slug_en: string;
  status: string;
  published_at: string;
  cover_image_url: string | null;
  author_name: string | null;
  title_en: string | null;
  hasEs: boolean;
  hasCa: boolean;
}

export const adminListBlogPosts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ posts: AdminBlogPostRow[] }> => {
    await assertSuperAdmin(context.userId);
    const { data: rows, error } = await supabaseAdmin
      .from("blog_posts")
      .select(
        "id, wp_id, slug, slug_es, slug_ca, slug_en, status, published_at, cover_image_url, author_name, title_en, title_es, title_ca, content_en, content_es, content_ca",
      )
      .order("published_at", { ascending: false });
    if (error) throw new Error(error.message);
    return {
      posts: (rows ?? []).map((r) => ({
        id: r.id,
        wp_id: r.wp_id,
        slug: localeSlug(r, "es"),
        slug_en: localeSlug(r, "en"),
        status: r.status,
        published_at: r.published_at,
        cover_image_url: r.cover_image_url,
        author_name: r.author_name,
        title_en: r.title_en,
        hasEs: !!(r.title_es && r.content_es),
        hasCa: !!(r.title_ca && r.content_ca),
      })),
    };
  });

// ---------------------------------------------------------------------------
// ADMIN: import from WordPress
// ---------------------------------------------------------------------------

const DEFAULT_WP = "https://kleff.es";

export const adminImportWordPress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({
      baseUrl: z.string().url().default(DEFAULT_WP),
      perPage: z.number().int().min(1).max(100).default(100),
    }).parse(data),
  )
  .handler(async ({ data, context }) => {
    if (!context.claims?.email) {
      // ok — only super_admins should call this. Defensive double-check via RLS-allowed query
    }

    // We only allow super_admins to run this — confirm by trying to read user_roles
    const { data: roleRows, error: roleErr } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (roleErr) throw new Error(roleErr.message);
    const isSuperAdmin = (roleRows ?? []).some((r) => r.role === "super_admin");
    if (!isSuperAdmin) {
      throw new Error("Solo super-administradores pueden importar desde WordPress.");
    }

    const allPosts: WPPost[] = [];
    let page = 1;
    // Fetch all pages (37 posts → 1 page at per_page=100)
    while (true) {
      const url = `${data.baseUrl}/wp-json/wp/v2/posts?per_page=${data.perPage}&page=${page}&_embed=wp:featuredmedia,author`;
      const res = await fetch(url);
      if (!res.ok) {
        if (page === 1) throw new Error(`WordPress API error: ${res.status}`);
        break;
      }
      const batch = (await res.json()) as WPPost[];
      if (!Array.isArray(batch) || batch.length === 0) break;
      allPosts.push(...batch);
      const totalPages = Number(res.headers.get("x-wp-totalpages") ?? "1");
      if (page >= totalPages) break;
      page++;
    }

    let imported = 0;
    let skipped = 0;
    for (const p of allPosts) {
      try {
        await upsertWordPressPost(p);
        imported++;
      } catch (e) {
        console.error("[blog] import failed for wp post", p.id, e);
        skipped++;
      }
    }

    return { total: allPosts.length, imported, skipped };
  });

interface WPPost {
  id: number;
  date: string;
  slug: string;
  status: string;
  title: { rendered: string };
  content: { rendered: string };
  excerpt: { rendered: string };
  _embedded?: {
    "wp:featuredmedia"?: Array<{ source_url?: string }>;
    author?: Array<{ name?: string }>;
  };
}

async function upsertWordPressPost(p: WPPost) {
  const cover = p._embedded?.["wp:featuredmedia"]?.[0]?.source_url ?? null;
  const author = p._embedded?.author?.[0]?.name ?? null;

  // Sanitize: WP renders titles with HTML entities — decode them
  const titleEn = decodeEntities(stripTags(p.title.rendered)).trim();
  const excerptEn = decodeEntities(stripTags(p.excerpt.rendered)).trim().slice(0, 500);
  const { sanitizeHtml } = await import("@/lib/sanitize.server");
  const contentEn = sanitizeHtml(p.content.rendered);

  const slug = p.slug;

  await supabaseAdmin
    .from("blog_posts")
    .upsert(
      {
        wp_id: p.id,
        slug,
        slug_en: slug,
        status: p.status === "publish" ? "published" : "draft",
        published_at: p.date,
        author_name: author,
        cover_image_url: cover,
        title_en: titleEn,
        excerpt_en: excerptEn,
        content_en: contentEn,
      },
      { onConflict: "wp_id" },
    );
}

function stripTags(html: string) {
  return html.replace(/<[^>]+>/g, "");
}
function decodeEntities(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, "\u201C")
    .replace(/&#8221;/g, "\u201D")
    .replace(/&hellip;/g, "…")
    .replace(/&nbsp;/g, " ");
}

// ---------------------------------------------------------------------------
// ADMIN: translate one post (EN → ES + CA)
// ---------------------------------------------------------------------------

export const adminTranslateBlogPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid(), force: z.boolean().default(false) }).parse(data))
  .handler(async ({ data, context }) => {
    // super_admin check
    const { data: roleRows } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (!(roleRows ?? []).some((r) => r.role === "super_admin")) {
      throw new Error("Solo super-administradores pueden traducir posts.");
    }

    return translateMissingLanguages(data.id, data.force);
  });

const LANGS = {
  es: "Spanish (Spain, castellano)",
  ca: "Catalan (Català)",
  en: "English",
} as const;
type LangKey = keyof typeof LANGS;

/** Detects the source language (ES > EN > CA) and fills the missing ones. */
async function translateMissingLanguages(id: string, force: boolean) {
  const { data: row, error } = await supabaseAdmin.from("blog_posts").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) throw new Error("Post no encontrado");
  const r = row as unknown as Record<string, string | null>;
  const has = (k: LangKey) => !!(r[`title_${k}`] && r[`content_${k}`]);
  const source = (["es", "en", "ca"] as LangKey[]).find(has);
  if (!source) throw new Error("El post no tiene contenido en ningún idioma para traducir");

  const src = { title: r[`title_${source}`]!, excerpt: r[`excerpt_${source}`] ?? "", content: r[`content_${source}`]! };
  const updates: Record<string, string> = {};
  // A language without its own address gets one from its title (source included);
  // existing addresses are never changed by a translation, so shared links keep working.
  if (!r[`slug_${source}`] && slugify(src.title).length > 1) {
    updates[`slug_${source}`] = await freeSlug(source, slugify(src.title), id);
  }
  const generated: string[] = [];
  const failed: string[] = [];
  for (const target of (["es", "ca", "en"] as LangKey[]).filter((k) => k !== source)) {
    if (!force && has(target)) continue;
    const out = await translatePost(src, LANGS[source], LANGS[target]);
    if (out) {
      updates[`title_${target}`] = out.title;
      updates[`excerpt_${target}`] = out.excerpt;
      updates[`content_${target}`] = out.content;
      if (!r[`slug_${target}`]) {
        const base = slugify(out.slug || out.title);
        if (base.length > 1) updates[`slug_${target}`] = await freeSlug(target, base, id);
      }
      generated.push(target.toUpperCase());
    } else failed.push(target.toUpperCase());
  }
  if (Object.keys(updates).length > 0) {
    const { error: updErr } = await supabaseAdmin.from("blog_posts").update(updates as never).eq("id", id);
    if (updErr) throw new Error(updErr.message);
  }
  if (failed.length && !generated.length) {
    throw new Error(`La IA no respondió al traducir a ${failed.join(", ")}. Inténtalo de nuevo en unos minutos.`);
  }
  return { ok: true, source: source.toUpperCase(), generated, failed, fieldsUpdated: Object.keys(updates).length };
}

async function translatePost(
  src: { title: string; excerpt: string; content: string },
  sourceLanguage: string,
  targetLanguage: string,
): Promise<{ title: string; excerpt: string; content: string; slug: string } | null> {
  const { aiText } = await import("@/lib/ai.server");

  const system =
    `You translate KLEFF blog posts (a Barcelona board games community) from ${sourceLanguage} to ${targetLanguage}. ` +
    `Return a single JSON object with keys "title", "excerpt", "content", "slug". ` +
    `- "slug" is a short SEO-friendly URL slug in ${targetLanguage} for the translated title: 3 to 7 lowercase words joined by hyphens, no accents, no stop-word padding, keeping game and brand names. ` +
    `Rules: ` +
    `- Translate naturally and idiomatically. Keep the warm, energetic, community tone. ` +
    `- The "content" field is HTML. Preserve ALL HTML tags, attributes, classes, ids, data-* attributes EXACTLY. Only translate user-visible text inside tags. ` +
    `- Preserve <a href="..."> URLs untouched. ` +
    `- Do NOT translate: brand names (KLEFF, BoardGameGeek, Meetup, WhatsApp, Catan, Wingspan, etc.), proper nouns, place names. ` +
    `- Do NOT translate game titles (e.g. "Blood on the Clocktower", "Misma Mente", "Quorum") — keep them as-is. ` +
    `- Preserve emojis, numbers, dates. ` +
    `- Respond ONLY with the JSON object. No markdown fence, no commentary.`;

  const content = await aiText({
    tag: "[blog]",
    json: true,
    system,
    user: JSON.stringify(src),
  });
  if (!content) return null;
  try {
    const parsed = JSON.parse(content) as { title?: string; excerpt?: string; content?: string; slug?: string };
    if (!parsed.title || !parsed.content) return null;
    return {
      title: parsed.title,
      excerpt: parsed.excerpt ?? "",
      content: parsed.content,
      slug: typeof parsed.slug === "string" ? parsed.slug : "",
    };
  } catch (e) {
    console.error("[blog] AI returned invalid JSON", e);
    return null;
  }
}

// ---------------------------------------------------------------------------
// ADMIN: mirror external images (kleff.es) into our own storage bucket
// ---------------------------------------------------------------------------

export const adminMirrorBlogImages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roleRows } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (!(roleRows ?? []).some((r) => r.role === "super_admin")) {
      throw new Error("Solo super-administradores pueden rehospedar imágenes.");
    }

    const { data: rows, error } = await supabaseAdmin
      .from("blog_posts")
      .select("id, slug, cover_image_url, content_en, content_es, content_ca");
    if (error) throw new Error(error.message);

    const cache = new Map<string, string>(); // src URL -> new URL
    let covers = 0;
    let inline = 0;
    let failed = 0;

    const isExternal = (u: string | null) =>
      !!u && /^https?:\/\/(www\.)?kleff\.es\//i.test(u);

    const mirror = async (src: string, slugHint: string): Promise<string | null> => {
      const cached = cache.get(src);
      if (cached) return cached;
      try {
        const res = await fetch(src);
        if (!res.ok) {
          failed++;
          return null;
        }
        const ct = res.headers.get("content-type") ?? "image/jpeg";
        const ext = ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : ct.includes("gif") ? "gif" : "jpg";
        const buf = new Uint8Array(await res.arrayBuffer());
        // derive a stable filename from the URL basename + slug
        const baseName = src.split("/").pop()?.split("?")[0]?.replace(/\.[a-z0-9]+$/i, "") ?? "img";
        const safe = baseName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "img";
        const suffix = Math.random().toString(36).slice(2, 8);
        const path = `blog/${slugHint}/${safe}-${suffix}.${ext}`;
        const { error: upErr } = await supabaseAdmin.storage
          .from("media")
          .upload(path, buf, { contentType: ct, upsert: false });
        if (upErr) {
          failed++;
          return null;
        }
        const { data: pub } = supabaseAdmin.storage.from("media").getPublicUrl(path);
        cache.set(src, pub.publicUrl);
        return pub.publicUrl;
      } catch {
        failed++;
        return null;
      }
    };

    const rewriteHtml = async (html: string | null, slug: string): Promise<{ out: string | null; changed: boolean; count: number }> => {
      if (!html) return { out: html, changed: false, count: 0 };
      const matches = [...html.matchAll(/https?:\/\/(?:www\.)?kleff\.es\/[^\s"'<>)]+\.(?:jpe?g|png|gif|webp)/gi)];
      if (matches.length === 0) return { out: html, changed: false, count: 0 };
      let out = html;
      let n = 0;
      for (const m of matches) {
        const orig = m[0];
        // replace each unique URL once
        if (!cache.has(orig)) {
          const next = await mirror(orig, slug);
          if (!next) continue;
        }
        const next = cache.get(orig);
        if (!next) continue;
        // global replace of this exact string
        out = out.split(orig).join(next);
        n++;
      }
      return { out, changed: n > 0, count: n };
    };

    for (const row of rows ?? []) {
      const updates: {
        cover_image_url?: string;
        content_en?: string;
        content_es?: string;
        content_ca?: string;
      } = {};

      if (isExternal(row.cover_image_url)) {
        const next = await mirror(row.cover_image_url as string, row.slug);
        if (next) {
          updates.cover_image_url = next;
          covers++;
        }
      }

      const en = await rewriteHtml(row.content_en, row.slug);
      if (en.changed && en.out) {
        updates.content_en = en.out;
        inline += en.count;
      }
      const es = await rewriteHtml(row.content_es, row.slug);
      if (es.changed && es.out) {
        updates.content_es = es.out;
        inline += es.count;
      }
      const ca = await rewriteHtml(row.content_ca, row.slug);
      if (ca.changed && ca.out) {
        updates.content_ca = ca.out;
        inline += ca.count;
      }

      if (Object.keys(updates).length > 0) {
        const { error: updErr } = await supabaseAdmin
          .from("blog_posts")
          .update(updates)
          .eq("id", row.id);
        if (updErr) console.error("[blog] mirror update failed", row.slug, updErr);
      }
    }

    return { covers, inline, failed };
  });

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const RESERVED_SLUGS = new Set(Object.values(PAGE_SLUGS).flatMap((o) => Object.values(o)));

/** Is `slug` already the address of another post in that language (or a site page)? */
async function slugTaken(locale: Locale, slug: string, exceptId: string | null): Promise<boolean> {
  if (RESERVED_SLUGS.has(slug)) return true;
  let q = supabaseAdmin.from("blog_posts").select("id").or(`slug_${locale}.eq.${slug},slug.eq.${slug}`).limit(2);
  if (exceptId) q = q.neq("id", exceptId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).length > 0;
}

async function freeSlug(locale: Locale, base: string, exceptId: string | null): Promise<string> {
  const { data, error } = await supabaseAdmin.from("blog_posts").select("id, slug, slug_es, slug_ca, slug_en");
  if (error) throw new Error(error.message);
  const used = new Set<string>(RESERVED_SLUGS);
  for (const r of data ?? []) {
    if (r.id === exceptId) continue;
    used.add(r.slug);
    const own = (r as BlogSlugRow)[`slug_${locale}`];
    if (own) used.add(own);
  }
  return firstFree(base, (x) => used.has(x));
}

function pickLocaleString(locale: Locale, es: string | null, ca: string | null, en: string | null): string {
  const v = locale === "es" ? es : locale === "ca" ? ca : en;
  return (v && v.trim() !== "" ? v : null) ?? es ?? en ?? ca ?? "";
}
function pickLocaleStringStrict(
  locale: Locale,
  es: string | null,
  ca: string | null,
  en: string | null,
): string | null {
  const v = locale === "es" ? es : locale === "ca" ? ca : en;
  return v && v.trim() !== "" ? v : null;
}

// ---------------------------------------------------------------------------
// ADMIN: create / update / get / delete posts (rich text editor)
// ---------------------------------------------------------------------------

export const adminGetBlogPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { data: row, error } = await supabaseAdmin
      .from("blog_posts").select("*").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    return { post: row };
  });

export const adminCreateBlogPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({
    slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
    title_es: z.string().min(1).max(300),
  }).parse(data))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    if (await slugTaken("es", data.slug, null)) throw new Error("Ese enlace ya lo usa otro artículo o una página de la web.");
    const { data: row, error } = await supabaseAdmin
      .from("blog_posts")
      .insert({
        slug: data.slug,
        slug_es: data.slug,
        title_es: data.title_es,
        status: "draft",
        published_at: new Date().toISOString(),
      } as never)
      .select("id").single();
    if (error) throw new Error(error.message);
    return { id: (row as { id: string }).id };
  });

export const adminUpdateBlogPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({
    id: z.string().uuid(),
    patch: z.object({
      slug_es: z.string().max(200).nullable().optional(),
      slug_ca: z.string().max(200).nullable().optional(),
      slug_en: z.string().max(200).nullable().optional(),
      status: z.enum(["draft", "published"]).optional(),
      published_at: z.string().optional(),
      cover_image_url: z.string().max(2000).nullable().optional(),
      author_name: z.string().max(200).nullable().optional(),
      title_es: z.string().max(300).nullable().optional(),
      title_ca: z.string().max(300).nullable().optional(),
      title_en: z.string().max(300).nullable().optional(),
      excerpt_es: z.string().max(2000).nullable().optional(),
      excerpt_ca: z.string().max(2000).nullable().optional(),
      excerpt_en: z.string().max(2000).nullable().optional(),
      content_es: z.string().max(200000).nullable().optional(),
      content_ca: z.string().max(200000).nullable().optional(),
      content_en: z.string().max(200000).nullable().optional(),
      tags: z.array(z.string().max(50)).max(20).optional(),
      keywords: z.array(z.string().max(80)).max(30).optional(),
      seo_title_es: z.string().max(160).nullable().optional(),
      seo_title_ca: z.string().max(160).nullable().optional(),
      seo_title_en: z.string().max(160).nullable().optional(),
      meta_description_es: z.string().max(320).nullable().optional(),
      meta_description_ca: z.string().max(320).nullable().optional(),
      meta_description_en: z.string().max(320).nullable().optional(),
      reading_time_minutes: z.number().int().min(0).max(240).nullable().optional(),
    }),
  }).parse(data))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { sanitizeHtml } = await import("@/lib/sanitize.server");
    const patch = { ...data.patch } as Record<string, unknown>;
    for (const k of ["content_es", "content_ca", "content_en"] as const) {
      const v = patch[k];
      if (typeof v === "string") patch[k] = sanitizeHtml(v);
    }

    // Per-language addresses: a typed one must be free; an empty one is derived
    // from that language's title; a replaced one is kept in old_slugs so links
    // already shared keep redirecting to the new address.
    const { data: current, error: curErr } = await supabaseAdmin
      .from("blog_posts").select("slug, slug_es, slug_ca, slug_en, old_slugs, title_es, title_ca, title_en").eq("id", data.id).single();
    if (curErr) throw new Error(curErr.message);
    const retired = new Set<string>(current.old_slugs ?? []);
    const names: Record<Locale, string> = { es: "castellano", ca: "catalán", en: "inglés" };
    for (const loc of BLOG_LOCALES) {
      const key = `slug_${loc}` as const;
      if (!(key in patch)) continue;
      const before = current[key];
      const typed = slugify(String(patch[key] ?? ""), 200);
      let next: string | null = typed.length > 1 ? typed : null;
      if (next && next !== before && (await slugTaken(loc, next, data.id))) {
        throw new Error(`El enlace en ${names[loc]} «${next}» ya lo usa otro artículo o una página de la web.`);
      }
      if (!next) {
        const title = (key in patch ? (patch[`title_${loc}`] as string | null | undefined) : undefined) ?? current[`title_${loc}`];
        const base = title ? slugify(title) : "";
        next = base.length > 1 ? await freeSlug(loc, base, data.id) : before;
      }
      patch[key] = next;
      if (before && before !== next) retired.add(before);
    }
    const live = new Set(BLOG_LOCALES.map((l) => (patch[`slug_${l}`] as string | null | undefined) ?? current[`slug_${l}`]));
    const oldSlugs = [...retired].filter((x) => !live.has(x) && x !== current.slug);
    if (oldSlugs.join("|") !== (current.old_slugs ?? []).join("|")) patch.old_slugs = oldSlugs;
    const { error } = await supabaseAdmin
      .from("blog_posts").update(patch as never).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminTranslateBlogPostFromEs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid(), force: z.boolean().default(false) }).parse(data))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    return translateMissingLanguages(data.id, data.force);
  });

export const adminDeleteBlogPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { error } = await supabaseAdmin.from("blog_posts").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

