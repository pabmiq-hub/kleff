import { describe, expect, it } from "vitest";
import { canUsePreviousEvent, slugifySeries, seriesError, type SeriesBaseEvent } from "../src/konektum/lib/seriesRules";
const current: SeriesBaseEvent = { id: "enero", name: "Social", date: "2027-01-15", organizer_id: "club", series_id: null, slug: "social-enero" };
const previous = { ...current, id: "noviembre", date: "2026-11-27" };
describe("serie desde un único evento anterior", () => {
  it("admite una edición anterior del mismo organizador sin serie", () => {
    expect(canUsePreviousEvent(previous, current)).toBe(true);
  });
  it("no admite el actual, otra serie, otro organizador ni una fecha igual o posterior", () => {
    expect(canUsePreviousEvent(current, current)).toBe(false);
    expect(canUsePreviousEvent({ ...previous, series_id: "otra" }, current)).toBe(false);
    expect(canUsePreviousEvent({ ...previous, organizer_id: "otro" }, current)).toBe(false);
    expect(canUsePreviousEvent({ ...previous, date: current.date }, current)).toBe(false);
    expect(canUsePreviousEvent({ ...previous, date: "2027-02-01" }, current)).toBe(false);
    expect(canUsePreviousEvent({ ...previous, organizer_id: null }, { ...current, organizer_id: null })).toBe(false);
  });
  it("normaliza el enlace y comunica colisiones sin elegir otra serie", () => {
    expect(slugifySeries("  Slow Friending Lúdico  ")).toBe("slow-friending-ludico");
    expect(slugifySeries("sfs")).toBe("sfs");
    expect(seriesError({ code: "23505" }, "Error")).toContain("ya existe");
    expect(seriesError({ code: "P0001", message: "El evento anterior ya pertenece a una serie" }, "Error")).toContain("ya pertenece");
  });
});
