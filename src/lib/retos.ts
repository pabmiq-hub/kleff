import { z } from "zod";

export function normalizeRetoSlug(v: string) {
  return v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
}
export const retoSlugSchema = z.string().min(3).max(48).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** Clave de unicidad del pseudónimo: sin tildes, mayúsculas ni espacios repetidos. */
export function nicknameKey(v: string) {
  return v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export type MissionKind = "follow" | "post" | "story" | "ludoya" | "custom" | "connection";
export type MissionSeed = { category: "social" | "conexion"; kind: MissionKind; title: string; title_en: string };

export const DEFAULT_SOCIAL_MISSIONS: MissionSeed[] = [
  { category: "social", kind: "follow", title: "Sigue en Instagram a las cuentas del reto", title_en: "Follow the challenge accounts on Instagram" },
  { category: "social", kind: "post", title: "Haz una publicación en redes etiquetando a las cuentas del reto", title_en: "Make a social media post tagging the challenge accounts" },
  { category: "social", kind: "story", title: "Sube una historia etiquetando a las cuentas del reto", title_en: "Post a story tagging the challenge accounts" },
  { category: "social", kind: "ludoya", title: "Registra en Ludoya una partida jugada hoy", title_en: "Log a game you played today on Ludoya" },
];

export const DEFAULT_CONNECTION_MISSIONS: string[] = [
  "Haz que otra persona que esté jugando contigo bostece.",
  "Consigue que otra persona que esté jugando contigo termine tu frase.",
  "Dile a los demás jugadores que huele a caca de perro. Consigue que al menos dos miren sus zapatos.",
  "Consigue que otra persona que esté jugando contigo debata contigo hacia dónde está el Norte.",
  "Convence a otra persona que esté jugando contigo de que hay otra zona de juegos nueva fuera. Si te sigue, enséñale esta misión.",
  "Finge tener algo en el ojo. Consigue que otra persona que esté jugando contigo te lo revise.",
  "Consigue que otra persona que esté jugando contigo te diga su edad.",
  "Esconde esta carta en la comida de otra persona que esté jugando contigo y quédate a ver cuándo la encuentre.",
  "Consigue que otra persona que esté jugando contigo trate de tocarse la nariz con la lengua.",
  "Esconde esta carta en la caja de un juego. Consigue que otra persona que esté jugando contigo la encuentre.",
  "Haz una torre de objetos en equilibrio y consigue que otra persona que esté jugando contigo la tire.",
  "Consigue que otra persona que esté jugando contigo te rasque la espalda.",
  "Consigue que otra persona que esté jugando contigo repita lo que ha dicho. Dos veces.",
  "Consigue que otra persona que esté jugando contigo visite la cuenta de TikTok: @kleff.bcn",
  "Consigue que otra persona que esté jugando contigo te acuse de hacer trampas.",
  "Consigue que otra persona que esté jugando contigo se haga una selfie contigo. Debe ser con su móvil.",
  "Consigue que otra persona que esté jugando contigo choque los puños contigo. Dos veces.",
  "Haz que un jugador te haga un cumplido sobre tu pelo.",
  "Di mal una cita de una película y haz que otro jugador te corrija.",
  "Haz que un jugador te dé un choque de manos dos veces durante la noche de juegos.",
  "Haz que un jugador te diga «no eres feo/a».",
  "Haz que un jugador te dé un golpe.",
  "Haz que un jugador te pregunte si estás llorando.",
  "Haz que un jugador confiese un delito.",
  "Haz que un jugador haga un nudo en un globo.",
  "Dile a un jugador que algo se activa por voz. Haz que lo pruebe.",
  "Haz que un jugador diga algo en otro idioma.",
  "Haz que un jugador te imite.",
  "Haz que un jugador diga «se acabó el juego / la partida».",
  "Invéntate una palabra y haz que otro jugador te pregunte qué significa.",
];

export const DEFAULT_CONNECTION_MISSIONS_EN: string[] = [
  "Make another person playing with you yawn.",
  "Get another person playing with you to finish your sentence.",
  "Tell the other players it smells like dog poo. Get at least two of them to check their shoes.",
  "Get another person playing with you to argue with you about which way is North.",
  "Convince another person playing with you that there is a new game area outside. If they follow you, show them this mission.",
  "Pretend you have something in your eye. Get another person playing with you to check it.",
  "Get another person playing with you to tell you their age.",
  "Hide this card in another player's food and stay to watch when they find it.",
  "Get another person playing with you to try to touch their nose with their tongue.",
  "Hide this card in a game box. Get another person playing with you to find it.",
  "Build a tower of balanced objects and get another person playing with you to knock it over.",
  "Get another person playing with you to scratch your back.",
  "Get another person playing with you to repeat what they said. Twice.",
  "Get another person playing with you to visit the TikTok account: @kleff.bcn",
  "Get another person playing with you to accuse you of cheating.",
  "Get another person playing with you to take a selfie with you. It must be on their phone.",
  "Get another person playing with you to fist-bump you. Twice.",
  "Get a player to compliment your hair.",
  "Misquote a film line and get another player to correct you.",
  "Get a player to high-five you twice during the game night.",
  "Get a player to tell you \"you're not ugly\".",
  "Get a player to hit you.",
  "Get a player to ask you if you're crying.",
  "Get a player to confess a crime.",
  "Get a player to tie a knot in a balloon.",
  "Tell a player something is voice-activated. Get them to try it.",
  "Get a player to say something in another language.",
  "Get a player to imitate you.",
  "Get a player to say \"game over\".",
  "Make up a word and get another player to ask you what it means."
];

export function defaultMissions(): MissionSeed[] {
  return [...DEFAULT_SOCIAL_MISSIONS, ...DEFAULT_CONNECTION_MISSIONS.map((title, i) => ({ category: "conexion" as const, kind: "connection" as const, title, title_en: DEFAULT_CONNECTION_MISSIONS_EN[i] ?? "" }))];
}

/** Elige `n` misiones distintas al azar, priorizando las menos repartidas para variar entre participantes. */
export function pickMissions<T extends { id: string }>(pool: T[], usage: Map<string, number>, n: number, rand: () => number = Math.random): T[] {
  const shuffled = pool.map((m) => ({ m, k: (usage.get(m.id) ?? 0) + rand() })).sort((a, b) => a.k - b.k);
  return shuffled.slice(0, Math.max(0, n)).map((x) => x.m);
}

/** Código de acceso legible (sin 0/O/1/I). */
export function makeAccessCode(rand: () => number = Math.random) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => abc[Math.floor(rand() * abc.length)]).join("");
}

