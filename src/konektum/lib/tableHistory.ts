/**
 * Table history: who has already shared a table with whom in an event.
 *
 * Pure rules shared by the admin tables view, the table editor (warnings when
 * moving people) and the generator's final pass, so "repeat" means the same
 * thing everywhere. Round 0 is the preliminary (welcome) round.
 */
export interface Seat {
  id: string;
  name?: string;
}

export interface RoundTables {
  round: number;
  tables: Seat[][];
}

export interface PreliminaryRound {
  tables?: Seat[][] | null;
  confirmations?: Record<string, boolean> | null;
  dismissed_tables?: number[] | null;
}

/** participantId -> otherId -> rounds in which they shared a table */
export type Meetings = Map<string, Map<string, number[]>>;

export interface Repeat {
  withId: string;
  rounds: number[];
}

const add = (m: Meetings, a: string, b: string, round: number) => {
  if (!m.has(a)) m.set(a, new Map());
  const inner = m.get(a)!;
  if (!inner.has(b)) inner.set(b, []);
  const list = inner.get(b)!;
  if (!list.includes(round)) list.push(round);
};

const addTable = (m: Meetings, table: Seat[], round: number) => {
  for (let i = 0; i < table.length; i++) {
    for (let j = i + 1; j < table.length; j++) {
      const a = table[i]?.id;
      const b = table[j]?.id;
      if (!a || !b || a === b) continue;
      add(m, a, b, round);
      add(m, b, a, round);
    }
  }
};

/**
 * Builds the meetings of an event. `exceptRound` leaves one round out (the
 * one being viewed or edited). The preliminary round counts as round 0, but
 * only for tables that were not dismissed and people who did not answer that
 * they were absent.
 */
export function buildMeetings(
  rounds: RoundTables[] | null | undefined,
  opts: { exceptRound?: number; preliminary?: PreliminaryRound | null } = {},
): Meetings {
  const m: Meetings = new Map();
  for (const r of rounds || []) {
    if (!r || !Array.isArray(r.tables) || r.round === opts.exceptRound) continue;
    for (const table of r.tables) if (Array.isArray(table)) addTable(m, table, r.round);
  }
  const prelim = opts.preliminary;
  if (prelim && Array.isArray(prelim.tables) && opts.exceptRound !== 0) {
    const dismissed = new Set(prelim.dismissed_tables || []);
    const conf = prelim.confirmations || {};
    prelim.tables.forEach((table, idx) => {
      if (!Array.isArray(table) || dismissed.has(idx)) return;
      addTable(m, table.filter((p) => p && conf[p.id] !== false), 0);
    });
  }
  return m;
}

/** People of `table` that `id` has already met in other rounds. */
export function repeatsFor(id: string, table: Seat[], meetings: Meetings): Repeat[] {
  const met = meetings.get(id);
  if (!met) return [];
  const out: Repeat[] = [];
  for (const p of table) {
    if (!p || p.id === id) continue;
    const rounds = met.get(p.id);
    if (rounds?.length) out.push({ withId: p.id, rounds: [...rounds].sort((a, b) => a - b) });
  }
  return out;
}

/** Number of pairs at a table that already met in other rounds. */
export function countTableRepeats(table: Seat[], meetings: Meetings): number {
  let n = 0;
  for (let i = 0; i < table.length; i++) {
    for (let j = i + 1; j < table.length; j++) {
      if (meetings.get(table[i]?.id)?.get(table[j]?.id)?.length) n++;
    }
  }
  return n;
}

export const roundLabel = (round: number) => (round === 0 ? "bienvenida" : `R${round}`);

/** "Laura (R1, R3), Carlos (bienvenida)" */
export function describeRepeats(repeats: Repeat[], nameOf: (id: string) => string): string {
  return repeats.map((r) => `${nameOf(r.withId)} (${r.rounds.map(roundLabel).join(", ")})`).join(", ");
}

/** Where a participant sat in each round (preliminary first). */
export function journeyOf(
  id: string,
  rounds: RoundTables[] | null | undefined,
  preliminary?: PreliminaryRound | null,
): { round: number; table: number }[] {
  const out: { round: number; table: number }[] = [];
  const dismissed = new Set(preliminary?.dismissed_tables || []);
  (preliminary?.tables || []).forEach((t, i) => {
    if (Array.isArray(t) && !dismissed.has(i) && preliminary?.confirmations?.[id] !== false && t.some((p) => p?.id === id)) {
      out.push({ round: 0, table: i + 1 });
    }
  });
  for (const r of [...(rounds || [])].sort((a, b) => a.round - b.round)) {
    const i = (r.tables || []).findIndex((t) => Array.isArray(t) && t.some((p) => p?.id === id));
    if (i >= 0) out.push({ round: r.round, table: i + 1 });
  }
  return out;
}

