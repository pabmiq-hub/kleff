// Reglas puras de Solidario (rifa benéfica). Compartidas por el formulario público, el panel y los correos.

export type TicketRules = { euros_per_ticket: number; bonus_enabled: boolean; bonus_every: number; bonus_tickets: number };

/** Números que corresponden a un total aportado. Misma fórmula que solidario_sync_tickets (db/solidario.sql). */
export function ticketsFor(total: number, r: TicketRules): number {
  if (!(total > 0) || !(r.euros_per_ticket > 0)) return 0;
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / Math.round(r.euros_per_ticket * 100));
  const bonus = r.bonus_enabled && r.bonus_every > 0 ? Math.floor(cents / Math.round(r.bonus_every * 100)) * r.bonus_tickets : 0;
  return base + bonus;
}

/** Cómo dice la persona que hará el abono. Solo orienta dónde buscar el pago: validar sigue siendo manual. */
export const PAYMENT_METHODS = ["transfer", "bizum", "cash", "paypal", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const paymentMethod = (v: unknown): PaymentMethod | null => (PAYMENT_METHODS as readonly unknown[]).includes(v) ? (v as PaymentMethod) : null;

/** Formas de abono que ofrece una edición, en el orden fijo. Sin ninguna válida, se ofrecen todas. */
export function eventMethods(v: unknown): PaymentMethod[] {
  const picked = Array.isArray(v) ? PAYMENT_METHODS.filter((m) => v.includes(m)) : [];
  return picked.length ? picked : [...PAYMENT_METHODS];
}

export const emailKey = (v: string) => v.trim().toLowerCase();

/** Acepta «12», «12,5» o «12.50 €». Devuelve null si no es un importe válido. */
export function parseAmount(v: string | number): number | null {
  const n = typeof v === "number" ? v : Number(String(v).replace(/[€\s]/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0 || n > 100000) return null;
  return Math.round(n * 100) / 100;
}

export const euros = (n: number) => `${n.toLocaleString("es-ES", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;
export const ticketLabel = (n: number) => `#${String(n).padStart(3, "0")}`;

/** «#001–#004, #009»: agrupa números consecutivos. */
export function formatTickets(numbers: number[]): string {
  const s = [...new Set(numbers)].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const start = s[i]!;
    let end = start;
    while (s[i + 1] === end + 1) { end = s[i + 1]!; i++; }
    out.push(end === start ? ticketLabel(start) : end === start + 1 ? `${ticketLabel(start)}, ${ticketLabel(end)}` : `${ticketLabel(start)}–${ticketLabel(end)}`);
  }
  return out.join(", ");
}

/** Índice uniforme en [0, n) sin sesgo de módulo. Cada número pesa igual, así que quien tiene más números tiene más opciones. */
export function pickIndex(n: number, rand32: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0]!): number {
  if (n <= 0) return -1;
  const limit = Math.floor(0x100000000 / n) * n;
  for (;;) {
    const x = rand32();
    if (x < limit) return x % n;
  }
}

export const describeRules = (r: TicketRules) =>
  `1 número por cada ${euros(r.euros_per_ticket)}` + (r.bonus_enabled ? ` · +${r.bonus_tickets} extra por cada ${euros(r.bonus_every)}` : "");

/** Orden alfabético de los premios: sin distinguir mayúsculas ni acentos, y «7 Wonders» antes que «10 Minutos». */
export const sortAZ = <T extends { title: string }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => a.title.trim().localeCompare(b.title.trim(), "es", { sensitivity: "base", numeric: true }));

/** Siguiente unidad por sortear de un premio con varias unidades, o null cuando ya están todas sorteadas. */
export function nextUnit(units: number, drawn: readonly number[]): number | null {
  if (drawn.length >= units) return null;
  for (let u = 1; ; u++) if (!drawn.includes(u)) return u;
}

/** Premios que se reparten en total: cada unidad cuenta como un premio. */
export const totalUnits = (prizes: readonly { units: number }[]) => prizes.reduce((s, p) => s + Math.max(1, p.units), 0);

// ---- Cajas: número físico de cada unidad de premio, para la entrega ----
export type Boxed = { id: string; units: number; box_start: number | null };
export const BOX_MAX = 9999;

/** Caja de una unidad concreta: la unidad n de un premio es su primera caja + n - 1. */
export const boxOf = (start: number | null, unit: number) => (start == null ? null : start + unit - 1);

/** «Caja 4» o «Cajas 4–6». Distinto de los números de la rifa (#004) para que no se confundan. */
export const boxLabel = (start: number | null, units = 1) =>
  start == null ? null : units > 1 ? `Cajas ${start}–${start + units - 1}` : `Caja ${start}`;

