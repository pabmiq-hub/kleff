import { supabaseAdmin } from "@/integrations/supabase/client.server";

const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 8000;
const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** True when the URL points to somewhere other than our own storage or a local path. */
export function isExternalImage(url: string | null | undefined): url is string {
  if (!url || url.startsWith("/")) return false;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    if (u.pathname.includes("/storage/v1/")) return false;
    return true;
  } catch {
    return false;
  }
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === "localhost" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(h) ||
    h.includes(":")
  );
}

/**
 * Copies an external image into our public `media` bucket so it can be served
 * resized through the storage image transform. Never throws: on any problem it
 * returns the original URL so saving the record keeps working.
 */
export async function mirrorExternalImage(url: string | null | undefined): Promise<string | null> {
  if (!isExternalImage(url)) return url ?? null;
  try {
    const source = new URL(url);
    if (isBlockedHost(source.hostname)) return url;

    const res = await fetch(source.toString(), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.5" },
    });
    if (!res.ok) return url;

    const type = (res.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    const ext = EXT_BY_TYPE[type];
    if (!ext) return url; // svg, gif, html error pages, etc. stay as they are

    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > MAX_BYTES) return url;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_BYTES) return url;

    const path = `cms/press-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const { error } = await supabaseAdmin.storage.from("media").upload(path, bytes, {
      contentType: type,
      upsert: false,
      cacheControl: "31536000",
    });
    if (error) return url;
    return supabaseAdmin.storage.from("media").getPublicUrl(path).data.publicUrl;
  } catch {
    return url;
  }
}