export interface ReduceOptions {
  /** Pairs that already met outside these rounds (welcome round, past events). */
  history?: Map<string, Set<string>> | null;
  /** Seats that must not move (fixed hosts, mandatory groups). */
  isFixed?: (id: string, round: number, tableIdx: number, seatIdx: number) => boolean;
  /** Only people with the same key are swapped (keeps gender and age balance). */
  swapKey?: (id: string) => string;
  /** Extra veto: may `id` sit with `others` at table `tableIdx` of `round`? */
  canSit?: (id: string, others: Seat[], round: number, tableIdx: number) => boolean;
  /** May these two exchange seats at all (e.g. tables with the same game)? */
  canSwap?: (a: string, b: string, round: number, tableA: number, tableB: number) => boolean;
}

/**
 * Final pass of the generator: exchanges two people of different tables in a
 * round whenever that lowers the number of repeated meetings in the whole
 * event. Table sizes never change. Mutates `rounds`; returns the pairs that
 * still repeat (0 = nobody meets twice).
 */
export function reduceRepeats<T extends Seat>(rounds: { round: number; tables: T[][] }[], opts: ReduceOptions = {}): number {
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const count = new Map<string, number>();
  const bump = (a: string, b: string, d: number) => {
    const k = key(a, b);
    count.set(k, (count.get(k) || 0) + d);
  };
  opts.history?.forEach((set, a) => set.forEach((b) => { if (a < b) bump(a, b, 1); }));
  // history may be one-directional; make sure each pair counts once
  opts.history?.forEach((set, a) => set.forEach((b) => { if (a > b && !opts.history?.get(b)?.has(a)) bump(a, b, 1); }));
  for (const r of rounds) for (const t of r.tables) for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) bump(t[i].id, t[j].id, 1);

  const swapKey = opts.swapKey ?? (() => "");
  // meetings of `id` with a table, not counting this round's own seating
  const others = (id: string, table: T[], skip: string, sameTable: boolean) => {
    let n = 0;
    for (const p of table) {
      if (p.id === id || p.id === skip) continue;
      n += (count.get(key(id, p.id)) || 0) - (sameTable ? 1 : 0);
    }
    return n;
  };

  let improved = true;
  let guard = 0;
  while (improved && guard++ < 50) {
    improved = false;
    for (const r of rounds) {
      const tables = r.tables;
      for (let ti = 0; ti < tables.length; ti++) {
        for (let tj = ti + 1; tj < tables.length; tj++) {
          for (let si = 0; si < tables[ti].length; si++) {
            for (let sj = 0; sj < tables[tj].length; sj++) {
              const a = tables[ti][si];
              const b = tables[tj][sj];
              if (swapKey(a.id) !== swapKey(b.id)) continue;
              if (opts.isFixed?.(a.id, r.round, ti, si) || opts.isFixed?.(b.id, r.round, tj, sj)) continue;
              const before = others(a.id, tables[ti], "", true) + others(b.id, tables[tj], "", true);
              if (before === 0) continue;
              const after = others(a.id, tables[tj], b.id, false) + others(b.id, tables[ti], a.id, false);
              if (after >= before) continue;
              if (opts.canSwap && !opts.canSwap(a.id, b.id, r.round, ti, tj)) continue;
              const restI = tables[ti].filter((p) => p.id !== a.id);
              const restJ = tables[tj].filter((p) => p.id !== b.id);
              if (opts.canSit && (!opts.canSit(a.id, restJ, r.round, tj) || !opts.canSit(b.id, restI, r.round, ti))) continue;
              for (const p of restI) { bump(a.id, p.id, -1); bump(b.id, p.id, 1); }
              for (const p of restJ) { bump(b.id, p.id, -1); bump(a.id, p.id, 1); }
              tables[ti][si] = b;
              tables[tj][sj] = a;
              improved = true;
            }
          }
        }
      }
    }
  }

  let repeated = 0;
  const seen = new Set<string>();
  for (const r of rounds) for (const t of r.tables) for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
    const k = key(t[i].id, t[j].id);
    if (!seen.has(k) && (count.get(k) || 0) > 1) { seen.add(k); repeated++; }
  }
  return repeated;
}
