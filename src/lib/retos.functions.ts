import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { MONTAJE_PASSWORD_MIN, gameKey, montajeAccess, defaultMissions, isAvatarDataUrl, makeAccessCode, nicknameKey, missionText, normalizeRetoSlug, pickMissions, pickTicket, retoSlugSchema } from "./retos";

async function admin(context: { supabase: any; userId: string }) {
  const { data: role, error } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "super_admin").maybeSingle();
  if (error || !role) throw new Error("Esta zona es solo para administradores.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}
async function pub() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}
function check<T = any>(r: { data: T; error: any }): T {
  if (r.error) throw new Error(r.error.code === "23505" ? "Ese nombre ya está en uso." : r.error.message);
  return r.data;
}
const uuid = z.string().uuid();
const tokenS = z.string().min(10).max(80);

async function award(db: any, eventId: string, participantId: string, count: number, source: string, completionId: string | null) {
  if (count <= 0) return [] as number[];
  return check(await db.rpc("reto_award_tickets", { _event: eventId, _participant: participantId, _count: count, _source: source, _completion: completionId })) as number[];
}

// ================= Admin =================
const eventInput = z.object({
  title: z.string().trim().min(1).max(120),
  slug: retoSlugSchema,
  event_date: z.string().max(40).nullish(),
  location: z.string().trim().max(200).nullish(),
  cover_url: z.string().url().max(1000).nullish().or(z.literal("")),
  status: z.enum(["draft", "open", "closed"]).default("open"),
  social_accounts: z.array(z.string().trim().min(1).max(60)).max(10).default(["kleff.bcn"]),
  connection_per_person: z.number().int().min(0).max(10).default(3),
  signup_ticket: z.boolean().default(false),
});
const cleanEvent = (d: z.infer<typeof eventInput>) => ({
  ...d, cover_url: d.cover_url || null, location: d.location || null, event_date: d.event_date || null,
  social_accounts: d.social_accounts.map((a) => a.replace(/^@/, "")),
});

export const retosAdminList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin(context);
    const rows = check(await db.from("reto_events").select("id,title,slug,event_date,location,cover_url,status,created_at,reto_participants(count)").order("created_at", { ascending: false })) as any[];
    return rows.map((r) => ({ id: r.id as string, title: r.title as string, slug: r.slug as string, event_date: r.event_date as string | null, location: r.location as string | null, cover_url: r.cover_url as string | null, status: r.status as string, participants: (r.reto_participants?.[0]?.count ?? 0) as number }));
  });

export const retosAdminCreate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { title: string; slug?: string }) => z.object({ title: z.string().trim().min(1).max(120), slug: retoSlugSchema }).parse({ title: d.title, slug: normalizeRetoSlug(d.slug || d.title) }))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const ev = check(await db.from("reto_events").insert({ title: data.title, slug: data.slug }).select("id").single()) as { id: string };
    check(await db.from("reto_missions").insert(defaultMissions().map((m, i) => ({ ...m, event_id: ev.id, sort_order: i }))));
    return ev;
  });

export const retosAdminDuplicate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const src = check(await db.from("reto_events").select("*").eq("id", data.id).single()) as any;
    let slug = normalizeRetoSlug(`${src.slug}-copia`).slice(0, 40);
    const taken = check(await db.from("reto_events").select("slug").like("slug", `${slug}%`)) as any[];
    if (taken.length) slug = `${slug}-${taken.length + 1}`;
    const ev = check(await db.from("reto_events").insert({ title: `${src.title} (copia)`, slug, event_date: src.event_date, location: src.location, cover_url: src.cover_url, status: "draft", social_accounts: src.social_accounts, connection_per_person: src.connection_per_person, signup_ticket: src.signup_ticket ?? false }).select("id").single()) as any;
    const ms = check(await db.from("reto_missions").select("category,kind,title,title_en,tickets,active,sort_order").eq("event_id", data.id)) as any[];
    if (ms.length) check(await db.from("reto_missions").insert(ms.map((m) => ({ ...m, event_id: ev.id }))));
    const gs = check(await db.from("reto_games").select(GAME_COLS.replace("id,", "") + ",title_key").eq("event_id", data.id)) as any[];
    if (gs.length) check(await db.from("reto_games").insert(gs.map((g) => ({ ...g, event_id: ev.id }))));
    return { id: ev.id as string };
  });

