import { describe, expect, it } from "vitest";
import { donationBreakdown, type BreakdownDonation } from "./solidario-breakdown";

const donations: BreakdownDonation[] = [
  { amount: 30, status: "confirmed", method: "bizum" },
  { amount: 10, status: "confirmed", method: "transfer" },
  { amount: 10, status: "confirmed", method: "bizum" },
  { amount: 50, status: "pending", method: "cash" },
  { amount: 100, status: "cancelled", method: "bizum" },
];
describe("desglose de aportaciones", () => {
  it("suma las validadas por forma, ordena por importe y calcula porcentajes y aportaciones", () => {
    expect(donationBreakdown(donations, "confirmed")).toEqual({ total: 50, count: 3, rows: [
      { method: "bizum", amount: 40, count: 2, percent: 80 },
      { method: "transfer", amount: 10, count: 1, percent: 20 },
    ] });
  });
  it("pendientes no incluye validadas ni canceladas", () => {
    expect(donationBreakdown(donations, "pending")).toEqual({ total: 50, count: 1, rows: [{ method: "cash", amount: 50, count: 1, percent: 100 }] });
  });
  it("todas excluye las canceladas", () => {
    const result = donationBreakdown(donations, "all");
    expect(result.total).toBe(100);
    expect(result.count).toBe(4);
    expect(result.rows.map((row) => row.percent)).toEqual([50, 40, 10]);
  });
  it("agrupa aportaciones sin método y suma en céntimos", () => {
    expect(donationBreakdown([{ amount: 0.1, status: "confirmed", method: null }, { amount: 0.2, status: "confirmed", method: null }], "confirmed"))
      .toEqual({ total: 0.3, count: 2, rows: [{ method: "unspecified", amount: 0.3, count: 2, percent: 100 }] });
  });
  it("tolera un estado vacío sin porcentajes inválidos", () => {
    expect(donationBreakdown([], "confirmed")).toEqual({ total: 0, count: 0, rows: [] });
  });
  it("no trunca las listas con más de mil aportaciones", () => {
    expect(donationBreakdown(Array.from({ length: 1075 }, () => ({ amount: 1, status: "confirmed", method: "bizum" })), "confirmed").total).toBe(1075);
  });
});