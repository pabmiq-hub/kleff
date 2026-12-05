// Shared rules for the Slow Friending guide and the per-event games catalogue:
// public paths by language, which games an event exposes and which events are
// still open to sign up. Browser + server safe (used by emails too).

export type GuideLang = "es" | "ca" | "en";

export const GUIDE_PATHS: Record<GuideLang, string> = {
  es: "/guia-slow-friending",
  ca: "/ca/guia-slow-friending",
  en: "/en/slow-friending-guide",
};

export const GAMES_PATHS: Record<GuideLang, string> = {
  es: "/juegos-slow-friending",
  ca: "/ca/jocs-slow-friending",
  en: "/en/slow-friending-games",
};

export const MAX_EVENT_GAMES = 40;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Any stored/unknown language value falls back to Spanish. */
export function guideLang(value: unknown): GuideLang {
  const v = String(value ?? "").toLowerCase().slice(0, 2);
  return v === "en" || v === "ca" ? v : "es";
}

export function guidePath(lang: unknown): string {
  return GUIDE_PATHS[guideLang(lang)];
}

/** Catalogue path, scoped to one event when a slug or id is given. */
export function gamesPath(lang: unknown, eventRef?: string | null): string {
  const base = GAMES_PATHS[guideLang(lang)];
  const ref = String(eventRef ?? "").trim();
  return ref ? `${base}?evento=${encodeURIComponent(ref)}` : base;
}

/** Keeps valid game ids only, in the organizer's order, without repeats. */
export function normalizeGameIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const raw of value) {
    const id = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (UUID.test(id) && !out.includes(id)) out.push(id);
    if (out.length >= MAX_EVENT_GAMES) break;
  }
  return out;
}

export interface EventGamesFlags {
  games_catalog_enabled?: boolean | null;
  games_catalog?: unknown;
}

/** The catalogue is public only when switched on and with at least one game. */
export function catalogVisible(event: EventGamesFlags | null | undefined): boolean {
  return event?.games_catalog_enabled === true && normalizeGameIds(event.games_catalog).length > 0;
}

export interface EventListingRow {
  status?: string | null;
  date?: string | null;
  registration_open?: boolean | null;
  is_test_event?: boolean | null;
  module?: string | null;
}

/** Not finished, not a test, not a private professional event, today or later. */
export function isUpcomingEvent(event: EventListingRow, today: string): boolean {
  if (!event.date || event.is_test_event === true) return false;
  if (event.module === "professional") return false;
  if (!["pending", "active"].includes(String(event.status))) return false;
  return String(event.date).slice(0, 10) >= today;
}

/** Upcoming and still accepting sign-ups. */
export function isOpenForSignup(event: EventListingRow, today: string): boolean {
  return isUpcomingEvent(event, today) && event.registration_open !== false;
}

/** Calendar day in Barcelona, as YYYY-MM-DD. */
export function madridToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(now);
}
