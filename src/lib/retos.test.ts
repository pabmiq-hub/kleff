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