export const retosAdminDelete = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("reto_events").delete().eq("id", data.id));
    return { ok: true };
  });

export const retosAdminGet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const [ev, ms, ps, cs, ts, ds, gs] = await Promise.all([
      db.from("reto_events").select("*").eq("id", data.id).single(),
      db.from("reto_missions").select("id,category,kind,title,title_en,tickets,active,sort_order").eq("event_id", data.id).order("sort_order"),
      db.from("reto_participants").select("id,nickname,avatar_url,extra_tickets,created_at,access_code").eq("event_id", data.id).order("created_at"),
      db.from("reto_completions").select("id,mission_id,participant_id,partner_ids,evidence,status,created_at").eq("event_id", data.id).order("created_at", { ascending: false }),
      db.from("reto_tickets").select("id,participant_id,number,source").eq("event_id", data.id).order("number"),
      db.from("reto_draws").select("id,ticket_id,prize,created_at").eq("event_id", data.id).order("created_at"),
      db.from("reto_games").select(GAME_COLS).eq("event_id", data.id).order("title").limit(500),
    ]);
    const event = check(ev) as any;
    return {
      event: { id: event.id, title: event.title, slug: event.slug, event_date: event.event_date, location: event.location, cover_url: event.cover_url, status: event.status, social_accounts: event.social_accounts as string[], connection_per_person: event.connection_per_person as number, signup_ticket: !!event.signup_ticket },
      montaje: { enabled: !!event.montaje_enabled, password: (event.montaje_password ?? null) as string | null, token: (event.montaje_token ?? null) as string | null },
      missions: check(ms) as { id: string; category: string; kind: string; title: string; title_en: string | null; tickets: number; active: boolean; sort_order: number }[],
      participants: check(ps) as { id: string; nickname: string; avatar_url: string | null; extra_tickets: number; created_at: string; access_code: string }[],
      completions: check(cs) as { id: string; mission_id: string; participant_id: string; partner_ids: string[]; evidence: string | null; status: string; created_at: string }[],
      tickets: check(ts) as { id: string; participant_id: string; number: number; source: string }[],
      draws: check(ds) as { id: string; ticket_id: string; prize: string | null; created_at: string }[],
      games: check(gs) as RetoGame[],
    };
  });

export const retosAdminUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => eventInput.extend({ id: uuid }).parse({ ...(d as any), slug: normalizeRetoSlug((d as any)?.slug ?? "") }))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const { id, ...rest } = data;
    check(await db.from("reto_events").update(cleanEvent(rest)).eq("id", id));
    return { ok: true };
  });

export const retosAdminSaveMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ eventId: uuid, id: uuid.nullish(), category: z.enum(["social", "conexion"]), title: z.string().trim().min(3).max(400), title_en: z.string().trim().max(400).nullish(), tickets: z.number().int().min(0).max(100), active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const row = { title: data.title, ...(data.title_en !== undefined ? { title_en: data.title_en || null } : {}), tickets: data.tickets, active: data.active };
    if (data.id) check(await db.from("reto_missions").update(row).eq("id", data.id).eq("event_id", data.eventId));
    else check(await db.from("reto_missions").insert({ ...row, event_id: data.eventId, category: data.category, kind: data.category === "conexion" ? "connection" : "custom", sort_order: 1000 + (Date.now() % 1e6) }));
    return { ok: true };
  });

export const retosAdminDeleteMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("reto_missions").delete().eq("id", data.id));
    return { ok: true };
  });

export const retosAdminExtraTickets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { participantId: string; count: number }) => z.object({ participantId: uuid, count: z.number().int().min(1).max(50) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const p = check(await db.from("reto_participants").select("id,event_id,extra_tickets").eq("id", data.participantId).single()) as any;
    const numbers = await award(db, p.event_id, p.id, data.count, "extra", null);
    check(await db.from("reto_participants").update({ extra_tickets: p.extra_tickets + data.count }).eq("id", p.id));
    return { numbers };
  });

export const retosAdminRejectCompletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("reto_tickets").delete().eq("completion_id", data.id));
    check(await db.from("reto_completions").update({ status: "rejected", decided_at: new Date().toISOString() }).eq("id", data.id));
    return { ok: true };
  });

export const retosAdminDeleteParticipant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("reto_participants").delete().eq("id", data.id));
    return { ok: true };
  });

