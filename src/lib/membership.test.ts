import { describe, expect, it } from "vitest";
import {
  KLEFF_DIE_FACES,
  membershipApplicationSchema,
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
describe("email-only membership applications", () => {
  it("accepts a request with only email and normalizes it", () => {
    expect(membershipApplicationSchema.parse({ email: "  Kleffer@example.com " })).toEqual({ email: "kleffer@example.com", locale: "es", website: "" });
  });
  it("rejects invalid email addresses", () => {
    expect(membershipApplicationSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });
  it("does not collect personal details before invitation acceptance", () => {
    expect(membershipApplicationSchema.parse({ email: "kleffer@example.com", fullName: "Name", phone: "123", notes: "Note", locale: "en" })).toEqual({ email: "kleffer@example.com", locale: "en", website: "" });
  });
});
