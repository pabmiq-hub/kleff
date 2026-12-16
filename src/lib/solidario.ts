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
