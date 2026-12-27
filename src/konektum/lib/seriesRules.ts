export const slugifySeries = (input: string): string =>
  input.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-")
    .replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 100).replace(/-$/, "");

export interface SeriesBaseEvent {
  id: string;
  name: string;
  date: string;
  organizer_id: string | null;
  series_id: string | null;
  slug: string | null;
}

export function canUsePreviousEvent(previous: SeriesBaseEvent, current: SeriesBaseEvent): boolean {
  return previous.id !== current.id && previous.date < current.date
    && !!current.organizer_id && previous.organizer_id === current.organizer_id
    && !previous.series_id;
}

export function seriesError(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null) {
    const e = error as { code?: string; message?: string };
    if (e.code === "23505") return "Ese enlace de serie ya existe. Elige otro o asocia el evento a la serie existente.";
    if (e.code === "42501") return "Tu sesión no tiene permiso para gestionar esta serie. Vuelve a iniciar sesión.";
    if (e.code === "P0001" && e.message) return e.message;
  }
  return fallback;
}
