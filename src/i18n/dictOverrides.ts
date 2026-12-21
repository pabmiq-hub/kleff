/**
 * Global text overrides for the translation dictionaries (src/i18n/dictionaries.ts).
 *
 * Every string rendered through `t.*` (header, footer, cookies, page copy…) can be
 * changed from the visual editor without touching code. Overrides are stored in
 * content_overrides under the pseudo-page GLOBAL_PAGE_PATH with element ids
 * "dict:<path.in.dictionary>" and apply to every page that renders that string.
 */

export const GLOBAL_PAGE_PATH = "/__global__";
export const DICT_PREFIX = "dict:";

/** Invisible separator wrapped around a dictionary key while the admin edits. */
const MARK = "\u2063";
const MARK_RE = new RegExp(`${MARK}[A-Za-z0-9_.\\-]+${MARK}`, "g");

export type DictTexts = Record<string, string>;

type Tree = { [k: string]: unknown } | unknown[];

const isTree = (v: unknown): v is Tree => !!v && typeof v === "object";

/**
 * Returns a copy of `base` where overridden strings are replaced.
 * With `markers`, every string is prefixed by its key (invisible) so a click on
 * rendered text can be mapped back to the dictionary entry.
 * Returns `base` itself when there is nothing to apply (stable identity).
 */
export function applyDictOverrides<T>(base: T, texts: DictTexts, markers: boolean): T {
  if (!markers && Object.keys(texts).length === 0) return base;
  const walk = (node: unknown, path: string): unknown => {
    if (typeof node === "string") {
      const value = path in texts ? texts[path] : node;
      return markers ? `${MARK}${path}${MARK}${value}` : value;
    }
    if (Array.isArray(node)) return node.map((v, i) => walk(v, path ? `${path}.${i}` : String(i)));
    if (isTree(node)) {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) out[k] = walk(v, path ? `${path}.${k}` : k);
      return out;
    }
    return node;
  };
  return walk(base, "") as T;
}

/** Original (un-overridden) string at a dotted path, or undefined. */
export function readDictValue(base: unknown, key: string): string | undefined {
  let cur: unknown = base;
  for (const part of key.split(".")) {
    if (!isTree(cur)) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string" ? cur : undefined;
}

/** All dictionary keys found in a piece of rendered text, in order. */
export function decodeDictKeys(text: string): string[] {
  return (text.match(MARK_RE) ?? []).map((m) => m.slice(1, -1));
}

/** Removes editor markers (never persist them). */
export function stripDictMarkers(text: string): string {
  return text.replace(MARK_RE, "");
}

/** Overrides are plain text: drop tags the panel/inline editor may have produced. */
export function toPlainText(html: string): string {
  return stripDictMarkers(html)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
