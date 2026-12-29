import { alphabeticalGames, linkedLibraryGame } from "./kon-games";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { MONTAJE_PASSWORD_MIN, gameKey, montajeAccess } from "./retos";

async function admin(context: { supabase: any; userId: string }) {
  const { canManageKonektum } = await import("./kon-fn/_shared/konAccess");
  if (!await canManageKonektum(context.userId)) throw new Error("Esta zona es solo para el equipo autorizado de Konektum.");
  return pub();
}
async function pub() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}
function check<T = any>(r: { data: T; error: any }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}
const uuid = z.string().uuid();
const GAME_COLS = "id,library_id,title,image_url,year_published,min_players,max_players,duration_minutes";
export type RetoGame = { id: string; library_id: string | null; title: string; image_url: string | null; year_published: number | null; min_players: number | null; max_players: number | null; duration_minutes: number | null };
const optInt = z.number().int().min(0).max(100000).nullish();

const LOC_COLS = "shelf,shape,slot_number,drawer_number,drawer_letter,shelf_color,in_drawer";
type Loc = { shelf: string | null; shape: string | null; slot_number: number | null; drawer_number: number | null; drawer_letter: string | null; shelf_color: string | null; in_drawer: boolean | null };
const toLoc = (g: any): Loc => ({ shelf: g.shelf ?? null, shape: g.shape ?? null, slot_number: g.slot_number ?? null, drawer_number: g.drawer_number ?? null, drawer_letter: g.drawer_letter ?? null, shelf_color: g.shelf_color ?? null, in_drawer: g.in_drawer ?? null });
type Hit = { library_id?: string | null; title: string; image_url: string; year: number | null; min_players: number | null; max_players: number | null; duration_minutes: number | null; source: "club" | "ludoya" };
export type MontajeHit = Hit & { location: Loc | null };
/** Ludoteca del club primero, después Ludoya. Devuelve la ubicación: quien la llama decide si puede salir del servidor. */
async function searchGames(db: any, q: string): Promise<MontajeHit[]> {
  if (q.length < 2) return [];
  const [own, ludoya] = await Promise.all([
    db.from("bgg_games").select(`id,title,image_url,year_published,min_players,max_players,duration_minutes,${LOC_COLS}`).eq("is_active", true).ilike("title", `%${q.replace(/[%_\\]/g, "\\$&")}%`).order("title").limit(8),
    import("./ludoya.server").then((m) => m.searchLudoyaBoardgames(q, 12, 0)).catch((e) => { console.error("[retos] búsqueda en Ludoya", e); return []; }),
  ]);
  const hits: MontajeHit[] = ((own.data ?? []) as any[]).map((g) => ({ library_id: g.id, title: g.title, image_url: g.image_url || "", year: g.year_published ?? null, min_players: g.min_players ?? null, max_players: g.max_players ?? null, duration_minutes: g.duration_minutes ?? null, source: "club", location: toLoc(g) }));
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
export const konGamesAdminSearchGames = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { q: string }) => z.object({ q: z.string().trim().max(80) }).parse(d))
  .handler(async ({ data, context }) => (await searchGames(await admin(context), data.q)).map(({ location: _l, ...h }): Hit => h));

/** Ludoteca completa con su ubicación, para elegir juegos viéndolos y para la lista de montaje. Solo administración. */
const LIBRARY_COLS = "id,title,image_url,year_published,min_players,max_players,duration_minutes,max_playtime,bgg_weight,bgg_type,shelf,shape,slot_number,drawer_number,drawer_letter,shelf_color,in_drawer";
export type RetoLibraryGame = { id: string; title: string; image_url: string | null; year_published: number | null; min_players: number | null; max_players: number | null; duration_minutes: number | null; max_playtime: number | null; bgg_weight: number | null; bgg_type: string | null; shelf: string | null; shape: string | null; slot_number: number | null; drawer_number: number | null; drawer_letter: string | null; shelf_color: string | null; in_drawer: boolean | null };
async function loadLibrary<T>(db: any, cols: string) {
  const all: T[] = [];
  let from = 0;
  while (true) {
    const page = check(await db.from("bgg_games").select(cols).eq("is_active", true).order("title").order("id").range(from, from + 999)) as T[];
    if (!page.length) break;
    all.push(...page); from += page.length;
  }
  return all;
}
export const konGamesAdminLibrary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadLibrary<RetoLibraryGame>(await admin(context), LIBRARY_COLS));

// ----- Enlace privado de montaje: juegos con su ubicación, con contraseña -----
const randomHex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
const randomPassword = () => { const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => abc[b % abc.length]).join(""); };

