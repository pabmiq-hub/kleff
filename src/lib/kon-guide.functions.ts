import { createServerFn } from "@tanstack/react-start";
import { catalogVisible, isOpenForSignup, isUpcomingEvent, madridToday, normalizeGameIds } from "@/konektum/lib/eventGames";

export interface HubEvent {
  /** Slug (or id when the event has no slug) used in links. */
  ref: string;
  name: string;
  date: string;
  time: string | null;
  location: string | null;
  joinPath: string;
  hasGames: boolean;
}

export interface HubGame {
  id: string;
  title: string;
  image: string | null;
  minPlayers: number | null;
  maxPlayers: number | null;
  minutes: number | null;
  weight: number | null;
  type: string | null;
  url: string | null;
}

export interface SlowFriendingHub {
  /** Upcoming events still accepting sign-ups. */
  upcoming: HubEvent[];
  /** Upcoming events that publish a games catalogue. */
  withGames: HubEvent[];
  /** Catalogue of the requested event; null when none or not published. */
  catalog: { event: HubEvent; note: string | null; games: HubGame[] } | null;
  /** True when a specific event was requested but has no public catalogue. */
  requestedMissing: boolean;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLUMNS =
  "id, name, slug, secondary_slug, series_id, date, event_time, event_location, status, registration_open, is_test_event, module, games_catalog_enabled, games_catalog, games_catalog_note";

function toHubEvent(row: any): HubEvent {
  const ref = row.slug || row.id;
  return {
    ref,
    name: row.name,
    date: String(row.date).slice(0, 10),
    time: row.event_time ?? null,
    location: row.event_location ?? null,
    joinPath: row.slug ? `/${row.slug}` : `/event/${row.id}/join`,
    hasGames: catalogVisible(row),
  };
}

/**
 * Public data for the guide and the games catalogue: upcoming events and, for
 * one event, the games its organizer selected. Only event listing details and
 * game cards leave the server; nothing about participants.
 */
export const getSlowFriendingHub = createServerFn({ method: "GET" })
  .inputValidator((data: { event?: string } | undefined) => ({
    event: String(data?.event ?? "").trim().slice(0, 80),
  }))
  .handler(async ({ data }): Promise<SlowFriendingHub> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const client = supabaseAdmin as unknown as { from: (t: string) => any };
    const today = madridToday();

    const listing = await client.from("kon_events").select(COLUMNS)
      .in("status", ["pending", "active"]).gte("date", today)
      .order("date", { ascending: true }).limit(40);
    const rows: any[] = (listing.data ?? []).filter((r: any) => isUpcomingEvent(r, today));
    const upcoming = rows.filter((r) => isOpenForSignup(r, today)).map(toHubEvent);
    const withGames = rows.filter((r) => catalogVisible(r)).map(toHubEvent);

    let row: any = null;
    if (data.event) {
      if (UUID.test(data.event)) {
        row = (await client.from("kon_events").select(COLUMNS).eq("id", data.event).maybeSingle()).data;
      } else {
        row = (await client.from("kon_events").select(COLUMNS).eq("slug", data.event).maybeSingle()).data;
        if (!row) row = (await client.from("kon_events").select(COLUMNS).eq("secondary_slug", data.event).maybeSingle()).data;
        if (!row) {
          // A series slug points at its next edition.
          const series = await client.from("kon_event_series").select("id").eq("slug", data.event).maybeSingle();
          if (series.data?.id) row = rows.find((r) => r.series_id === series.data.id) ?? null;
        }
      }
    } else if (withGames.length === 1) {
      row = rows.find((r) => catalogVisible(r)) ?? null;
    }

    let catalog: SlowFriendingHub["catalog"] = null;
    if (row && catalogVisible(row)) {
      const ids = normalizeGameIds(row.games_catalog);
      const res = await client.from("bgg_games")
        .select("id, title, image_url, thumbnail_url, min_players, max_players, min_playtime, max_playtime, duration_minutes, bgg_weight, bgg_type, bgg_url")
        .in("id", ids);
      const byId = new Map<string, any>((res.data ?? []).map((g: any) => [String(g.id).toLowerCase(), g]));
      const games: HubGame[] = ids.flatMap((id) => {
        const g = byId.get(id);
        if (!g) return [];
        return [{
          id: g.id,
          title: g.title,
          image: g.image_url ?? g.thumbnail_url ?? null,
          minPlayers: g.min_players ?? null,
          maxPlayers: g.max_players ?? null,
          minutes: g.duration_minutes ?? g.max_playtime ?? g.min_playtime ?? null,
          weight: typeof g.bgg_weight === "number" ? g.bgg_weight : null,
          type: g.bgg_type ?? null,
          url: g.bgg_url ?? null,
        }];
      });
      if (games.length > 0) {
        const note = String(row.games_catalog_note ?? "").trim();
        catalog = { event: toHubEvent(row), note: note || null, games };
      }
    }

    return { upcoming, withGames, catalog, requestedMissing: !!data.event && !catalog };
  });