export const retosAdminDraw = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; prize?: string }) => z.object({ eventId: uuid, prize: z.string().trim().max(120).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const tickets = check(await db.from("reto_tickets").select("id,number,participant_id").eq("event_id", data.eventId)) as any[];
    const draws = check(await db.from("reto_draws").select("ticket_id").eq("event_id", data.eventId)) as any[];
    const t = pickTicket(tickets, new Set(draws.map((d) => d.ticket_id)));
    if (!t) throw new Error("No quedan números para sortear.");
    check(await db.from("reto_draws").insert({ event_id: data.eventId, ticket_id: t.id, prize: data.prize || null }));
    return { number: t.number as number, participantId: t.participant_id as string };
  });

export const retosAdminDeleteDraw = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("reto_draws").delete().eq("id", data.id));
    return { ok: true };
  });

// ----- Juegos del reto -----
const GAME_COLS = "id,title,image_url,year_published,min_players,max_players,duration_minutes";
export type RetoGame = { id: string; title: string; image_url: string | null; year_published: number | null; min_players: number | null; max_players: number | null; duration_minutes: number | null };
const optInt = z.number().int().min(0).max(100000).nullish();

const LOC_COLS = "shelf,shape,slot_number,drawer_number,drawer_letter,shelf_color,in_drawer";
type Loc = { shelf: string | null; shape: string | null; slot_number: number | null; drawer_number: number | null; drawer_letter: string | null; shelf_color: string | null; in_drawer: boolean | null };
const toLoc = (g: any): Loc => ({ shelf: g.shelf ?? null, shape: g.shape ?? null, slot_number: g.slot_number ?? null, drawer_number: g.drawer_number ?? null, drawer_letter: g.drawer_letter ?? null, shelf_color: g.shelf_color ?? null, in_drawer: g.in_drawer ?? null });
type Hit = { title: string; image_url: string; year: number | null; min_players: number | null; max_players: number | null; duration_minutes: number | null; source: "club" | "ludoya" };
export type MontajeHit = Hit & { location: Loc | null };
/** Ludoteca del club primero, después Ludoya. Devuelve la ubicación: quien la llama decide si puede salir del servidor. */
async function searchGames(db: any, q: string): Promise<MontajeHit[]> {
  if (q.length < 2) return [];
  const [own, ludoya] = await Promise.all([
    db.from("bgg_games").select(`title,image_url,year_published,min_players,max_players,duration_minutes,${LOC_COLS}`).eq("is_active", true).ilike("title", `%${q.replace(/[%_\\]/g, "\\$&")}%`).not("image_url", "is", null).order("title").limit(8),
    import("./ludoya.server").then((m) => m.searchLudoyaBoardgames(q, 12, 0)).catch((e) => { console.error("[retos] búsqueda en Ludoya", e); return []; }),
  ]);
  const hits: MontajeHit[] = ((own.data ?? []) as any[]).map((g) => ({ title: g.title, image_url: g.image_url, year: g.year_published ?? null, min_players: g.min_players ?? null, max_players: g.max_players ?? null, duration_minutes: g.duration_minutes ?? null, source: "club", location: toLoc(g) }));
  const seen = new Set(hits.map((h) => `${h.title.toLowerCase()}|${h.year ?? ""}`));
  for (const g of ludoya) {
    const k = `${g.name.toLowerCase()}|${g.yearPublished ?? ""}`;
    if (!g.imageUrl || !/^https:\/\//.test(g.imageUrl) || seen.has(k)) continue;
    seen.add(k);
    hits.push({ title: g.name, image_url: g.imageUrl, year: g.yearPublished ?? null, min_players: g.minPlayerCount ?? null, max_players: g.maxPlayerCount ?? null, duration_minutes: null, source: "ludoya", location: null });
  }
  return hits.slice(0, 16);
}

/** Buscador de juegos para el reto, sin ubicaciones. */
export const retosAdminSearchGames = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { q: string }) => z.object({ q: z.string().trim().max(80) }).parse(d))
  .handler(async ({ data, context }) => (await searchGames(await admin(context), data.q)).map(({ location: _l, ...h }): Hit => h));