/** Activa o apaga el enlace de montaje. Cambiar la contraseña o renovar el enlace deja sin acceso a quien ya lo tenía. */
export const konGamesAdminSetMontaje = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ eventId: uuid, enabled: z.boolean(), password: z.string().trim().max(40).optional(), rotate: z.boolean().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const cur = check(await db.from("kon_events").select("montaje_password,montaje_token").eq("id", data.eventId).single()) as any;
    if (data.password && data.password.length < MONTAJE_PASSWORD_MIN) throw new Error(`La contraseña necesita al menos ${MONTAJE_PASSWORD_MIN} caracteres.`);
    const password = data.password || cur.montaje_password || randomPassword();
    const fresh = data.rotate || !cur.montaje_token || password !== cur.montaje_password;
    check(await db.from("kon_events").update({ montaje_enabled: data.enabled, montaje_password: password, montaje_token: fresh ? randomHex(16) : cur.montaje_token, montaje_fails: 0, montaje_fail_at: null }).eq("id", data.eventId));
    return { ok: true };
  });

export type MontajeGame = RetoGame & { montaje_done: boolean; location: Loc | null };
export type MontajeResult = { status: "off" | "locked" | "wrong" | "blocked" } | { status: "ok"; key: string; title: string; games: MontajeGame[] };
type MontajeEvent = { id: string; title: string; montaje_token: string };

/** Puerta única del montaje: nada de lo que hay detrás se lee ni se cambia sin la contraseña o la clave del enlace. */
async function montajeGate(db: any, slug: string, attempt: { key?: string | null; password?: string | null }): Promise<{ status: "off" | "locked" | "wrong" | "blocked" } | { status: "ok"; ev: MontajeEvent }> {
  const ev = check(await db.from("kon_events").select("id,title:name,montaje_enabled,montaje_password,montaje_token,montaje_fails,montaje_fail_at").eq("slug", slug.toLowerCase()).maybeSingle()) as any;
  if (!ev) return { status: "off" };
  const access = montajeAccess({ enabled: !!ev.montaje_enabled, password: ev.montaje_password, token: ev.montaje_token, fails: ev.montaje_fails ?? 0, failAt: ev.montaje_fail_at }, attempt);
  if (access === "wrong") {
    check(await db.rpc("kon_montaje_fail", { _event: ev.id }));
    return { status: "wrong" };
  }
  if (access !== "ok") return { status: access };
  if (attempt.password && ev.montaje_fails) await db.from("kon_events").update({ montaje_fails: 0, montaje_fail_at: null }).eq("id", ev.id);
  return { status: "ok", ev: { id: ev.id, title: ev.title, montaje_token: ev.montaje_token } };
}
async function montajeList(db: any, ev: MontajeEvent): Promise<MontajeResult> {
  const [games, library] = await Promise.all([
    eventGames(db, ev.id),
    loadLibrary<{ id: string; title: string; year_published: number | null } & Loc>(db, "id,title,year_published," + LOC_COLS),
  ]);
  
  return {
    status: "ok", key: ev.montaje_token, title: ev.title,
    games: games.map((g: RetoGame & { montaje_done: boolean }) => { const lib = linkedLibraryGame(g,library); return { ...g, montaje_done: !!g.montaje_done, location: lib ? toLoc(lib) : null }; }),
  };
}
const montajeKeyS = z.object({ slug: z.string().max(60), key: z.string().min(1).max(80) });

/** Lista de montaje para el equipo. Las ubicaciones solo salen del servidor tras validar la contraseña o la clave del enlace. */
export const konGamesMontaje = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().max(60), key: z.string().max(80).nullish(), password: z.string().max(80).nullish() }).parse(d))
  .handler(async ({ data }): Promise<MontajeResult> => {
    const db = await pub();
    const gate = await montajeGate(db, data.slug, { key: data.key, password: data.password });
    return gate.status === "ok" ? montajeList(db, gate.ev) : gate;
  });

/** Buscador para añadir un juego desde el montaje; con la ubicación si está en la ludoteca. */
export const konGamesMontajeSearch = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => montajeKeyS.extend({ q: z.string().trim().max(80) }).parse(d))
  .handler(async ({ data }): Promise<MontajeHit[] | null> => {
    const db = await pub();
    const gate = await montajeGate(db, data.slug, { key: data.key });
    return gate.status === "ok" ? searchGames(db, data.q) : null;
  });