/** Sorteo uniforme entre números aún no premiados. */
export function pickTicket<T extends { id: string }>(tickets: T[], alreadyWon: Set<string>, rand: () => number = Math.random): T | null {
  const pool = tickets.filter((t) => !alreadyWon.has(t.id));
  if (!pool.length) return null;
  return pool[Math.floor(rand() * pool.length)] ?? null;
}

export const isAvatarDataUrl = (v: string) => /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/.test(v) && v.length < 300_000;

export type RetoLang = "es" | "en";
/** Texto de la misión en el idioma del participante; si falta la traducción, se usa el castellano. */
export function missionText(m: { title: string; title_en?: string | null }, lang: RetoLang) {
  return lang === "en" && m.title_en?.trim() ? m.title_en : m.title;
}

/** Clave de un juego dentro de un reto: el mismo título no se añade dos veces aunque cambien mayúsculas, tildes o espacios. */
export function gameKey(title: string) {
  return title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
/** Texto de jugadores de un juego ("2–4", "2", "2+") o null si no se conoce. */
export function playersLabel(min: number | null | undefined, max: number | null | undefined) {
  if (!min && !max) return null;
  if (min && max) return min === max ? String(min) : `${min}–${max}`;
  return min ? `${min}+` : String(max);
}

// ----- Explorador de la ludoteca y lista de montaje (solo administración) -----
export type LibraryFilterGame = { title: string; min_players: number | null; max_players: number | null; duration_minutes: number | null; bgg_weight: number | null; bgg_type: string | null };
export type LibraryFilters = { q: string; players: string[]; duration: string[]; weight: string[]; types: string[] };
export const PLAYER_BUCKETS = [
  { key: "1", label: "1", min: 1, max: 1 },
  { key: "2", label: "2", min: 2, max: 2 },
  { key: "3-4", label: "3–4", min: 3, max: 4 },
  { key: "5-6", label: "5–6", min: 5, max: 6 },
  { key: "7+", label: "7+", min: 7, max: 999 },
] as const;
export const DURATION_BUCKETS = [
  { key: "<30", label: "<30 min", min: 0, max: 29 },
  { key: "30-60", label: "30–60", min: 30, max: 60 },
  { key: "60-90", label: "60–90", min: 61, max: 90 },
  { key: "90-120", label: "90–120", min: 91, max: 120 },
  { key: "120+", label: "120+", min: 121, max: 100000 },
] as const;
export const WEIGHT_BUCKETS = [
  { key: "1-2", label: "Ligero", min: 0, max: 2 },
  { key: "2-3", label: "Medio", min: 2, max: 3 },
  { key: "3-4", label: "Exigente", min: 3, max: 4 },
  { key: "4-5", label: "Experto", min: 4, max: 5.01 },
] as const;

/** Filtros del explorador: dentro de un grupo basta con cumplir una opción; entre grupos se cumplen todos. */
export function matchesLibraryFilters(g: LibraryFilterGame, f: LibraryFilters) {
  const q = gameKey(f.q);
  if (q && !gameKey(g.title).includes(q)) return false;
  if (f.players.length) {
    const lo = g.min_players || g.max_players, hi = g.max_players || g.min_players;
    if (!lo || !hi) return false;
    if (!PLAYER_BUCKETS.some((b) => f.players.includes(b.key) && lo <= b.max && hi >= b.min)) return false;
  }
  if (f.duration.length) {
    const m = g.duration_minutes;
    if (!m || !DURATION_BUCKETS.some((b) => f.duration.includes(b.key) && m >= b.min && m <= b.max)) return false;
  }
  if (f.weight.length) {
    const w = g.bgg_weight;
    if (!w || !WEIGHT_BUCKETS.some((b) => f.weight.includes(b.key) && w >= b.min && w < b.max)) return false;
  }
  if (f.types.length && !(g.bgg_type && f.types.includes(g.bgg_type))) return false;
  return true;
}

/** Grupo de la lista de montaje: las estanterías A–D se agrupan por letra; el resto usa su descripción. */
export function shelfGroup(shelf: string | null | undefined, fallback: string) {
  const s = (shelf ?? "").trim();
  const letter = ({ "1": "A", "2": "B", "3": "C", "4": "D" } as Record<string, string>)[s] ?? s;
  return /^[A-D]$/.test(letter) ? `Estantería ${letter}` : fallback;
}

export type ChecklistRow = { title: string; group: string | null; detail?: string | null; players?: string | null; duration?: number | null };
export const NOT_IN_LIBRARY = "No están en la ludoteca (hay que traerlos)";

/** Grupos de la lista de montaje, por ubicación y con los que no están en la ludoteca al final. */
export function checklistGroups<T extends { title: string; group: string | null }>(rows: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const r of rows) {
    const k = r.group ?? NOT_IN_LIBRARY;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === NOT_IN_LIBRARY ? 1 : b === NOT_IN_LIBRARY ? -1 : a.localeCompare(b, "es")))
    .map(([k, list]) => [k, list.sort((a, b) => a.title.localeCompare(b.title, "es"))]);
}