/** Ludoteca completa con su ubicación, para elegir juegos viéndolos y para la lista de montaje. Solo administración. */
const LIBRARY_COLS = "id,title,image_url,year_published,min_players,max_players,duration_minutes,max_playtime,bgg_weight,bgg_type,shelf,shape,slot_number,drawer_number,drawer_letter,shelf_color,in_drawer";
export type RetoLibraryGame = { id: string; title: string; image_url: string | null; year_published: number | null; min_players: number | null; max_players: number | null; duration_minutes: number | null; max_playtime: number | null; bgg_weight: number | null; bgg_type: string | null; shelf: string | null; shape: string | null; slot_number: number | null; drawer_number: number | null; drawer_letter: string | null; shelf_color: string | null; in_drawer: boolean | null };
async function loadLibrary<T>(db: any, cols: string) {
  const all: T[] = [];
  for (let from = 0; from < 10000; from += 1000) {
    const page = check(await db.from("bgg_games").select(cols).eq("is_active", true).order("title").order("id").range(from, from + 999)) as T[];
    all.push(...page);
    if (page.length < 1000) break;
  }
  return all;
}
export const retosAdminLibrary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadLibrary<RetoLibraryGame>(await admin(context), LIBRARY_COLS));

// ----- Enlace privado de montaje: juegos con su ubicación, con contraseña -----
const randomHex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
const randomPassword = () => { const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => abc[b % abc.length]).join(""); };

/** Activa o apaga el enlace de montaje. Cambiar la contraseña o renovar el enlace deja sin acceso a quien ya lo tenía. */
export const retosAdminSetMontaje = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ eventId: uuid, enabled: z.boolean(), password: z.string().trim().max(40).optional(), rotate: z.boolean().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const cur = check(await db.from("reto_events").select("montaje_password,montaje_token").eq("id", data.eventId).single()) as any;
    if (data.password && data.password.length < MONTAJE_PASSWORD_MIN) throw new Error(`La contraseña necesita al menos ${MONTAJE_PASSWORD_MIN} caracteres.`);
    const password = data.password || cur.montaje_password || randomPassword();
    const fresh = data.rotate || !cur.montaje_token || password !== cur.montaje_password;
    check(await db.from("reto_events").update({ montaje_enabled: data.enabled, montaje_password: password, montaje_token: fresh ? randomHex(16) : cur.montaje_token, montaje_fails: 0, montaje_fail_at: null }).eq("id", data.eventId));
    return { ok: true };
  });

export type MontajeGame = RetoGame & { montaje_done: boolean; location: Loc | null };
export type MontajeResult = { status: "off" | "locked" | "wrong" | "blocked" } | { status: "ok"; key: string; title: string; games: MontajeGame[] };
type MontajeEvent = { id: string; title: string; montaje_token: string };

/** Puerta única del montaje: nada de lo que hay detrás se lee ni se cambia sin la contraseña o la clave del enlace. */
async function montajeGate(db: any, slug: string, attempt: { key?: string | null; password?: string | null }): Promise<{ status: "off" | "locked" | "wrong" | "blocked" } | { status: "ok"; ev: MontajeEvent }> {
  const ev = check(await db.from("reto_events").select("id,title,montaje_enabled,montaje_password,montaje_token,montaje_fails,montaje_fail_at").eq("slug", slug.toLowerCase()).maybeSingle()) as any;
  if (!ev) return { status: "off" };
  const access = montajeAccess({ enabled: !!ev.montaje_enabled, password: ev.montaje_password, token: ev.montaje_token, fails: ev.montaje_fails ?? 0, failAt: ev.montaje_fail_at }, attempt);
  if (access === "wrong") {
    check(await db.rpc("reto_montaje_fail", { _event: ev.id }));
    return { status: "wrong" };
  }
  if (access !== "ok") return { status: access };
  if (attempt.password && ev.montaje_fails) await db.from("reto_events").update({ montaje_fails: 0, montaje_fail_at: null }).eq("id", ev.id);
  return { status: "ok", ev: { id: ev.id, title: ev.title, montaje_token: ev.montaje_token } };
}
async function montajeList(db: any, ev: MontajeEvent): Promise<MontajeResult> {
  const [games, library] = await Promise.all([
    db.from("reto_games").select(GAME_COLS + ",montaje_done").eq("event_id", ev.id).order("title").limit(500).then((r: any) => check(r) as Array<RetoGame & { montaje_done: boolean }>),
    loadLibrary<{ title: string } & Loc>(db, "title," + LOC_COLS),
  ]);
  const byKey = new Map(library.map((g) => [gameKey(g.title), g]));
  return {
    status: "ok", key: ev.montaje_token, title: ev.title,
    games: games.map((g: RetoGame & { montaje_done: boolean }) => { const lib = byKey.get(gameKey(g.title)); return { ...g, montaje_done: !!g.montaje_done, location: lib ? toLoc(lib) : null }; }),
  };
}
const montajeKeyS = z.object({ slug: z.string().max(60), key: z.string().min(1).max(80) });

