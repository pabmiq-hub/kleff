import {
  CUOTA_CATEGORIA,
  aportacionDeCuota,
  asCuotaEstado,
  cuotaImporte,
  type CuotaEstado,
} from "@/lib/member-dues";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;

export type CuotaRow = {
  id: string;
  socio_id: string;
  anio: number;
  importe: number;
  estado: CuotaEstado;
  motivo_exencion: string | null;
  fecha_pago: string | null;
};

const toRow = (c: Record<string, unknown>): CuotaRow => ({
  id: String(c["id"]),
  socio_id: String(c["socio_id"]),
  anio: Number(c["anio"]),
  importe: Number(c["importe"] ?? 0) || 0,
  estado: asCuotaEstado(c["estado"]),
  motivo_exencion: (c["motivo_exencion"] as string | null) ?? null,
  fecha_pago: (c["fecha_pago"] as string | null) ?? null,
});

/** Cuotas de un año por socio. Las exenciones del año anterior se arrastran. */
export async function loadCuotasAnio(db: Db, anio: number): Promise<Map<string, CuotaRow>> {
  const { data: cuotas, error } = await db.from("cuotas_socios").select("*").eq("anio", anio);
  if (error) throw new Error(error.message);
  const byId = new Map<string, CuotaRow>();
  for (const c of cuotas ?? []) byId.set(c.socio_id, toRow(c));

  const { data: previas } = await db
    .from("cuotas_socios")
    .select("socio_id, motivo_exencion")
    .eq("anio", anio - 1)
    .eq("estado", "exento");
  const nuevos = (previas ?? [])
    .filter((p: { socio_id: string }) => !byId.has(p.socio_id))
    .map((p: { socio_id: string; motivo_exencion: string | null }) => ({
      socio_id: p.socio_id,
      anio,
      importe: 0,
      estado: "exento",
      motivo_exencion: p.motivo_exencion,
    }));
  if (nuevos.length) {
    const { data: insertados } = await db
      .from("cuotas_socios")
      .upsert(nuevos, { onConflict: "socio_id,anio", ignoreDuplicates: true })
      .select("*");
    for (const c of insertados ?? []) byId.set(c.socio_id, toRow(c));
  }
  return byId;
}

async function categoriaCuotasId(db: Db): Promise<string | null> {
  const find = async () => {
    const { data } = await db
      .from("categorias_movimiento")
      .select("id")
      .eq("tipo", "ingreso")
      .ilike("nombre", CUOTA_CATEGORIA)
      .limit(1);
    return (data?.[0]?.id as string | undefined) ?? null;
  };
  const existing = await find();
  if (existing) return existing;
  await db.from("categorias_movimiento").insert({ nombre: CUOTA_CATEGORIA, tipo: "ingreso" });
  return find();
}

/**
 * Guarda el estado de la cuota y deja Finanzas coherente: pagada → una aportación
 * enlazada (se crea si falta); pendiente o exenta → se borra la aportación enlazada.
 */
export async function setMemberDues(
  db: Db,
  input: {
    socio_id: string;
    anio: number;
    estado: CuotaEstado;
    importe?: number | null;
    motivo_exencion?: string | null;
    fecha_pago?: string | null;
  },
): Promise<CuotaRow> {
  const hoy = new Date().toISOString().slice(0, 10);
  const { data: saved, error } = await db
    .from("cuotas_socios")
    .upsert(
      {
        socio_id: input.socio_id,
        anio: input.anio,
        estado: input.estado,
        importe: cuotaImporte(input.estado, input.importe),
        motivo_exencion: input.estado === "exento" ? input.motivo_exencion?.trim() || null : null,
        fecha_pago: input.estado === "pagado" ? (input.fecha_pago ?? hoy) : null,
      },
      { onConflict: "socio_id,anio" },
    )
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  const cuota = toRow(saved);

  if (cuota.estado !== "pagado") {
    const { error: delError } = await db.from("aportaciones").delete().eq("cuota_id", cuota.id);
    if (delError) throw new Error(delError.message);
    return cuota;
  }

  const { data: linked, error: linkError } = await db
    .from("aportaciones")
    .select("id")
    .eq("cuota_id", cuota.id)
    .limit(1);
  if (linkError) throw new Error(linkError.message);
  if (linked?.length) return cuota;

  const { data: socio } = await db
    .from("profiles")
    .select("full_name, username, member_number")
    .eq("id", cuota.socio_id)
    .maybeSingle();
  const aportacion = aportacionDeCuota({
    estado: cuota.estado,
    importe: cuota.importe,
    anio: cuota.anio,
    fecha_pago: cuota.fecha_pago,
    nombre: socio?.full_name || socio?.username || null,
    member_number: socio?.member_number ?? null,
    hoy,
  });
  if (!aportacion) return cuota;
  const { error: insError } = await db.from("aportaciones").insert({
    ...aportacion,
    categoria_id: await categoriaCuotasId(db),
    socio_id: cuota.socio_id,
    cuota_id: cuota.id,
  });
  // 23505: otra petición simultánea ya creó la aportación de esta cuota.
  if (insError && insError.code !== "23505") throw new Error(insError.message);
  return cuota;
}
