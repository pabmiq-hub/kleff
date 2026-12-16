// @ts-nocheck
import { describe, expect, it } from "vitest";
import { gamesChecklist, gamesCsv, matchesLibraryFilters, shelfGroup, NOT_IN_LIBRARY, gameKey, playersLabel, DEFAULT_CONNECTION_MISSIONS, defaultMissions, nicknameKey, pickMissions, pickTicket } from "./retos";

describe("retos", () => {
  it("incluye las 30 misiones de conexión predefinidas", () => {
    expect(DEFAULT_CONNECTION_MISSIONS).toHaveLength(30);
    expect(defaultMissions().filter((m) => m.category === "conexion")).toHaveLength(30);
  });
  it("asigna 3 misiones distintas a cada persona", () => {
    const pool = Array.from({ length: 30 }, (_, i) => ({ id: String(i) }));
    const picked = pickMissions(pool, new Map(), 3);
    expect(new Set(picked.map((p) => p.id)).size).toBe(3);
  });
  it("pseudónimos repetidos chocan aunque cambien tildes o mayúsculas", () => {
    expect(nicknameKey("  Peñá  Lópe ")).toBe(nicknameKey("pena lope"));
  });
  it("un número ya premiado no vuelve a salir", () => {
    const t = [{ id: "a" }, { id: "b" }];
    expect(pickTicket(t, new Set(["a"]))?.id).toBe("b");
    expect(pickTicket(t, new Set(["a", "b"]))).toBeNull();
  });
});

import { missionText, defaultMissions as dm } from "./retos";
describe("misiones bilingües", () => {
  it("muestra el inglés si el participante eligió inglés y hay traducción", () => {
    expect(missionText({ title: "Hola", title_en: "Hello" }, "en")).toBe("Hello");
    expect(missionText({ title: "Hola", title_en: "Hello" }, "es")).toBe("Hola");
  });
  it("usa el castellano si falta la traducción", () => {
    expect(missionText({ title: "Hola", title_en: null }, "en")).toBe("Hola");
  });
  it("las 34 misiones predefinidas tienen traducción", () => {
    expect(dm().filter((m) => m.title_en.trim()).length).toBe(34);
  });
  it("no deja añadir el mismo juego dos veces a un reto", () => {
    expect(gameKey("  Catán: Navegantes ")).toBe(gameKey("catan navegantes"));
    expect(gameKey("Catan")).not.toBe(gameKey("Carcassonne"));
  });
  it("muestra el número de jugadores de un juego", () => {
    expect(playersLabel(2, 4)).toBe("2–4");
    expect(playersLabel(2, 2)).toBe("2");
    expect(playersLabel(3, null)).toBe("3+");
    expect(playersLabel(null, null)).toBeNull();
  });
});

describe("retos · explorador de la ludoteca y lista de montaje", () => {
  const catan = { title: "Catan", min_players: 3, max_players: 4, duration_minutes: 75, bgg_weight: 2.3, bgg_type: "Familiar" };
  const none = { q: "", players: [], duration: [], weight: [], types: [] };
  it("filtra por número de jugadores, duración, dificultad y tipo", () => {
    expect(matchesLibraryFilters(catan, none)).toBe(true);
    expect(matchesLibraryFilters(catan, { ...none, players: ["3-4"] })).toBe(true);
    expect(matchesLibraryFilters(catan, { ...none, players: ["2"] })).toBe(false);
    expect(matchesLibraryFilters(catan, { ...none, duration: ["60-90"] })).toBe(true);
    expect(matchesLibraryFilters(catan, { ...none, duration: ["<30"] })).toBe(false);
    expect(matchesLibraryFilters(catan, { ...none, weight: ["2-3"] })).toBe(true);
    expect(matchesLibraryFilters(catan, { ...none, types: ["Party"] })).toBe(false);
    expect(matchesLibraryFilters(catan, { ...none, q: "cátan" })).toBe(true);
  });
  it("acumula opciones dentro de un filtro y exige todos los filtros a la vez", () => {
    expect(matchesLibraryFilters(catan, { ...none, players: ["2", "3-4"] })).toBe(true);
    expect(matchesLibraryFilters(catan, { ...none, players: ["3-4"], types: ["Party"] })).toBe(false);
  });
  it("agrupa la lista por ubicación y deja al final los que no están en la ludoteca", () => {
    const text = gamesChecklist("Noche", [
      { title: "Raro", group: null },
      { title: "Wingspan", group: shelfGroup("2", "x"), detail: "Estantería B · hueco 4" },
      { title: "Catan", group: shelfGroup("A", "x"), detail: "Estantería A · hueco 1" },
    ]);
    expect(text.indexOf("Estantería A:")).toBeLessThan(text.indexOf("Estantería B:"));
    expect(text.indexOf("Estantería B:")).toBeLessThan(text.indexOf(NOT_IN_LIBRARY));
    expect(text.indexOf(NOT_IN_LIBRARY)).toBeLessThan(text.indexOf("• Raro"));
    expect(text).toContain("Juegos · Noche (3)");
  });
  it("la hoja de cálculo indica si el juego está en la ludoteca", () => {
    const csv = gamesCsv([{ title: "Raro", group: null }, { title: "Catan", group: "Estantería A", detail: "Estantería A · hueco 1" }]);
    expect(csv.split("\r\n")[1]).toBe('"Catan";"Sí";"Estantería A · hueco 1";"";""');
    expect(csv.split("\r\n")[2]).toBe('"Raro";"No";"";"";""');
  });
});