/** Lista de montaje para el equipo. Las ubicaciones solo salen del servidor tras validar la contraseña o la clave del enlace. */
export const retosMontaje = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().max(60), key: z.string().max(80).nullish(), password: z.string().max(80).nullish() }).parse(d))
  .handler(async ({ data }): Promise<MontajeResult> => {
    const db = await pub();
    const gate = await montajeGate(db, data.slug, { key: data.key, password: data.password });
    return gate.status === "ok" ? montajeList(db, gate.ev) : gate;
  });

/** Buscador para añadir un juego desde el montaje; con la ubicación si está en la ludoteca. */
export const retosMontajeSearch = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => montajeKeyS.extend({ q: z.string().trim().max(80) }).parse(d))
  .handler(async ({ data }): Promise<MontajeHit[] | null> => {
    const db = await pub();
    const gate = await montajeGate(db, data.slug, { key: data.key });
    return gate.status === "ok" ? searchGames(db, data.q) : null;
  });

const MAX_GAMES = 500;
/** Guarda de una vez lo cambiado en el montaje: juegos quitados, añadidos y casillas. Solo envía cambios, así dos personas no se pisan. */
export const retosMontajeSave = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => montajeKeyS.extend({
    remove: z.array(uuid).max(MAX_GAMES),
    marks: z.array(z.object({ id: uuid, done: z.boolean() })).max(MAX_GAMES),
    add: z.array(z.object({ title: z.string().trim().min(1).max(200), image_url: z.string().url().startsWith("https://").max(1000).nullish(), year: optInt, min_players: optInt, max_players: optInt, duration_minutes: optInt, done: z.boolean() })).max(100),
  }).parse(d))
  .handler(async ({ data }): Promise<MontajeResult> => {
    const db = await pub();
    const gate = await montajeGate(db, data.slug, { key: data.key });
    if (gate.status !== "ok") return gate;
    const ev = gate.ev;
    if (data.remove.length) check(await db.from("reto_games").delete().eq("event_id", ev.id).in("id", data.remove));
    for (const done of [true, false]) {
      const ids = data.marks.filter((m) => m.done === done && !data.remove.includes(m.id)).map((m) => m.id);
      if (ids.length) check(await db.from("reto_games").update({ montaje_done: done }).eq("event_id", ev.id).in("id", ids));
    }
    const rows = new Map<string, Record<string, unknown>>();
    for (const g of data.add) {
      const key = gameKey(g.title);
      if (key && !rows.has(key)) rows.set(key, { event_id: ev.id, title: g.title, title_key: key, image_url: g.image_url || null, year_published: g.year ?? null, min_players: g.min_players || null, max_players: g.max_players || null, duration_minutes: g.duration_minutes || null, montaje_done: g.done });
    }
    if (rows.size) {
      const cur = await db.from("reto_games").select("id", { count: "exact", head: true }).eq("event_id", ev.id);
      if ((cur.count ?? 0) + rows.size > MAX_GAMES) throw new Error(`Un reto admite como máximo ${MAX_GAMES} juegos.`);
      check(await db.from("reto_games").upsert([...rows.values()], { onConflict: "event_id,title_key", ignoreDuplicates: true }));
    }
    return montajeList(db, ev);
  });

export const retosAdminAddGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ eventId: uuid, title: z.string().trim().min(1).max(200), image_url: z.string().url().max(1000).nullish(), year: optInt, min_players: optInt, max_players: optInt, duration_minutes: optInt }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const key = gameKey(data.title);
    if (!key) throw new Error("Escribe el nombre del juego.");
    const r = await db.from("reto_games").insert({ event_id: data.eventId, title: data.title, title_key: key, image_url: data.image_url || null, year_published: data.year ?? null, min_players: data.min_players || null, max_players: data.max_players || null, duration_minutes: data.duration_minutes || null });
    if (r.error?.code === "23505") throw new Error("Ese juego ya está en la lista.");
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const retosAdminDeleteGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("reto_games").delete().eq("id", data.id));
    return { ok: true };
  });

