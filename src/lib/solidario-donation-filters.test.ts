import { describe, expect, it } from "vitest";
import { donationMethodFilter, matchesDonationFilters } from "./solidario-donation-filters";

const donation = { nickname: "Ana", email: "ana@example.com", status: "confirmed", method: "bizum" as const };
describe("filtro de abono de Solidario", () => {
  it("muestra solo el método elegido", () => {
    expect(matchesDonationFilters(donation, { method: "bizum", status: "all", query: "" })).toBe(true);
    expect(matchesDonationFilters(donation, { method: "cash", status: "all", query: "" })).toBe(false);
  });
  it("combina abono, estado y búsqueda", () => {
    expect(matchesDonationFilters(donation, { method: "bizum", status: "confirmed", query: "ANA" })).toBe(true);
    expect(matchesDonationFilters(donation, { method: "bizum", status: "pending", query: "ANA" })).toBe(false);
    expect(matchesDonationFilters(donation, { method: "bizum", status: "confirmed", query: "Luis" })).toBe(false);
  });
  it("sin especificar encuentra aportaciones sin método", () => {
    expect(matchesDonationFilters({ ...donation, method: null }, { method: "unspecified", status: "all", query: "" })).toBe(true);
    expect(matchesDonationFilters(donation, { method: "unspecified", status: "all", query: "" })).toBe(false);
  });
  it("todos los abonos no excluye ningún método ni las canceladas si el estado es Todas", () => {
    expect(matchesDonationFilters({ ...donation, status: "cancelled", method: null }, { method: "all", status: "all", query: "" })).toBe(true);
  });
  it("valida los métodos del enlace y permite restablecer el filtro", () => {
    expect(donationMethodFilter("paypal")).toBe("paypal");
    expect(donationMethodFilter("unspecified")).toBe("unspecified");
    expect(donationMethodFilter("desconocido")).toBe("all");
    expect(donationMethodFilter(undefined)).toBe("all");
  });
});