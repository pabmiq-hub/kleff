import { boxOf } from "./solidario";

export type CatalogPrize = { id: string; title: string; donor: string; units: number; sort_order: number; box_start: number | null; wins: readonly { unit: number; ticket_id: string }[] };
export const NO_DONOR = "Sin donante indicado";
export const donorKey = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
const folded = (s: string) => donorKey(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const compare = (a: string, b: string) => a.localeCompare(b, "es", { sensitivity: "base", numeric: true });
export const CATALOG_ORDERS = { catalog: "Orden del catálogo", title: "Alfabético (A-Z)", donor: "Por donante", box: "Por número de caja", units: "Por unidades (mayor a menor)" } as const;
export type CatalogOrder = keyof typeof CATALOG_ORDERS;
export const catalogOrder = (s?: string): CatalogOrder => s && Object.hasOwn(CATALOG_ORDERS, s) ? s as CatalogOrder : "catalog";
export function donorOptions(prizes: readonly CatalogPrize[]) {
  const groups = new Map<string, { key: string; label: string; titles: number; units: number }>();
  for (const p of prizes) {
    const key = donorKey(p.donor);
    const g = groups.get(key) ?? { key, label: p.donor.trim().replace(/\s+/g, " ") || NO_DONOR, titles: 0, units: 0 };
    g.titles++; g.units += p.units; groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => compare(a.label, b.label));
}
export function filterPrizes<T extends CatalogPrize>(prizes: readonly T[], query: string, donor: string | undefined, order: CatalogOrder): T[] {
  const q = folded(query);
  return prizes.filter((p) => (donor === undefined || donorKey(p.donor) === donor) && (!q || folded(`${p.title} ${p.donor || NO_DONOR}`).includes(q))).sort((a, b) => {
    const title = compare(a.title, b.title);
    if (order === "title") return title || compare(a.id, b.id);
    if (order === "donor") return compare(donorKey(a.donor) || NO_DONOR, donorKey(b.donor) || NO_DONOR) || title || compare(a.id, b.id);
    if (order === "box") return (a.box_start ?? Infinity) - (b.box_start ?? Infinity) || title || compare(a.id, b.id);
    if (order === "units") return b.units - a.units || title || compare(a.id, b.id);
    return a.sort_order - b.sort_order || prizes.indexOf(a) - prizes.indexOf(b);
  });
}
export type PrizeExportOptions = { order: CatalogOrder; perUnit: boolean; boxes: boolean; winners: boolean; review: boolean };
export type ExportWinner = { number: number; nickname: string };
export function prizeExportData(prizes: readonly CatalogPrize[], options: PrizeExportOptions, winnerOf: (id: string) => ExportWinner | undefined) {
  const labels = new Map(donorOptions(prizes).map((g) => [g.key, g.label]));
  const header = ["Juego / premio", "Donante", options.perUnit ? "Unidad" : "Unidades", ...(options.boxes ? ["Caja"] : []), ...(options.winners ? ["Número ganador", "Pseudónimo ganador"] : []), ...(options.review ? ["Revisado"] : [])];
  const rows: (string | number)[][] = [];
  for (const p of filterPrizes(prizes, "", undefined, options.order)) {
    const units = options.perUnit ? Array.from({ length: p.units }, (_, i) => i + 1) : [0];
    for (const unit of units) {
      const wins = p.wins.filter((w) => !unit || w.unit === unit).map((w) => ({ unit: w.unit, who: winnerOf(w.ticket_id) }));
      const box = unit ? boxOf(p.box_start, unit) : p.box_start == null ? null : p.units > 1 ? `${p.box_start}–${p.box_start + p.units - 1}` : p.box_start;
      rows.push([p.title, labels.get(donorKey(p.donor)) ?? NO_DONOR, unit ? `${unit}/${p.units}` : p.units,
        ...(options.boxes ? [box ?? "Sin numerar"] : []),
        ...(options.winners ? [wins.map((w) => w.who ? `#${w.who.number}${!unit && p.units > 1 ? ` (unidad ${w.unit})` : ""}` : "No disponible").join("; ") || "Sin ganador", wins.map((w) => w.who?.nickname ?? "No disponible").join("; ") || ""] : []),
        ...(options.review ? [""] : [])]);
    }
  }
  return { header, rows, donors: donorOptions(prizes), titles: prizes.length, units: prizes.reduce((n, p) => n + p.units, 0) };
}
