// Pure rules for registration events that run on several dates.
// `event_date` / `event_location` stay the FIRST date (reminders, the Wednesday
// cut-off and series all key on it); `extra_sessions` holds only the later
// dates, each with an optional place of its own. Client- and server-safe.

export type ExtraSession = { starts_at: string; location: string | null };
export type EventSession = { start: Date; iso: string; location: string | null };

export const MAX_EXTRA_SESSIONS = 11;

export interface SessionsFormLike {
  event_date?: string | null;
  event_location?: string | null;
  extra_sessions?: unknown;
}

function validTime(iso: unknown): number | null {
  if (typeof iso !== "string" || !iso) return null;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

/** Valid, de-duplicated extra dates in chronological order. */
export function normalizeExtraSessions(raw: unknown): ExtraSession[] {
  if (!Array.isArray(raw)) return [];
  const byTime = new Map<number, ExtraSession>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const t = validTime(r["starts_at"]);
    if (t === null || byTime.has(t)) continue;
    const loc = typeof r["location"] === "string" ? r["location"].trim().slice(0, 300) : "";
    byTime.set(t, { starts_at: new Date(t).toISOString(), location: loc || null });
  }
  return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([, s]) => s).slice(0, MAX_EXTRA_SESSIONS);
}

/**
 * Every date of the event, first one included, in chronological order.
 * A date without its own place uses the event's main location.
 */
export function eventSessions(form: SessionsFormLike): EventSession[] {
  const first = validTime(form.event_date);
  if (first === null) return [];
  const main = form.event_location?.trim() || null;
  const out: EventSession[] = [{ start: new Date(first), iso: new Date(first).toISOString(), location: main }];
  for (const s of normalizeExtraSessions(form.extra_sessions)) {
    const t = new Date(s.starts_at).getTime();
    if (t <= first) continue;
    out.push({ start: new Date(t), iso: s.starts_at, location: s.location ?? main });
  }
  return out;
}

/** The date that ends the event: the last one (the only one when there is one). */
export function lastEventDate(form: SessionsFormLike): Date | null {
  const all = eventSessions(form);
  return all[all.length - 1]?.start ?? null;
}

/** Why a set of extra dates cannot be saved, or null when it can. */
export function extraSessionsError(eventDate: string | null | undefined, extras: unknown): string | null {
  const list = normalizeExtraSessions(extras);
  if (!list.length) return null;
  const first = validTime(eventDate);
  if (first === null) return "Indica primero la fecha principal del evento antes de añadir más fechas.";
  if (list.some((s) => new Date(s.starts_at).getTime() <= first)) {
    return "Las fechas adicionales deben ser posteriores a la primera fecha del evento.";
  }
  return null;
}

/** Turns a list of dates typed in any order into first date + extra dates. */
export function splitSessions(list: unknown): {
  event_date: string | null; event_location: string | null; extra_sessions: ExtraSession[];
} {
  const [first, ...rest] = normalizeExtraSessions(list);
  if (!first) return { event_date: null, event_location: null, extra_sessions: [] };
  return { event_date: first.starts_at, event_location: first.location, extra_sessions: rest };
}