// ================= Público =================
export const retosResolveSlug = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string().max(60) }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const r = check(await db.from("reto_events").select("slug,status").eq("slug", data.slug.toLowerCase()).maybeSingle()) as any;
    return r && r.status !== "draft" ? { slug: r.slug as string } : null;
  });

export const retosPublicEvent = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string().max(60) }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const e = check(await db.from("reto_events").select("id,title,slug,event_date,location,cover_url,status").eq("slug", data.slug).maybeSingle()) as any;
    if (!e || e.status === "draft") return null;
    return { title: e.title as string, slug: e.slug as string, event_date: e.event_date as string | null, location: e.location as string | null, cover_url: e.cover_url as string | null, open: e.status === "open" };
  });

async function me(db: any, token: string) {
  const p = check(await db.from("reto_participants").select("id,event_id,nickname,avatar_url,access_code,language").eq("token", token).maybeSingle()) as any;
  if (!p) throw new Error("Tu acceso ha caducado. Vuelve a entrar con tu código.");
  return p as { id: string; event_id: string; nickname: string; avatar_url: string | null; access_code: string; language: "es" | "en" };
}

export const retosJoin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().max(60), nickname: z.string().trim().min(2).max(30), avatar: z.string().max(300_000), language: z.enum(["es", "en"]).default("es") }).parse(d))
  .handler(async ({ data }) => {
    if (!isAvatarDataUrl(data.avatar)) throw new Error("Elige una imagen de perfil.");
    const db = await pub();
    const ev = check(await db.from("reto_events").select("id,status,connection_per_person,signup_ticket").eq("slug", data.slug).maybeSingle()) as any;
    if (!ev || ev.status !== "open") throw new Error("Este reto no está abierto.");
    const key = nicknameKey(data.nickname);
    const dup = check(await db.from("reto_participants").select("id").eq("event_id", ev.id).eq("nickname_key", key).maybeSingle());
    if (dup) throw new Error("Ese pseudónimo ya está en uso. Prueba con otro.");
    let p: any = null;
    for (let i = 0; i < 5 && !p; i++) {
      const r = await db.from("reto_participants").insert({ event_id: ev.id, nickname: data.nickname, nickname_key: key, avatar_url: data.avatar, language: data.language, token: crypto.randomUUID() + crypto.randomUUID(), access_code: makeAccessCode() }).select("id,token,access_code").single();
      if (r.error?.code === "23505" && /nickname/.test(r.error.message)) throw new Error("Ese pseudónimo ya está en uso. Prueba con otro.");
      if (!r.error) p = r.data;
    }
    if (!p) throw new Error("No se ha podido crear tu perfil. Inténtalo de nuevo.");
    const pool = check(await db.from("reto_missions").select("id").eq("event_id", ev.id).eq("category", "conexion").eq("active", true)) as any[];
    const used = check(await db.from("reto_assignments").select("mission_id,reto_missions!inner(event_id)").eq("reto_missions.event_id", ev.id)) as any[];
    const usage = new Map<string, number>();
    for (const u of used) usage.set(u.mission_id, (usage.get(u.mission_id) ?? 0) + 1);
    const picks = pickMissions(pool, usage, ev.connection_per_person ?? 3);
    if (picks.length) check(await db.from("reto_assignments").insert(picks.map((m) => ({ participant_id: p.id, mission_id: m.id }))));
    if (ev.signup_ticket) await award(db, ev.id, p.id, 1, "signup", null);
    return { token: p.token as string, accessCode: p.access_code as string };
  });

export const retosRecover = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().max(60), code: z.string().trim().min(4).max(12) }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const ev = check(await db.from("reto_events").select("id").eq("slug", data.slug).maybeSingle()) as any;
    if (!ev) throw new Error("Reto no encontrado.");
    const p = check(await db.from("reto_participants").select("token").eq("event_id", ev.id).eq("access_code", data.code.toUpperCase().replace(/[^A-Z0-9]/g, "")).maybeSingle()) as any;
    if (!p) throw new Error("Código no válido.");
    return { token: p.token as string };
  });

