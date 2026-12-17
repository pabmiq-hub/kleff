import { describe, expect, it } from "vitest";
import { hasAffinityData, isNewcomer, klefferAffinity } from "./kleffer-affinity";

describe("klefferAffinity", () => {
  it("cuenta juegos, tipos, horarios y objetivos compartidos", () => {
    const a = klefferAffinity(
      {
        favorite_games: [
          { id: "1", name: "Terraforming Mars" },
          { id: "2", name: "Azul" },
        ],
        game_types: ["euro", "party"],
        availability: ["sunday"],
        goals: ["friends"],
      },
      {
        favorite_games: [
          { id: "1", name: "Terraforming Mars" },
          { id: "9", name: "Catan" },
        ],
        game_types: ["euro"],
        availability: ["sunday", "friday_evening"],
        goals: ["play"],
      },
    );
    expect(a.games).toEqual(["Terraforming Mars"]);
    expect(a.gameTypes).toEqual(["euro"]);
    expect(a.availability).toEqual(["sunday"]);
    expect(a.goals).toEqual([]);
    expect(a.count).toBe(3);
  });

  it("reconoce el mismo juego con otro identificador o acentos", () => {
    const a = klefferAffinity(
      { favorite_games: [{ id: "bgg-1", name: "Código Secreto" }] },
      { favorite_games: [{ id: "ludoya-7", name: "codigo secreto" }] },
    );
    expect(a.games).toEqual(["codigo secreto"]);
    expect(a.count).toBe(1);
  });

  it("no hay coincidencias si falta un perfil", () => {
    expect(klefferAffinity(null, { game_types: ["euro"] }).count).toBe(0);
    expect(hasAffinityData(null)).toBe(false);
    expect(hasAffinityData({ game_types: ["euro"] })).toBe(true);
  });

  it("detecta quien explica y quien prefiere aprender", () => {
    expect(klefferAffinity({ teaches: "yes" }, { teaches: "prefer_learn" }).teachMatch).toBe("i_teach");
    expect(klefferAffinity({ teaches: "prefer_learn" }, { teaches: "yes" }).teachMatch).toBe("they_teach");
    expect(klefferAffinity({ teaches: "yes" }, { teaches: "yes" }).teachMatch).toBeNull();
  });
});

describe("isNewcomer", () => {
  const now = Date.parse("2026-12-17T12:00:00Z");
  it("es recién llegado durante 60 días", () => {
    expect(isNewcomer("2026-11-01T00:00:00Z", now)).toBe(true);
    expect(isNewcomer("2026-09-01T00:00:00Z", now)).toBe(false);
  });
});
