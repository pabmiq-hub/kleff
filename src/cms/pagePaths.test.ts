import { describe, expect, it } from "vitest";
import { canonicalPagePath } from "./pagePaths";
import { PAGE_SCHEMAS } from "./schemas";

describe("canonicalPagePath", () => {
  it("maps localized URLs to the Spanish schema path", () => {
    expect(canonicalPagePath("/en/about")).toBe("/sobre-nosotros");
    expect(canonicalPagePath("/ca/qui-som")).toBe("/sobre-nosotros");
    expect(canonicalPagePath("/en/tournaments/")).toBe("/torneos");
    expect(canonicalPagePath("/ca/rols-ocults")).toBe("/roles-ocultos");
  });
  it("keeps shared and Spanish paths", () => {
    expect(canonicalPagePath("/en")).toBe("/");
    expect(canonicalPagePath("/ca/")).toBe("/");
    expect(canonicalPagePath("/catan")).toBe("/catan");
    expect(canonicalPagePath("/ca/catan")).toBe("/catan");
    expect(canonicalPagePath("/sobre-nosotros")).toBe("/sobre-nosotros");
  });
  it("is the identity on every registered schema path", () => {
    for (const p of PAGE_SCHEMAS) expect(canonicalPagePath(p.path)).toBe(p.path);
  });
});
