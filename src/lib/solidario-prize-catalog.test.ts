import { describe, expect, it } from "vitest";
import { donorOptions, filterPrizes, prizeExportData, type CatalogPrize } from "./solidario-prize-catalog";
import { buildPrizeFile } from "./solidario-prize-export";
import * as XLSX from "xlsx";
const prizes: CatalogPrize[] = [
  { id: "a", title: "Ázul", donor: " Devir ", units: 2, sort_order: 1, box_start: 4, wins: [{ unit: 2, ticket_id: "t-high" }] },
  { id: "b", title: "Catan", donor: "devir", units: 1, sort_order: 2, box_start: 1, wins: [] },
  { id: "c", title: "Brass", donor: "", units: 3, sort_order: 3, box_start: null, wins: [] },
];
const options = { order: "donor" as const, perUnit: false, boxes: false, winners: false, review: false };
describe("catálogo administrativo de premios", () => {
  it("agrupa donantes por mayúsculas y espacios y suma todas sus unidades", () => {
    expect(donorOptions(prizes).find((d) => d.key === "devir")).toEqual({ key: "devir", label: "Devir", titles: 2, units: 3 });
  });
  it("combina búsqueda sin acentos con donante y permite sin donante", () => {
    expect(filterPrizes(prizes, "azul", "devir", "title").map((p) => p.id)).toEqual(["a"]);
    expect(filterPrizes(prizes, "azul", "", "title")).toEqual([]);
    expect(filterPrizes(prizes, "", "", "title").map((p) => p.id)).toEqual(["c"]);
  });
  it("ordena sin modificar el catálogo y coloca cajas sin numerar al final", () => {
    expect(filterPrizes(prizes, "", undefined, "title").map((p) => p.id)).toEqual(["a", "c", "b"]);
    expect(filterPrizes(prizes, "", undefined, "box").map((p) => p.id)).toEqual(["b", "a", "c"]);
    expect(filterPrizes(prizes, "", undefined, "units").map((p) => p.id)).toEqual(["c", "a", "b"]);
    expect(prizes.map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
  it("no limita la exportación completa a mil premios", () => {
    const many = Array.from({ length: 1100 }, (_, i) => ({ ...prizes[0]!, id: String(i) }));
    expect(prizeExportData(many, options, () => undefined).rows).toHaveLength(1100);
  });
  it("una fila por título conserva unidades; los ganadores son opcionales", () => {
    const data = prizeExportData(prizes, options, () => ({ number: 1075, nickname: "Ana" }));
    expect(data.rows.find((r) => r[0] === "Ázul")).toEqual(["Ázul", "Devir", 2]);
    expect(data.units).toBe(6);
    expect(data.header).not.toContain("Pseudónimo ganador");
  });
  it("exporta cada unidad con su propia caja y ganador, incluidos números altos", () => {
    const data = prizeExportData([prizes[0]!], { ...options, perUnit: true, boxes: true, winners: true, review: true }, () => ({ number: 1075, nickname: "Ana" }));
    expect(data.rows).toEqual([["Ázul", "Devir", "1/2", 4, "Sin ganador", "", ""], ["Ázul", "Devir", "2/2", 5, "#1075", "Ana", ""]]);
  });
  it("Excel incluye el resumen solo del alcance seleccionado y celdas de texto seguras", async () => {
    const selected = [{ ...prizes[0]!, title: "=HYPERLINK(\"x\")" }];
    const blob = await buildPrizeFile(selected, options, () => undefined, "Evento", "xlsx");
    const wb = XLSX.read(await blob.arrayBuffer(), { type: "array" });
    expect(wb.SheetNames).toEqual(["Premios", "Resumen por donante", "Información"]);
    expect(wb.Sheets["Premios"]!["A2"].t).toBe("s");
    expect(wb.Sheets["Premios"]!["A2"].f).toBeUndefined();
    expect(XLSX.utils.sheet_to_json(wb.Sheets["Resumen por donante"]!, { header: 1 })).toEqual([["Donante", "Juegos distintos", "Unidades"], ["Devir", 1, 2], ["TOTAL", 1, 2]]);
  });
  it("genera un PDF no vacío sin imágenes ni servicios externos", async () => {
    const blob = await buildPrizeFile(prizes, options, () => undefined, "Evento solidario", "pdf");
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBeGreaterThan(2000);
    expect(new TextDecoder().decode((await blob.arrayBuffer()).slice(0, 5))).toBe("%PDF-");
  });
});
