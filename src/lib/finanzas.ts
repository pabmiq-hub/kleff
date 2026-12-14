/**
 * Reglas contables de Finanzas, compartidas por el resumen y los impuestos.
 * - El saldo solo mueve bases imponibles: el IVA nunca entra ni sale del saldo.
 * - El IVA del trimestre es repercutido (emitidas) menos soportado (recibidas),
 *   por fecha de emisión y con independencia de si están cobradas o pagadas.
 */
const n = (v: unknown) => Number(v ?? 0) || 0;
export const r2 = (v: number) => Math.round(v * 100) / 100;

export type Trimestre = "Q1" | "Q2" | "Q3" | "Q4";
export const quarterOf = (iso: string): Trimestre =>
  `Q${Math.floor(new Date(iso).getUTCMonth() / 3) + 1}` as Trimestre;

type Importe = { importe: number | string };
type FacturaBase = { estado: string; base_imponible: number | string };
type FacturaIva = { fecha_emision: string; base_imponible: number | string; importe_iva: number | string };

/** Base que una factura emitida suma al saldo: solo si está cobrada. */
export const ingresoEmitida = (f: FacturaBase) => (f.estado === "cobrada" ? n(f.base_imponible) : 0);
/** Base que una factura recibida resta del saldo: solo si está pagada. */
export const gastoRecibida = (f: FacturaBase) => (f.estado === "pagada" ? n(f.base_imponible) : 0);

export function saldoDisponible(input: {
  aportaciones: Importe[];
  gastos: Importe[];
  emitidas: FacturaBase[];
  recibidas: FacturaBase[];
}) {
  const ingresos =
    input.aportaciones.reduce((s, a) => s + n(a.importe), 0) +
    input.emitidas.reduce((s, f) => s + ingresoEmitida(f), 0);
  const gastosSinFactura = input.gastos.reduce((s, g) => s + n(g.importe), 0);
  const facturasPagadas = input.recibidas.reduce((s, f) => s + gastoRecibida(f), 0);
  const gastos = gastosSinFactura + facturasPagadas;
  return {
    ingresos: r2(ingresos),
    gastos: r2(gastos),
    gastosSinFactura: r2(gastosSinFactura),
    facturasPagadas: r2(facturasPagadas),
    saldo: r2(ingresos - gastos),
  };
}

/** IVA de un trimestre: repercutido − soportado. Negativo = a compensar. */
export function ivaTrimestre(q: Trimestre, emitidas: FacturaIva[], recibidas: FacturaIva[]) {
  const em = emitidas.filter((f) => quarterOf(f.fecha_emision) === q);
  const re = recibidas.filter((f) => quarterOf(f.fecha_emision) === q);
  const repercutido = em.reduce((s, f) => s + n(f.importe_iva), 0);
  const soportado = re.reduce((s, f) => s + n(f.importe_iva), 0);
  return {
    base: r2(em.reduce((s, f) => s + n(f.base_imponible), 0)),
    repercutido: r2(repercutido),
    soportado: r2(soportado),
    previsto: r2(repercutido - soportado),
  };
}
