/**
 * Reglas de la cuota de socio, compartidas por Socios y Finanzas → Cuotas:
 * una cuota pagada genera una aportación en Finanzas; pendiente o exenta, ninguna.
 */
export type CuotaEstado = "pendiente" | "pagado" | "exento";

/** Cuota anual por defecto (€) cuando se marca pagada sin importe. */
export const CUOTA_ANUAL = 25;
/** Categoría de ingreso donde se apuntan las cuotas cobradas. */
export const CUOTA_CATEGORIA = "Cuotas de socios";

export const CUOTA_LABELS: Record<CuotaEstado, string> = {
  pagado: "Pagada",
  pendiente: "Pendiente",
  exento: "Exenta",
};

export const asCuotaEstado = (v: unknown): CuotaEstado =>
  v === "pagado" || v === "exento" ? v : "pendiente";

/** Importe que se guarda en la cuota: una exenta no cobra, una pagada nunca queda a 0. */
export function cuotaImporte(estado: CuotaEstado, importe?: number | null): number {
  const n = Number(importe ?? 0) || 0;
  if (estado === "exento") return 0;
  if (estado === "pagado") return n > 0 ? n : CUOTA_ANUAL;
  return n > 0 ? n : 0;
}

/** Año de cuota vigente, según el calendario de Madrid. */
export function cuotaYear(now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric" }).format(now),
  );
}

export type CuotaAportacion = { importe: number; fecha: string; concepto: string };

/** Aportación que corresponde a una cuota, o null si no debe existir ninguna. */
export function aportacionDeCuota(c: {
  estado: CuotaEstado;
  importe?: number | null;
  anio: number;
  fecha_pago?: string | null;
  nombre?: string | null;
  member_number?: number | null;
  hoy?: string;
}): CuotaAportacion | null {
  if (c.estado !== "pagado") return null;
  const quien = [
    c.member_number != null ? `K-${String(c.member_number).padStart(4, "0")}` : null,
    c.nombre?.trim() || null,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    importe: cuotaImporte("pagado", c.importe),
    fecha: c.fecha_pago || c.hoy || new Date().toISOString().slice(0, 10),
    concepto: `Cuota de socio ${c.anio}${quien ? ` · ${quien}` : ""}`,
  };
}