/** Cambios de montaje aún sin guardar: juegos quitados, añadidos y casillas cambiadas. */
export type MontajeDraft<A extends { title: string }> = { removed: string[]; added: A[]; marks: Record<string, boolean> };
export const emptyMontajeDraft = <A extends { title: string }>(): MontajeDraft<A> => ({ removed: [], added: [], marks: {} });
export const NEW_GAME_PREFIX = "new:";
/** La lista tal como quedará al guardar. Un juego añadido que ya está en la lista no se repite. */
export function applyMontajeDraft<G extends { id: string; title: string; montaje_done: boolean }, A extends { title: string }>(games: G[], draft: MontajeDraft<A>) {
  const kept = games.filter((g) => !draft.removed.includes(g.id)).map((g) => ({ ...g, montaje_done: draft.marks[g.id] ?? g.montaje_done, unsaved: false }));
  const seen = new Set(kept.map((g) => gameKey(g.title)));
  const fresh = draft.added.filter((a) => { const k = gameKey(a.title); if (!k || seen.has(k)) return false; seen.add(k); return true; })
    .map((a) => { const id = NEW_GAME_PREFIX + gameKey(a.title); return { ...a, id, montaje_done: draft.marks[id] ?? false, unsaved: true }; });
  return [...kept, ...fresh];
}
/** Cuántos cambios hay pendientes de guardar. */
export function montajeDraftCount<G extends { id: string; title: string; montaje_done: boolean }, A extends { title: string }>(games: G[], draft: MontajeDraft<A>) {
  const list = applyMontajeDraft(games, draft);
  const byId = new Map(games.map((g) => [g.id, g]));
  return games.filter((g) => draft.removed.includes(g.id)).length + list.filter((g) => g.unsaved || byId.get(g.id)?.montaje_done !== g.montaje_done).length;
}

