// Formato ligero de los textos que escribe el organizador en Solidario: **negrita**, *cursiva*,
// listas (- o 1.) y enlaces. Reglas puras: la página las pinta con React y los correos con HTML escapado,
// así que el texto del organizador nunca se interpreta como HTML.
export type RichInline = { kind: "text" | "bold" | "italic" | "link"; value: string };
export type RichBlock =
  | { kind: "p"; lines: RichInline[][] }
  | { kind: "ul" | "ol"; items: RichInline[][] };

const INLINE = /\*\*([^*\n]+?)\*\*|\*([^*\s][^*\n]*?)\*|(https?:\/\/[^\s<>"]+)/g;
const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*\d{1,3}[.)]\s+(.*)$/;

export function richInline(text: string): RichInline[] {
  const out: RichInline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    let raw = m[0];
    let kind: RichInline["kind"] = "text", value = raw;
    if (m[1] !== undefined) { kind = "bold"; value = m[1]; }
    else if (m[2] !== undefined) { kind = "italic"; value = m[2]; }
    else if (m[3] !== undefined) {
      // La puntuación final de la frase no forma parte del enlace.
      raw = raw.replace(/[.,;:!?)\]]+$/, "");
      kind = "link"; value = raw;
    }
    if (at > last) out.push({ kind: "text", value: text.slice(last, at) });
    out.push({ kind, value });
    last = at + raw.length;
  }
  if (last < text.length) out.push({ kind: "text", value: text.slice(last) });
  return out;
}

/**
 * Repara marcas cuyo cierre quedó en la línea siguiente (`**título\n**`), típico al seleccionar la línea
 * entera con su salto: el cierre vuelve a su línea para que se pinte como negrita o cursiva.
 */
export function normalizeRich(text: string | null | undefined): string {
  return (text ?? "").replace(/\r\n?/g, "\n")
    .replace(/(^|[^*])(\*{1,2})(?!\*)([^*\n]*[^*\s])[ \t]*\n[ \t]*\2(?!\*)(?=[ \t]*(\n|$))/g, "$1$2$3$2\n");
}

export function richBlocks(text: string | null | undefined): RichBlock[] {
  const blocks: RichBlock[] = [];
  let current: RichBlock | null = null;
  for (const line of normalizeRich(text).split("\n")) {
    if (!line.trim()) { current = null; continue; }
    const bullet = BULLET.exec(line), numbered = bullet ? null : NUMBERED.exec(line);
    const kind = bullet ? "ul" : numbered ? "ol" : "p";
    const content = richInline((bullet?.[1] ?? numbered?.[1] ?? line).trim());
    if (!current || current.kind !== kind) { current = kind === "p" ? { kind, lines: [] } : { kind, items: [] }; blocks.push(current); }
    if (current.kind === "p") current.lines.push(content); else current.items.push(content);
  }
  return blocks;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const inlineHtml = (parts: RichInline[]) => parts.map((p) =>
  p.kind === "bold" ? `<strong>${esc(p.value)}</strong>`
    : p.kind === "italic" ? `<em>${esc(p.value)}</em>`
      : p.kind === "link" ? `<a href="${esc(p.value)}" style="color:inherit;">${esc(p.value)}</a>`
        : esc(p.value)).join("");

/** El mismo formato para los correos, con todo el texto escapado. */
export function richHtml(text: string | null | undefined): string {
  return richBlocks(text).map((b) =>
    b.kind === "p"
      ? `<p style="margin:0 0 8px;">${b.lines.map(inlineHtml).join("<br>")}</p>`
      : `<${b.kind} style="margin:0 0 8px;padding-left:20px;">${b.items.map((i) => `<li>${inlineHtml(i)}</li>`).join("")}</${b.kind}>`).join("");
}

/** Edición del cuadro de texto para los botones de formato: devuelve el texto nuevo y la selección resultante. */
export function applyRichFormat(text: string, start: number, end: number, format: "bold" | "italic" | "list"): { text: string; start: number; end: number } {
  if (format === "list") {
    const from = text.lastIndexOf("\n", start - 1) + 1;
    const nl = text.indexOf("\n", end);
    const to = nl === -1 ? text.length : nl;
    const lines = text.slice(from, to).split("\n");
    const all = lines.every((l) => !l.trim() || BULLET.test(l));
    const next = lines.map((l) => (!l.trim() && lines.length > 1 ? l : all ? l.replace(/^\s*[-*•]\s+/, "") : BULLET.test(l) ? l : `- ${l}`)).join("\n");
    return { text: text.slice(0, from) + next + text.slice(to), start: from, end: from + next.length };
  }
  const mark = format === "bold" ? "**" : "*";
  if (start === end) {
    const word = format === "bold" ? "negrita" : "cursiva";
    return { text: text.slice(0, start) + mark + word + mark + text.slice(end), start: start + mark.length, end: start + mark.length + word.length };
  }
  // Las marcas se ponen línea a línea y sin espacios ni saltos dentro: `**texto\n**` no se pintaría.
  const next = text.slice(start, end).split("\n").map((line) => {
    const m = /^(\s*)(.*?)(\s*)$/.exec(line);
    return m && m[2] ? `${m[1]}${mark}${m[2]}${mark}${m[3]}` : line;
  }).join("\n");
  return { text: text.slice(0, start) + next + text.slice(end), start, end: start + next.length };
}
