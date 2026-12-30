import { describe, expect, it } from "vitest";
import { memberNumberLabel, needsOnboarding, rentalTermsAccepted } from "./member-area";

describe("condiciones de alquiler", () => {
  it("sin aceptación no se puede usar el alquiler", () => {
    expect(rentalTermsAccepted(null, 1)).toBe(false);
    expect(rentalTermsAccepted({ rental_terms_version: null, rental_terms_accepted_at: null }, 1)).toBe(false);
  });
  it("aceptar la versión vigente desbloquea el alquiler", () => {
    expect(
      rentalTermsAccepted({ rental_terms_version: 1, rental_terms_accepted_at: "2027-01-02T10:00:00Z" }, 1),
    ).toBe(true);
  });
  it("una versión anterior obliga a aceptar de nuevo", () => {
    expect(
      rentalTermsAccepted({ rental_terms_version: 1, rental_terms_accepted_at: "2027-01-02T10:00:00Z" }, 2),
    ).toBe(false);
  });
});

describe("primeros pasos", () => {
  it("se muestran al socio nuevo y no a quien ya los vio", () => {
    expect(needsOnboarding(null)).toBe(true);
    expect(needsOnboarding({ onboarded_at: null })).toBe(true);
    expect(needsOnboarding({ onboarded_at: "2026-12-30T10:00:00Z" })).toBe(false);
  });
});

describe("número de socio", () => {
  it("se escribe con cuatro cifras", () => {
    expect(memberNumberLabel(12)).toBe("K-0012");
  });
});