import { applyMontajeDraft, montajeDraftCount, emptyMontajeDraft, montajeAccess, MONTAJE_BLOCK_MS, checklistGroups as cg, NOT_IN_LIBRARY as NIL } from "./retos";
describe("enlace privado de montaje", () => {
  const on = { enabled: true, password: "KLEFF7", token: "a".repeat(32), fails: 0, failAt: null };
  it("sin contraseña ni clave no se ve nada", () => {
    expect(montajeAccess(on, {})).toBe("locked");
    expect(montajeAccess(on, { key: "b".repeat(32) })).toBe("locked");
  });
  it("entra con la contraseña (sin distinguir mayúsculas) o con la clave del enlace directo", () => {
    expect(montajeAccess(on, { password: " kleff7 " })).toBe("ok");
    expect(montajeAccess(on, { key: "a".repeat(32) })).toBe("ok");
    expect(montajeAccess(on, { password: "KLEFF8" })).toBe("wrong");
  });
  it("apagado no entra nadie, ni con la contraseña correcta", () => {
    expect(montajeAccess({ ...on, enabled: false }, { password: "KLEFF7", key: on.token })).toBe("off");
  });
  it("tras 10 fallos se bloquea 15 minutos, pero el enlace directo sigue valiendo", () => {
    const now = Date.parse("2026-12-14T18:00:00Z");
    const s = { ...on, fails: 10, failAt: new Date(now - 60_000).toISOString() };
    expect(montajeAccess(s, { password: "KLEFF7" }, now)).toBe("blocked");
    expect(montajeAccess(s, { key: on.token }, now)).toBe("ok");
    expect(montajeAccess(s, { password: "KLEFF7" }, now + MONTAJE_BLOCK_MS)).toBe("ok");
  });
  it("los juegos que hay que traer van al final de la lista", () => {
    const g = cg([{ title: "Z", group: null }, { title: "B", group: "Estantería B" }, { title: "A", group: "Estantería A" }]);
    expect(g.map(([k]) => k)).toEqual(["Estantería A", "Estantería B", NIL]);
  });
});

describe("cambios en el montaje antes de guardar", () => {
  const games = [{ id: "a", title: "Azul", montaje_done: false }, { id: "c", title: "Catan", montaje_done: true }];
  it("sin cambios no hay nada que guardar", () => {
    expect(montajeDraftCount(games, emptyMontajeDraft())).toBe(0);
    expect(applyMontajeDraft(games, emptyMontajeDraft()).map((g) => g.title)).toEqual(["Azul", "Catan"]);
  });
  it("un juego borrado desaparece de la lista y cuenta como cambio", () => {
    const d = { removed: ["a"], added: [], marks: {} };
    expect(applyMontajeDraft(games, d).map((g) => g.title)).toEqual(["Catan"]);
    expect(montajeDraftCount(games, d)).toBe(1);
  });
  it("un juego añadido aparece una sola vez y no repite uno que ya está", () => {
    const d = { removed: [], added: [{ title: "Dixit" }, { title: "dixit" }, { title: "AZUL" }], marks: {} };
    expect(applyMontajeDraft(games, d).map((g) => g.title)).toEqual(["Azul", "Catan", "Dixit"]);
    expect(montajeDraftCount(games, d)).toBe(1);
  });
  it("marcar y volver a dejar la casilla como estaba no deja cambios", () => {
    expect(montajeDraftCount(games, { removed: [], added: [], marks: { a: true } })).toBe(1);
    expect(montajeDraftCount(games, { removed: [], added: [], marks: { a: false, c: true } })).toBe(0);
  });
});
