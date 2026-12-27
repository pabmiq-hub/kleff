// @ts-nocheck
import { supabase } from "@/konektum/supabase";
import { canUsePreviousEvent, slugifySeries, type SeriesBaseEvent } from "./seriesRules";
export { slugifySeries } from "./seriesRules";

export interface EventSeries {
  id: string;
  name: string;
  slug: string;
  organizer_id: string;
  created_at: string;
  updated_at: string;
}

export interface SeriesDateEntry {
  /** ISO date, e.g. 2026-09-12 */
  date: string;
  /** HH:MM or empty */
  time: string;
}

export const buildSeriesUrl = (slug: string, organizerSlug?: string | null): string => {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/s/${slug}`;
};

export const listSeries = async (organizerUserId: string): Promise<EventSeries[]> => {
  const { data, error } = await supabase
    .from("event_series")
    .select("*")
    .eq("organizer_id", organizerUserId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []) as EventSeries[];
};

export const createSeries = async (
  organizerUserId: string,
  name: string,
  desiredSlug?: string,
): Promise<EventSeries> => {
  const slug = slugifySeries(desiredSlug || name);
  if (!slug) throw { code: "P0001", message: "Indica un enlace válido para la serie" };
  const { data, error } = await supabase.from("event_series")
    .insert([{ organizer_id: organizerUserId, name: name.trim(), slug }]).select().single();
  if (error) throw error;
  return data as EventSeries;
};

/** Load only eligible earlier editions, preserving RLS and reading all pages. */
export async function listPreviousSeriesEvents(eventId: string): Promise<SeriesBaseEvent[]> {
  const columns = "id, name, date, organizer_id, series_id, slug";
  const { data: base, error } = await supabase.from("events").select(columns).eq("id", eventId).single();
  if (error) throw error;
  const events: SeriesBaseEvent[] = [];
  let offset = 0;
  for (;;) {
    const res = await supabase.from("events").select(columns)
      .eq("organizer_id", base.organizer_id).is("series_id", null).lt("date", base.date)
      .order("date", { ascending: false }).order("id").range(offset, offset + 99);
    if (res.error) throw res.error;
    const page = res.data ?? [];
    if (!page.length) break;
    events.push(...page.filter((e: SeriesBaseEvent) => canUsePreviousEvent(e, base)));
    offset += page.length;
  }
  return events;
}

/** The database locks and commits both links together, or leaves everything unchanged. */
export async function createSeriesFromEvent(eventId: string, previousEventId: string | null, name: string, slug: string): Promise<EventSeries> {
  const { data, error } = await supabase.rpc("kon_create_series_from_event", {
    _event_id: eventId, _previous_event_id: previousEventId, _name: name.trim(), _slug: slugifySeries(slug || name),
  });
  if (error) throw error;
  const series = Array.isArray(data) ? data[0] : data;
  if (!series?.id) throw new Error("No se pudo crear la serie");
  return series as EventSeries;
}

export const updateSeries = async (
  seriesId: string,
  updates: { name?: string; slug?: string },
): Promise<void> => {
  const payload: Record<string, string> = {};
  if (updates.name !== undefined) payload.name = updates.name.trim();
  if (updates.slug !== undefined) payload.slug = slugifySeries(updates.slug);
  if (Object.keys(payload).length === 0) return;

  const { data, error } = await supabase.from("event_series").update(payload).eq("id", seriesId).select("id").single();
  if (error) throw error;
  if (!data) throw new Error("No se pudo guardar la serie");
};

/** Fields that must not be copied when cloning an event for a future date of the series */
const RESET_ON_CLONE: Record<string, unknown> = {
  status: "pending",
  participants_count: 0,
  original_participants_count: null,
  tables: null,
  custom_tables: null,
  current_round: null,
  draft_round: null,
  completed_rounds: null,
  round_started_at: null,
  round_paused_at: null,
  round_elapsed_seconds: null,
  emails_sent_at: null,
  scheduled_email_at: null,
  selection_closed_at: null,
  reminder_scheduled_at: null,
  checkin_open: null,
  public_preliminary_tables_available: false,
};

const STRIP_ON_CLONE = ["id", "created_at", "updated_at", "organizer_profile_id"];

/**
 * Clone a base event into one new event per date entry, all sharing the same series.
 * Returns the ids of the created events.
 */
export const createSeriesEventsFromBase = async (
  baseEventId: string,
  seriesId: string,
  entries: SeriesDateEntry[],
): Promise<string[]> => {
  if (entries.length === 0) return [];

  const { data: base, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", baseEventId)
    .single();
  if (error || !base) throw error || new Error("Evento base no encontrado");

  const rows = entries.map((entry) => {
    const clone: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    STRIP_ON_CLONE.forEach((k) => delete clone[k]);
    Object.assign(clone, RESET_ON_CLONE);

    clone.series_id = seriesId;
    clone.date = entry.date;
    clone.event_time = entry.time ? entry.time : null;

    const prelim = clone.preliminary_round as { enabled?: boolean } | null;
    clone.preliminary_round = prelim?.enabled ? { enabled: true, tables: [], started_at: null } : null;

    const game = clone.game_mode as { enabled?: boolean; dynamics?: unknown[] } | null;
    clone.game_mode = game?.enabled ? { enabled: true, dynamics: game.dynamics || [], played: {} } : null;

    return clone;
  });

  const { data: inserted, error: insertError } = await supabase
    .from("events")
    .insert(rows as never)
    .select("id");
  if (insertError) throw insertError;

  return (inserted || []).map((r) => r.id);
};

/** Resolve the shared series link to the event that is currently open */
export const resolveSeriesCurrentEvent = async (
  slug: string,
): Promise<{ eventId: string; seriesName: string; organizerSlug: string | null } | null> => {
  const { data, error } = await supabase.rpc("get_series_current_event", { _slug: slug });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.event_id) return null;
  return {
    eventId: row.event_id as string,
    seriesName: (row.series_name as string) || "",
    organizerSlug: (row.organizer_slug as string) || null,
  };
};
