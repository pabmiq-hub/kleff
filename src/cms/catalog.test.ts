import { describe, expect, it } from "vitest";
import { PAGE_SCHEMAS, getSectionSchema } from "./schemas";
import { builtinCatalog } from "./catalog";
import { cadenceOf, cardHref, HOW_DEFAULTS } from "./howContent";
import { slowCopy, slowCopyFromSections, slowSectionsFromCopy } from "./slowFriendingCopy";
import { timelineItems } from "@/components/about/HistoryTimeline";
import { dictionaries } from "@/i18n/dictionaries";

describe("content catalog", () => {
  it("lists every main page, including the ones that used to be missing", () => {
    const paths = builtinCatalog(PAGE_SCHEMAS).map((p) => p.path);
    for (const path of [
      "/", "/sobre-nosotros", "/como-funciona", "/actividades", "/catan", "/torneos",
      "/roles-ocultos", "/ludoteca", "/slow-friending-ludico", "/aviso-legal", "/privacidad",
      "/cookies", "/terminos",
    ]) {
      expect(paths).toContain(path);
    }
  });

  it("offers section editing for every page and hides visual editing only where nothing is clickable", () => {
    const catalog = builtinCatalog(PAGE_SCHEMAS);
    expect(catalog.find((p) => p.key === "slowfriending")?.visual).toBe(false);
    expect(catalog.find((p) => p.key === "how")?.visual).toBe(true);
    for (const p of catalog) expect(PAGE_SCHEMAS.find((s) => s.key === p.key)?.sections.length).toBeGreaterThan(0);
  });
});

describe("Cómo funciona sections", () => {
  it("start from the texts already shown on the site", () => {
    const steps = getSectionSchema("how.steps")?.defaults as { items: { title: string }[] };
    expect(steps.items.map((s) => s.title)).toEqual(["Llegas", "Encuentras mesa", "Juegas y vuelves"]);
    expect((HOW_DEFAULTS["how.communities"] as { items: unknown[] }).items).toHaveLength(4);
  });

  it("colours cadence chips in any language and falls back for free text", () => {
    expect(cadenceOf("Semanal")).toBe("weekly");
    expect(cadenceOf(dictionaries.en.how.yearly)).toBe("yearly");
    expect(cadenceOf("Cada dos meses")).toBe("occasional");
  });

  it("localizes internal card links and leaves external ones alone", () => {
    expect(cardHref("/roles-ocultos", "en")).toEqual({ href: "/en/hidden-roles", external: false });
    expect(cardHref("/ca/rols-ocults", "es")).toEqual({ href: "/roles-ocultos", external: false });
    expect(cardHref("https://example.com", "ca")).toEqual({ href: "https://example.com", external: true });
    expect(cardHref("", "es")).toBeNull();
  });
});

describe("Slow Friending sections", () => {
  it("round-trip the page copy and fall back when a block is emptied", () => {
    const s = slowSectionsFromCopy(slowCopy.es);
    const sections = {
      hero: s["slowfriending.hero"]!, how: s["slowfriending.how"]!, extras: s["slowfriending.extras"]!,
      formats: s["slowfriending.formats"]!, venues: s["slowfriending.venues"]!, final: s["slowfriending.final"]!,
    };
    expect(slowCopyFromSections(sections, slowCopy.en)).toEqual(slowCopy.es);
    const emptied = { ...sections, how: { title: "Nuevo título", items: [] } };
    const c = slowCopyFromSections(emptied, slowCopy.es);
    expect(c.howTitle).toBe("Nuevo título");
    expect(c.steps).toEqual(slowCopy.es.steps);
  });
});

describe("About timeline", () => {
  it("uses stored milestones and falls back to the built-in nine", () => {
    expect(timelineItems([{ year: "2030", emoji: "🚀", title: "Nuevo", body: "x" }], "es")).toHaveLength(1);
    expect(timelineItems([], "ca")).toHaveLength(9);
    expect(timelineItems(undefined, "en")[0]?.title).toBe("An unexpected prescription");
  });
});