export const retosDashboard = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => z.object({ token: tokenS }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const p = await me(db, data.token);
    const [ev, ps, ms, as, cs, ts, ds, msgs, gs] = await Promise.all([
      db.from("reto_events").select("title,slug,status,social_accounts,event_date,location").eq("id", p.event_id).single(),
      db.from("reto_participants").select("id,nickname,avatar_url").eq("event_id", p.event_id).order("nickname"),
      db.from("reto_missions").select("id,category,kind,title,title_en,tickets").eq("event_id", p.event_id).eq("active", true).order("sort_order"),
      db.from("reto_assignments").select("mission_id").eq("participant_id", p.id),
      db.from("reto_completions").select("id,mission_id,participant_id,partner_ids,status,evidence,created_at").eq("event_id", p.event_id).or(`participant_id.eq.${p.id},partner_ids.cs.{${p.id}}`),
      db.from("reto_tickets").select("id,number,source").eq("participant_id", p.id).order("number"),
      db.from("reto_draws").select("id,prize,created_at,reto_tickets(number,participant_id)").eq("event_id", p.event_id).order("created_at"),
      db.from("reto_messages").select("from_id,to_id,read_at").eq("event_id", p.event_id).or(`from_id.eq.${p.id},to_id.eq.${p.id}`),
      db.from("reto_games").select(GAME_COLS).eq("event_id", p.event_id).order("title").limit(500),
    ]);
    const event = check(ev) as any;
    const assigned = new Set((check(as) as any[]).map((a) => a.mission_id));
    const allMissions = check(ms) as any[];
    const missions = allMissions.filter((m) => m.category === "social" || assigned.has(m.id));
    const completions = check(cs) as any[];
    const mine = completions.filter((c) => c.participant_id === p.id);
    const ludoyaTagged = completions.filter((c) => c.participant_id !== p.id && c.status === "confirmed");
    const toConfirm = completions.filter((c) => c.participant_id !== p.id && c.status === "pending");
    const unread = new Map<string, number>();
    for (const m of check(msgs) as any[]) if (m.to_id === p.id && !m.read_at) unread.set(m.from_id, (unread.get(m.from_id) ?? 0) + 1);
    const titleOf = new Map(allMissions.map((m) => [m.id, missionText(m, p.language)]));
    return {
      me: { id: p.id, nickname: p.nickname, avatar_url: p.avatar_url, access_code: p.access_code, language: p.language },
      event: { title: event.title as string, slug: event.slug as string, open: event.status === "open", social_accounts: event.social_accounts as string[], event_date: event.event_date as string | null, location: event.location as string | null },
      participants: (check(ps) as any[]).map((x) => ({ id: x.id as string, nickname: x.nickname as string, avatar_url: x.avatar_url as string | null, unread: unread.get(x.id) ?? 0 })),
      missions: missions.map((m) => {
        const c = mine.find((x) => x.mission_id === m.id && x.status !== "rejected") ?? ludoyaTagged.find((x) => x.mission_id === m.id && m.kind === "ludoya");
        return { id: m.id as string, category: m.category as string, kind: m.kind as string, title: missionText(m, p.language) as string, tickets: m.tickets as number, status: (c?.status ?? "todo") as "todo" | "pending" | "confirmed", partnerIds: (c?.partner_ids ?? []) as string[] };
      }),
      toConfirm: toConfirm.map((c) => ({ id: c.id as string, from: c.participant_id as string, title: (titleOf.get(c.mission_id) ?? (p.language === "en" ? "Mission" : "Misión")) as string })),
      tickets: (check(ts) as any[]).map((t) => ({ number: t.number as number, source: t.source as string })),
      draws: (check(ds) as any[]).map((d) => ({ id: d.id as string, prize: d.prize as string | null, number: d.reto_tickets?.number as number, mine: d.reto_tickets?.participant_id === p.id })),
      games: check(gs) as RetoGame[],
    };
  });

