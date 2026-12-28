import { describe, expect, it } from "vitest";
import { catalogVisible, gamesPath, guideLang, guidePath, isOpenForSignup, isUpcomingEvent, normalizeGameIds } from "./eventGames";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("guide and catalogue links", () => {
  it("uses the fixed catalogue slug in Spanish", () => {
    expect(gamesPath("es")).toBe("/juegos-slow-friending");
  });
  it("scopes the catalogue to one event", () => {
    expect(gamesPath("es", "sfm")).toBe("/juegos-slow-friending?evento=sfm");
  });
  it("sends each language to its own guide", () => {
    expect(guidePath("en")).toBe("/en/slow-friending-guide");
    expect(guidePath("ca")).toBe("/ca/guia-slow-friending");
    expect(guidePath("es")).toBe("/guia-slow-friending");
  });
  it("falls back to Spanish for unknown languages", () => {
    expect(guideLang("fr")).toBe("es");
    expect(guideLang(null)).toBe("es");
  });
});

describe("event catalogue", () => {
  it("keeps only the selected games, once each, in order", () => {
    expect(normalizeGameIds([B, "nope", A, B, 7])).toEqual([B, A]);
  });
  it("keeps every selected game without a count limit", () => {
    const ids = Array.from({ length: 1500 }, (_, i) =>
      `11111111-1111-4111-8111-${i.toString(16).padStart(12, "0")}`);
    expect(normalizeGameIds([...ids, ids[0], "invalid"])).toEqual(ids);
    expect(normalizeGameIds([...ids.slice(0, 40), ids[40]])).toEqual(ids.slice(0, 41));
  });
  it("is hidden while the switch is off", () => {
    expect(catalogVisible({ games_catalog_enabled: false, games_catalog: [A] })).toBe(false);
  });
  it("is hidden when no game is selected", () => {
    expect(catalogVisible({ games_catalog_enabled: true, games_catalog: [] })).toBe(false);
  });
  it("is shown when on and with games", () => {
    expect(catalogVisible({ games_catalog_enabled: true, games_catalog: [A] })).toBe(true);
  });
});

describe("upcoming events", () => {
  const base = { status: "pending", date: "2026-12-20", registration_open: true, is_test_event: false, module: "social" };
  it("lists a future open event", () => {
    expect(isOpenForSignup(base, "2026-12-05")).toBe(true);
  });
  it("includes an event happening today", () => {
    expect(isOpenForSignup({ ...base, date: "2026-12-05" }, "2026-12-05")).toBe(true);
  });
  it("leaves out past events", () => {
    expect(isUpcomingEvent({ ...base, date: "2026-12-02" }, "2026-12-05")).toBe(false);
  });
  it("leaves out events with sign-ups closed", () => {
    expect(isOpenForSignup({ ...base, registration_open: false }, "2026-12-05")).toBe(false);
    expect(isUpcomingEvent({ ...base, registration_open: false }, "2026-12-05")).toBe(true);
  });
  it("leaves out finished and test events", () => {
    expect(isUpcomingEvent({ ...base, status: "completed" }, "2026-12-05")).toBe(false);
    expect(isUpcomingEvent({ ...base, is_test_event: true }, "2026-12-05")).toBe(false);
  });
});
