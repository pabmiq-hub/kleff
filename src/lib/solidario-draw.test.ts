import { describe, expect, it } from "vitest";
import { all, drawAll } from "./solidario-draw.server";

function fixture(ticketCount = 4, concurrent = false) {
  const wins = [{ id: "w1", prize_id: "p1", ticket_id: "t0", unit: 1, delivered_at: "original" }];
  const tables: Record<string, Array<Record<string, unknown>>> = {
    solidario_prizes: [{ id: "p1", event_id: "event", units: 3 }, { id: "p2", event_id: "event", units: 1 }, { id: "other", event_id: "other-event", units: 2 }],
    solidario_tickets: Array.from({ length: ticketCount }, (_, i) => ({ id: `t${i}`, event_id: "event" })),
    solidario_prize_wins: wins,
  };
  let inserts = 0;
  const db = { from: (table: string) => {
    let filter: ((r: Record<string, unknown>) => boolean) | null = null;
    const q = {
      select: () => q, order: () => q,
      eq: (key: string, value: string) => { filter = key.includes(".") ? (r) => tables["solidario_prizes"]!.some((p) => p["id"] === r["prize_id"] && p["event_id"] === value) : (r) => r[key] === value; return q; },
      // Deliberately smaller than the requested 500-row page.
      range: async (start: number, end: number) => ({ data: tables[table]!.filter((r) => !filter || filter(r)).slice(start, Math.min(end + 1, start + 2)), error: null }),
      insert: async (rows: Array<{ prize_id: string; ticket_id: string; unit: number }>) => {
        inserts++;
        if (concurrent && inserts === 1) {
          wins.push({ id: "concurrent", prize_id: "p1", ticket_id: "t1", unit: 2, delivered_at: "existing" });
          return { error: { code: "23505" } };
        }
        for (const row of rows) wins.push({ ...row, id: `new${wins.length}`, delivered_at: "" });
        return { error: null };
      },
    };
    return q;
  } };
  return { db, wins, inserts: () => inserts };
}

describe("sorteo completo", () => {
  it("sortea todas las unidades pendientes, preserva resultados y solo usa cada número una vez", async () => {
    const f = fixture();
    expect(await drawAll(f.db, "event", () => 0)).toEqual({ drawn: 3 });
    expect(f.wins.map((w) => [w.prize_id, w.unit])).toEqual([["p1", 1], ["p1", 2], ["p1", 3], ["p2", 1]]);
    expect(new Set(f.wins.map((w) => w.ticket_id)).size).toBe(4);
    expect(f.wins[0]?.delivered_at).toBe("original");
    expect(f.inserts()).toBe(1);
    expect(await drawAll(f.db, "event", () => 0)).toEqual({ drawn: 0 });
    expect(f.inserts()).toBe(1);
  });
  it("no asigna parcialmente si faltan números", async () => {
    const f = fixture(3);
    await expect(drawAll(f.db, "event", () => 0)).rejects.toThrow("Faltan números");
    expect(f.wins).toHaveLength(1);
    expect(f.inserts()).toBe(0);
  });
  it("relee tras un sorteo simultáneo sin sobrescribirlo", async () => {
    const f = fixture(4, true);
    expect(await drawAll(f.db, "event", () => 0)).toEqual({ drawn: 2 });
    expect(f.wins[1]?.delivered_at).toBe("existing");
    expect(new Set(f.wins.map((w) => `${w.prize_id}:${w.unit}`)).size).toBe(4);
    expect(new Set(f.wins.map((w) => w.ticket_id)).size).toBe(4);
  });
});
describe("all", () => {
  it("lee todos los números aunque el servicio corte cada respuesta", async () => {
    const tickets = Array.from({ length: 1075 }, (_, i) => ({ number: i + 1 }));
    // El servicio nunca devuelve más de 200 filas por petición, pidamos las que pidamos.
    const query = () => ({ range: async (from: number, to: number) => ({ data: tickets.slice(from, Math.min(to + 1, from + 200)), error: null }) });
    const rows = await all<{ number: number }>(query);
    expect(rows).toHaveLength(1075);
    expect(rows.at(-1)).toEqual({ number: 1075 });
  });
});
