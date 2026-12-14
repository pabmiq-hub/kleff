import { describe, expect, it } from "vitest";
import { ivaTrimestre, saldoDisponible } from "./finanzas";

describe("saldo disponible", () => {
  it("suma aportaciones y bases cobradas; resta gastos y bases de facturas recibidas pagadas", () => {
    const s = saldoDisponible({
      aportaciones: [{ importe: 500 }],
      gastos: [{ importe: 80 }],
      emitidas: [
        { estado: "cobrada", base_imponible: 1000 },
        { estado: "pendiente", base_imponible: 7000 },
      ],
      recibidas: [
        { estado: "pagada", base_imponible: 200 },
        { estado: "pendiente", base_imponible: 900 },
      ],
    });
    expect(s.ingresos).toBe(1500);
    expect(s.gastos).toBe(280);
    expect(s.saldo).toBe(1220);
  });
});

describe("IVA del trimestre", () => {
  it("es el repercutido menos el soportado, aunque las facturas no estén cobradas ni pagadas", () => {
    const r = ivaTrimestre(
      "Q4",
      [
        { fecha_emision: "2026-11-05", base_imponible: 1000, importe_iva: 210 },
        { fecha_emision: "2026-05-01", base_imponible: 450, importe_iva: 94.5 },
      ],
      [
        { fecha_emision: "2026-10-20", base_imponible: 200, importe_iva: 42 },
        { fecha_emision: "2026-02-01", base_imponible: 100, importe_iva: 21 },
      ],
    );
    expect(r).toEqual({ base: 1000, repercutido: 210, soportado: 42, previsto: 168 });
  });

  it("queda en negativo (a compensar) si se soporta más IVA del que se repercute", () => {
    expect(ivaTrimestre("Q1", [], [{ fecha_emision: "2026-02-01", base_imponible: 100, importe_iva: 21 }]).previsto).toBe(-21);
  });
});
