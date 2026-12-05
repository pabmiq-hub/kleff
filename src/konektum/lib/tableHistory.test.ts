import { describe, it, expect } from "vitest";
import { buildMeetings, repeatsFor, countTableRepeats, reduceRepeats, describeRepeats } from "./tableHistory";

const t = (...ids: string[]) => ids.map((id) => ({ id, name: id }));
const tableOf = (tables: { id: string }[][], id: string) => tables.findIndex((tb) => tb.some((p) => p.id === id));

describe("historial de mesas", () => {
  it("avisa de quien ya coincidió en otra ronda, sin contar la ronda que se edita", () => {
    const rounds = [
      { round: 1, tables: [t("ana", "luis"), t("eva", "pau")] },
      { round: 2, tables: [t("ana", "luis"), t("eva", "pau")] },
    ];
    const m = buildMeetings(rounds, { exceptRound: 2 });
    expect(repeatsFor("ana", rounds[1]!.tables[0]!, m)).toEqual([{ withId: "luis", rounds: [1] }]);
    expect(countTableRepeats(rounds[1]!.tables[0]!, m)).toBe(1);
    expect(repeatsFor("ana", t("eva", "pau"), m)).toEqual([]);
  });

  it("la ronda de bienvenida cuenta como ronda 0, salvo mesas invalidadas y quien dijo que no estuvo", () => {
    const prelim = {
      tables: [t("ana", "luis", "eva"), t("pau", "marc")],
      confirmations: { eva: false },
      dismissed_tables: [1],
    };
    const m = buildMeetings([], { preliminary: prelim });
    expect(repeatsFor("ana", t("luis", "eva"), m)).toEqual([{ withId: "luis", rounds: [0] }]);
    expect(repeatsFor("pau", t("marc"), m)).toEqual([]);
    expect(describeRepeats(repeatsFor("ana", t("luis"), m), (id) => id)).toBe("luis (bienvenida)");
  });
});

describe("reduceRepeats", () => {
  it("deja cero repeticiones cuando es posible", () => {
    const rounds = [
      { round: 1, tables: [t("a", "b"), t("c", "d")] },
      { round: 2, tables: [t("a", "b"), t("c", "d")] },
    ];
    expect(reduceRepeats(rounds)).toBe(0);
    expect(rounds[1]!.tables.map((tb) => tb.length)).toEqual([2, 2]);
  });

  it("no mueve asientos fijos ni cruza grupos distintos (género/edad)", () => {
    const rounds = [
      { round: 1, tables: [t("h1", "m1", "w1"), t("h2", "m2", "w2")] },
      { round: 2, tables: [t("h1", "m1", "w1"), t("h2", "m2", "w2")] },
    ];
    reduceRepeats(rounds, {
      isFixed: (_id, _r, _ti, si) => si === 0,
      swapKey: (id) => id[0]!,
    });
    for (const r of rounds) {
      expect(r.tables.map((tb) => tb[0]!.id)).toEqual(["h1", "h2"]);
      for (const tb of r.tables) expect(tb.map((p) => p.id[0]).sort()).toEqual(["h", "m", "w"]);
    }
    expect(tableOf(rounds[0]!.tables, "m1") === tableOf(rounds[1]!.tables, "m1")).toBe(false);
  });

  it("respeta vetos (exclusiones) y cuenta el historial previo", () => {
    const rounds = [{ round: 1, tables: [t("a", "b"), t("c", "d")] }];
    const history = new Map([["a", new Set(["b"])], ["b", new Set(["a"])]]);
    const vetoed = structuredClone(rounds);
    expect(reduceRepeats(vetoed, { history, canSit: () => false })).toBe(1);
    expect(vetoed).toEqual(rounds);
    expect(reduceRepeats(rounds, { history })).toBe(0);
    expect(tableOf(rounds[0]!.tables, "a") === tableOf(rounds[0]!.tables, "b")).toBe(false);
  });
});