/** Texto para compartir con el equipo: juegos agrupados por ubicación; los que no están en la ludoteca, al final. */
export function gamesChecklist(eventTitle: string, rows: ChecklistRow[]) {
  const lines = [`Juegos · ${eventTitle} (${rows.length})`];
  for (const [k, list] of checklistGroups(rows)) {
    lines.push("", `${k}:`);
    for (const r of list) lines.push(`• ${r.title}${r.detail && r.detail !== k ? ` — ${r.detail}` : ""}`);
  }
  return lines.join("\n");
}

/** Hoja de cálculo de la selección (separada por punto y coma, para Excel en español). */
export function gamesCsv(rows: ChecklistRow[]) {
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const body = [...rows].sort((a, b) => a.title.localeCompare(b.title, "es")).map((r) => [r.title, r.group ? "Sí" : "No", r.group ? (r.detail ?? r.group) : "", r.players ?? "", r.duration ?? ""].map(cell).join(";"));
  return ["Juego;En ludoteca;Ubicación;Jugadores;Duración (min)", ...body].join("\r\n");
}

// ----- Enlace privado de montaje (juegos con su ubicación) -----
export const MONTAJE_MAX_FAILS = 10;
export const MONTAJE_BLOCK_MS = 15 * 60_000;
export const MONTAJE_PASSWORD_MIN = 6;
export type MontajeState = { enabled: boolean; password: string | null; token: string | null; fails: number; failAt: string | null };
export type MontajeAccess = "ok" | "off" | "locked" | "wrong" | "blocked";

/** Comparación en tiempo constante, para no revelar cuántos caracteres coinciden. */
export function sameSecret(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
const passKey = (p: string) => p.trim().toLowerCase();

/**
 * Quién puede ver la lista de montaje: la clave del enlace directo o la contraseña.
 * Tras 10 contraseñas falladas se bloquea 15 minutos (el enlace directo sigue funcionando).
 */
export function montajeAccess(s: MontajeState, attempt: { key?: string | null; password?: string | null }, now = Date.now()): MontajeAccess {
  if (!s.enabled || !s.token || !s.password) return "off";
  if (attempt.key && sameSecret(attempt.key, s.token)) return "ok";
  if (!attempt.password?.trim()) return "locked";
  if (s.fails >= MONTAJE_MAX_FAILS && s.failAt && now - new Date(s.failAt).getTime() < MONTAJE_BLOCK_MS) return "blocked";
  return sameSecret(passKey(attempt.password), passKey(s.password)) ? "ok" : "wrong";
}