/** Guarda de una vez lo cambiado en el montaje: juegos quitados, añadidos y casillas. Solo envía cambios, así dos personas no se pisan. */
export const konGamesMontajeSave = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => montajeKeyS.extend({
    remove: z.array(uuid),
    marks: z.array(z.object({ id: uuid, done: z.boolean() })),
    add: z.array(z.object({ title: z.string().trim().min(1).max(200), image_url: z.string().url().startsWith("https://").max(1000).nullish(), year: optInt, min_players: optInt, max_players: optInt, duration_minutes: optInt, library_id: uuid.nullish(), done: z.boolean() })),
  }).parse(d))
  .handler(async ({ data }): Promise<MontajeResult> => {
    const db = await pub();
    const gate = await montajeGate(db, data.slug, { key: data.key });
    if (gate.status !== "ok") return gate;
    const ev = gate.ev;
    const rows = new Map<string, Record<string, unknown>>();
    for (const g of data.add) {
      const key = gameKey(g.title);
      if (key && !rows.has(key)) rows.set(key, { event_id: ev.id, library_id: await resolveLibrary(db, g), title: g.title, title_key: key, image_url: g.image_url || null, year_published: g.year ?? null, min_players: g.min_players || null, max_players: g.max_players || null, duration_minutes: g.duration_minutes || null, montaje_done: g.done });
    }
    check(await db.rpc("kon_montaje_save",{_event:ev.id,_key:data.key,_removed:data.remove,_marks:data.marks,_added:[...rows.values()]}));
    return montajeList(db, ev);
  });

export const konGamesAdminAddGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ eventId: uuid, title: z.string().trim().min(1).max(200), image_url: z.string().url().max(1000).nullish(), year: optInt, min_players: optInt, max_players: optInt, duration_minutes: optInt, library_id: uuid.nullish() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const key = gameKey(data.title);
    if (!key) throw new Error("Escribe el nombre del juego.");
    const r = await db.from("kon_event_games").insert({ event_id: data.eventId, library_id: await resolveLibrary(db, data), title: data.title, title_key: key, image_url: data.image_url || null, year_published: data.year ?? null, min_players: data.min_players || null, max_players: data.max_players || null, duration_minutes: data.duration_minutes || null });
    if (r.error?.code === "23505") throw new Error("Ese juego ya está en la lista.");
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const konGamesAdminDeleteGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("kon_event_games").delete().eq("id", data.id));
    return { ok: true };
  });


async function eventGames(db: any, eventId: string): Promise<Array<RetoGame & { montaje_done: boolean }>> {
  const out: Array<RetoGame & { montaje_done: boolean }> = [];
  let from = 0;
  while (true) {
    const rows = check(await db.from("kon_event_games").select(GAME_COLS + ",montaje_done").eq("event_id", eventId).order("title").order("id").range(from, from + 999)) as Array<RetoGame & { montaje_done: boolean }>;
    if (!rows.length) return alphabeticalGames(out);
    out.push(...rows); from += rows.length;
  }
}
async function resolveLibrary(db: any, game: { library_id?: string | null; title: string; year?: number | null }) {
  if (game.library_id) {
    const row = check(await db.from("bgg_games").select("id").eq("id",game.library_id).eq("is_active",true).maybeSingle());
    if (!row) throw new Error("Este juego ya no está disponible en la ludoteca.");
    return row.id as string;
  }
  const library = await loadLibrary<{id:string;title:string;year_published:number|null}>(db,"id,title,year_published");
  const matches = library.filter(g => gameKey(g.title)===gameKey(game.title) && (game.year == null || g.year_published===game.year));
  return matches.length===1 ? matches[0]!.id : null;
}
export const konGamesAdminGet = createServerFn({method:"POST"})
 .middleware([requireSupabaseAuth])
 .inputValidator((d: unknown) => z.object({eventId:uuid}).parse(d))
 .handler(async ({data,context}) => {
   const db = await admin(context);
   const ev = check(await db.from("kon_events").select("id,name,slug,language,games_catalog_enabled,games_catalog_note,montaje_enabled,montaje_password,montaje_token").eq("id",data.eventId).single());
   const games = await eventGames(db,ev.id);
   return {event:ev, games:games.map(({montaje_done:_d,...g})=>g), montaje:{enabled:!!ev.montaje_enabled,password:ev.montaje_password,token:ev.montaje_token}};
 });
export const konGamesAdminSaveCatalog = createServerFn({method:"POST"})
 .middleware([requireSupabaseAuth])
 .inputValidator((d:unknown)=>z.object({eventId:uuid,enabled:z.boolean(),note:z.string().trim().max(600)}).parse(d))
 .handler(async ({data,context})=>{
   const db=await admin(context);
   check(await db.from("kon_events").update({games_catalog_enabled:data.enabled,games_catalog_note:data.note||null}).eq("id",data.eventId));
   return {ok:true};
 });