export const retosComplete = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: tokenS, missionId: uuid, partnerIds: z.array(uuid).max(10).default([]), evidence: z.string().trim().max(200).optional() }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const p = await me(db, data.token);
    const ev = check(await db.from("reto_events").select("status").eq("id", p.event_id).single()) as any;
    if (ev.status !== "open") throw new Error("El reto está cerrado.");
    const m = check(await db.from("reto_missions").select("id,category,kind,tickets,active").eq("id", data.missionId).eq("event_id", p.event_id).maybeSingle()) as any;
    if (!m || !m.active) throw new Error("Misión no disponible.");
    if (m.category === "conexion") {
      const a = check(await db.from("reto_assignments").select("mission_id").eq("participant_id", p.id).eq("mission_id", m.id).maybeSingle());
      if (!a) throw new Error("Esta misión no es tuya.");
    }
    const partners = [...new Set(data.partnerIds)].filter((x) => x !== p.id);
    if (partners.length) {
      const ok = check(await db.from("reto_participants").select("id").eq("event_id", p.event_id).in("id", partners)) as any[];
      if (ok.length !== partners.length) throw new Error("Participante no válido.");
    }
    if ((m.category === "conexion" || m.kind === "ludoya") && !partners.length) throw new Error("Elige con quién la has hecho.");
    if (m.category === "conexion" && partners.length !== 1) throw new Error("Elige a una sola persona para confirmarla.");
    if (m.kind === "ludoya" && !data.evidence) throw new Error("Indica qué partida has registrado.");
    if ((m.kind === "follow" || m.kind === "post" || m.kind === "story") && !data.evidence) throw new Error("Indica tu usuario de Instagram.");
    const auto = m.category === "social";
    const r = await db.from("reto_completions").insert({ event_id: p.event_id, mission_id: m.id, participant_id: p.id, partner_ids: partners, evidence: data.evidence || null, status: auto ? "confirmed" : "pending", decided_at: auto ? new Date().toISOString() : null }).select("id").single();
    if (r.error?.code === "23505") throw new Error("Ya has enviado esta misión.");
    const c = check(r) as any;
    if (auto) {
      await award(db, p.event_id, p.id, m.tickets, m.kind, c.id);
      if (m.kind === "ludoya") for (const q of partners) await award(db, p.event_id, q, m.tickets, "ludoya", c.id);
    }
    return { status: auto ? "confirmed" : "pending" };
  });

export const retosConfirm = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: tokenS, completionId: uuid, accept: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const p = await me(db, data.token);
    const c = check(await db.from("reto_completions").select("id,event_id,mission_id,participant_id,partner_ids,status").eq("id", data.completionId).maybeSingle()) as any;
    if (!c || c.event_id !== p.event_id || !c.partner_ids.includes(p.id)) throw new Error("No puedes confirmar esta misión.");
    if (c.status !== "pending") return { ok: true };
    const upd = check(await db.from("reto_completions").update({ status: data.accept ? "confirmed" : "rejected", confirmed_by: p.id, decided_at: new Date().toISOString() }).eq("id", c.id).eq("status", "pending").select("id")) as any[];
    if (data.accept && upd.length) {
      const m = check(await db.from("reto_missions").select("tickets").eq("id", c.mission_id).single()) as any;
      await award(db, c.event_id, c.participant_id, m.tickets, "mission", c.id);
    }
    return { ok: true };
  });

export const retosMessages = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: tokenS, withId: uuid }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const p = await me(db, data.token);
    const rows = check(await db.from("reto_messages").select("id,from_id,body,created_at").eq("event_id", p.event_id)
      .or(`and(from_id.eq.${p.id},to_id.eq.${data.withId}),and(from_id.eq.${data.withId},to_id.eq.${p.id})`).order("created_at").limit(300)) as any[];
    await db.from("reto_messages").update({ read_at: new Date().toISOString() }).eq("to_id", p.id).eq("from_id", data.withId).is("read_at", null);
    return rows.map((r) => ({ id: r.id as string, mine: r.from_id === p.id, body: r.body as string, created_at: r.created_at as string }));
  });

export const retosSendMessage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: tokenS, toId: uuid, body: z.string().trim().min(1).max(1000) }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const p = await me(db, data.token);
    if (data.toId === p.id) throw new Error("No puedes escribirte a ti.");
    const to = check(await db.from("reto_participants").select("id").eq("id", data.toId).eq("event_id", p.event_id).maybeSingle());
    if (!to) throw new Error("Participante no encontrado.");
    check(await db.from("reto_messages").insert({ event_id: p.event_id, from_id: p.id, to_id: data.toId, body: data.body }));
    return { ok: true };
  });

export const retosSetLanguage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: tokenS, language: z.enum(["es", "en"]) }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const p = await me(db, data.token);
    check(await db.from("reto_participants").update({ language: data.language }).eq("id", p.id));
    return { ok: true };
  });
