import { describe, expect, it } from "vitest";
import {
  KLEFF_DIE_FACES,
  formatDiscountPercent,
  isPartnerVisiblePublicly,
  isValidDieCorner,
  normalizeEmail,
  normalizePartnerDiscount,
  normalizeWebUrl,
} from "./membership";

describe("membership helpers", () => {
  it("keeps die visible faces distinct and geometrically valid", () => {
    expect(isValidDieCorner(KLEFF_DIE_FACES)).toBe(true);
    expect(isValidDieCorner([3, 3, 5])).toBe(false);
    expect(isValidDieCorner([1, 6, 2])).toBe(false);
    expect(isValidDieCorner([0, 2, 3])).toBe(false);
  });

  it("normalizes partner discounts within 0-100 and rejects out of range values", () => {
    expect(normalizePartnerDiscount(10)).toBe(10);
    expect(normalizePartnerDiscount("12,5")).toBe(12.5);
    expect(normalizePartnerDiscount("")).toBeNull();
    expect(() => normalizePartnerDiscount(-5)).toThrow();
    expect(() => normalizePartnerDiscount(120)).toThrow();
  });

  it("shows only active partner collaborations with a positive discount", () => {
    expect(isPartnerVisiblePublicly({ activa: true, descuento_porcentaje: 10 })).toBe(true);
    expect(isPartnerVisiblePublicly({ activa: false, descuento_porcentaje: 15 })).toBe(false);
    expect(isPartnerVisiblePublicly({ activa: true, descuento_porcentaje: 0 })).toBe(false);
    expect(isPartnerVisiblePublicly({ activa: true, descuento_porcentaje: null })).toBe(false);
  });

  it("normalizes emails, website urls and formatted discount labels", () => {
    expect(normalizeEmail("  Socio@KLEFF.es ")).toBe("socio@kleff.es");
    expect(normalizeWebUrl("mathom.es")).toBe("https://mathom.es/");
    expect(normalizeWebUrl("javascript:alert(1)")).toBeNull();
    expect(formatDiscountPercent(10, "es")).toBe("10%");
    expect(formatDiscountPercent(7.5, "es")).toBe("7,5%");
    expect(formatDiscountPercent(7.5, "en")).toBe("7.5%");
  });
});