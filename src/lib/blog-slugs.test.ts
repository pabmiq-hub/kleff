import { describe, expect, it } from "vitest";
import { firstFree, pickPost, postPaths, redirectFor, slugify } from "./blog-slugs";

const post = {
  slug: "best-board-games-shops-in-barcelona",
  slug_es: "mejores-tiendas-juegos-mesa-barcelona",
  slug_ca: "millors-botigues-jocs-taula-barcelona",
  slug_en: "best-board-games-shops-in-barcelona",
  old_slugs: ["tiendas-barcelona"],
};

describe("enlaces del blog por idioma", () => {
  it("cada idioma tiene su enlace: castellano sin prefijo, catalán /ca, inglés /en", () => {
    expect(postPaths(post)).toEqual({
      es: "/mejores-tiendas-juegos-mesa-barcelona",
      ca: "/ca/millors-botigues-jocs-taula-barcelona",
      en: "/en/best-board-games-shops-in-barcelona",
    });
  });
  it("el enlace propio del idioma no redirige", () => {
    expect(redirectFor(post, "millors-botigues-jocs-taula-barcelona", "ca")).toBeNull();
  });
  it("el enlace antiguo en inglés dentro del castellano lleva al enlace castellano", () => {
    expect(redirectFor(post, "best-board-games-shops-in-barcelona", "es")).toBe("/mejores-tiendas-juegos-mesa-barcelona");
  });
  it("un enlace retirado sigue llevando al artículo", () => {
    expect(pickPost([post], "tiendas-barcelona", "ca")).toBe(post);
    expect(redirectFor(post, "tiendas-barcelona", "ca")).toBe("/ca/millors-botigues-jocs-taula-barcelona");
  });
  it("sin enlace propio en un idioma se usa el original", () => {
    expect(postPaths({ slug: "pact-gamefound" }).ca).toBe("/ca/pact-gamefound");
  });
  it("si dos artículos responden al mismo enlace gana el que lo tiene en ese idioma", () => {
    const other = { slug: "x", slug_es: "tiendas-barcelona" };
    expect(pickPost([post, other], "tiendas-barcelona", "es")).toBe(other);
  });
  it("un enlace desconocido no encuentra artículo", () => {
    expect(pickPost([post], "otra-cosa", "es")).toBeNull();
  });
  it("genera enlaces sin acentos, signos ni apóstrofos", () => {
    expect(slugify("Activitats d'octubre de 2026")).toBe("activitats-d-octubre-de-2026");
    expect(slugify("[RESEÑA] “Bar Bestial”. ¿Eres el animal más guay?")).toBe("resena-bar-bestial-eres-el-animal-mas-guay");
    expect(slugify("La col·lecció")).toBe("la-colleccio");
  });
  it("corta los enlaces largos en una palabra completa", () => {
    const s = slugify("Bomb5 de Tranjis Games: así es el nuevo filler que explotó en la noche de juegos de KLEFF");
    expect(s.length).toBeLessThanOrEqual(70);
    expect(s.endsWith("-")).toBe(false);
    expect("bomb5-de-tranjis-games-asi-es-el-nuevo-filler-que-exploto-en-la-noche-de-juegos-de-kleff".startsWith(s + "-")).toBe(true);
  });
  it("un enlace repetido recibe un sufijo numérico", () => {
    expect(firstFree("calendario", (s) => s === "calendario" || s === "calendario-2")).toBe("calendario-3");
  });
});
