/** Puntos en común entre dos perfiles de kleffer (cliente + servidor, sin dependencias). */

export interface AffinityProfile {
  favorite_games?: Array<{ id: string; name: string }> | null;
  game_types?: string[] | null;
  availability?: string[] | null;
  goals?: string[] | null;
  teaches?: string | null;
}

export interface Affinity {
  /** Nombres de los juegos favoritos que comparten (tal como los escribió la otra persona). */
  games: string[];
  gameTypes: string[];
  availability: string[];
  goals: string[];
  /** Una persona explica y la otra prefiere aprender. */
  teachMatch: "i_teach" | "they_teach" | null;
  /** Total de coincidencias (juegos + tipos + horarios + objetivos). */
  count: number;
}

const gameKey = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

function shared(mine: string[] | null | undefined, theirs: string[] | null | undefined): string[] {
  const set = new Set(mine ?? []);
  return [...new Set(theirs ?? [])].filter((v) => set.has(v));
}

/** True cuando el perfil no tiene nada con lo que comparar. */
export function hasAffinityData(p: AffinityProfile | null | undefined): boolean {
  if (!p) return false;
  return (
    (p.favorite_games ?? []).length > 0 ||
    (p.game_types ?? []).length > 0 ||
    (p.availability ?? []).length > 0 ||
    (p.goals ?? []).length > 0
  );
}

export function klefferAffinity(
  mine: AffinityProfile | null | undefined,
  theirs: AffinityProfile | null | undefined,
): Affinity {
  const myIds = new Set((mine?.favorite_games ?? []).map((g) => g.id));
  const myNames = new Set((mine?.favorite_games ?? []).map((g) => gameKey(g.name)).filter(Boolean));
  const seen = new Set<string>();
  const games: string[] = [];
  for (const g of theirs?.favorite_games ?? []) {
    const key = gameKey(g.name);
    if (!(myIds.has(g.id) || (key && myNames.has(key)))) continue;
    if (seen.has(key || g.id)) continue;
    seen.add(key || g.id);
    games.push(g.name);
  }
  const gameTypes = shared(mine?.game_types, theirs?.game_types);
  const availability = shared(mine?.availability, theirs?.availability);
  const goals = shared(mine?.goals, theirs?.goals);

  const iTeach = mine?.teaches === "yes" && theirs?.teaches === "prefer_learn";
  const theyTeach = theirs?.teaches === "yes" && mine?.teaches === "prefer_learn";

  return {
    games,
    gameTypes,
    availability,
    goals,
    teachMatch: iTeach ? "i_teach" : theyTeach ? "they_teach" : null,
    count: games.length + gameTypes.length + availability.length + goals.length,
  };
}

/** Socio dado de alta hace menos de `days` días. */
export function isNewcomer(createdAt: string, now: number, days = 60): boolean {
  const t = Date.parse(createdAt);
  return Number.isFinite(t) && now - t < days * 86_400_000 && now >= t;
}