/** Numeración de corrido en el orden dado: las unidades de un mismo premio quedan consecutivas. */
export function numberInOrder(prizes: readonly { id: string; units: number }[], from = 1): Map<string, number> {
  const out = new Map<string, number>();
  let n = from;
  for (const p of prizes) { out.set(p.id, n); n += Math.max(1, p.units); }
  return out;
}

/** Premio con el que se pisarían las cajas start … start + units - 1, o null si están libres. */
export function boxClash<T extends Boxed>(prizes: readonly T[], id: string | undefined, start: number, units: number): T | null {
  const end = start + Math.max(1, units) - 1;
  return prizes.find((p) => p.id !== id && p.box_start != null && p.box_start <= end && start <= p.box_start + Math.max(1, p.units) - 1) ?? null;
}

/** Primer hueco donde caben `units` cajas seguidas (rellena los huecos antes de seguir por el final). */
export function freeBoxStart(prizes: readonly Boxed[], units: number, id?: string): number {
  let start = 1;
  for (;;) {
    const clash = boxClash(prizes, id, start, units);
    if (!clash) return start;
    start = clash.box_start! + Math.max(1, clash.units);
  }
}

/** Lista de entrega: una fila por unidad, por número de caja (las que no tienen número, al final). */
export function deliveryRows<T extends { id: string; title: string; units: number; box_start: number | null; wins: readonly { unit: number }[] }>(prizes: readonly T[]) {
  const rows: Array<{ key: string; prize: T; unit: number; box: number | null; win: T["wins"][number] | null }> = [];
  for (const p of prizes) for (let u = 1; u <= Math.max(1, p.units); u++)
    rows.push({ key: `${p.id}:${u}`, prize: p, unit: u, box: boxOf(p.box_start, u), win: p.wins.find((w) => w.unit === u) ?? null });
  return rows.map((r, i) => ({ r, i })).sort((a, b) => (a.r.box ?? Infinity) - (b.r.box ?? Infinity) || a.i - b.i).map((x) => x.r);
}

/** Agrupa por correo, nunca por pseudónimo; conserva el orden de cajas dentro de cada persona. */
export function deliveryGroups<T extends { win: { ticket_id: string; delivered_at: string | null } | null }>(
  rows: readonly T[], tickets: readonly { id: string; email_key: string }[],
) {
  const keys = new Map(tickets.map((t) => [t.id, emailKey(t.email_key)]));
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    if (!row.win) continue;
    const key = keys.get(row.win.ticket_id);
    if (!key) continue;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  return [...groups].map(([key, items]) => ({ key, rows: items, delivered: items.filter((r) => r.win?.delivered_at).length }));
}

/** Búsqueda tolerante a acentos; el filtro de pendientes nunca incluye unidades sin sortear. */
export function deliveryMatches(row: { box: number | null; prize: { title: string }; win: { delivered_at: string | null } | null }, nickname: string, email: string, query: string, onlyPending: boolean) {
  if (onlyPending && (!row.win || row.win.delivered_at)) return false;
  const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return fold(`${nickname} ${email} ${row.box == null ? "" : `Caja ${row.box}`} ${row.prize.title}`).includes(fold(query));
}

// ---- Consulta privada: cada persona ve solo sus números y sus premios ----
export const foldName = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * A quién corresponde una consulta por correo o pseudónimo. Un pseudónimo que usan dos correos distintos
 * no devuelve a nadie: hay que escribir el correo, para no enseñar los números de otra persona.
 */
export function lookupPerson(query: string, donations: readonly { email_key: string; nickname: string }[]):
  { kind: "found"; key: string } | { kind: "ambiguous" } | { kind: "none" } {
  const q = query.trim();
  if (!q) return { kind: "none" };
  if (q.includes("@")) {
    const key = emailKey(q);
    return donations.some((d) => emailKey(d.email_key) === key) ? { kind: "found", key } : { kind: "none" };
  }
  const name = foldName(q);
  const keys = [...new Set(donations.filter((d) => foldName(d.nickname) === name).map((d) => emailKey(d.email_key)))];
  return keys.length === 1 ? { kind: "found", key: keys[0]! } : keys.length ? { kind: "ambiguous" } : { kind: "none" };
}

/** Los números de una persona con el premio de cada uno (número de premio = su caja), o null si no tiene premio. */
export function lookupNumbers(numbers: readonly number[], wins: readonly { number: number; title: string; box: number | null }[]) {
  const byNumber = new Map(wins.map((w) => [w.number, { title: w.title, box: w.box }]));
  return [...new Set(numbers)].sort((a, b) => a - b).map((number) => ({ number, prize: byNumber.get(number) ?? null }));
}
