import { describe, expect, it } from "vitest";
import { aportacionDeCuota, cuotaImporte, cuotaYear } from "./member-dues";

describe("cuota de socio y aportación en Finanzas", () => {
  it("una cuota pagada genera una aportación de 25 € por defecto", () => {
    expect(
      aportacionDeCuota({ estado: "pagado", anio: 2026, nombre: "Laura Casalderrey", member_number: 12, hoy: "2026-12-31" }),
    ).toEqual({ importe: 25, fecha: "2026-12-31", concepto: "Cuota de socio 2026 · K-0012 Laura Casalderrey" });
  });

  it("respeta el importe y la fecha de pago indicados", () => {
    const a = aportacionDeCuota({ estado: "pagado", anio: 2027, importe: 20, fecha_pago: "2027-01-10" });
    expect(a).toEqual({ importe: 20, fecha: "2027-01-10", concepto: "Cuota de socio 2027" });
  });

  it("una cuota pendiente o exenta no genera aportación", () => {
    expect(aportacionDeCuota({ estado: "pendiente", anio: 2026, importe: 25 })).toBeNull();
    expect(aportacionDeCuota({ estado: "exento", anio: 2026, importe: 25 })).toBeNull();
  });

  it("una exenta guarda importe 0", () => {
    expect(cuotaImporte("exento", 25)).toBe(0);
    expect(cuotaImporte("pagado", 0)).toBe(25);
  });

  it("el año de cuota sigue el calendario de Madrid", () => {
    expect(cuotaYear(new Date("2026-12-31T23:30:00Z"))).toBe(2027);
    expect(cuotaYear(new Date("2026-12-31T11:00:00Z"))).toBe(2026);
  });
});
