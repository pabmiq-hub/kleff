import { describe, expect, it } from "vitest";
import { pickupAutoAt, pickupBlock, pickupSendAt, pickupStartAt, type PickupPlan } from "./solidario-pickup";
import { runBatches, type BatchStore } from "./solidario-closing.server";
import { pickupEmail } from "./solidario-email.server";

const plan = (o: Partial<PickupPlan> = {}): PickupPlan => ({ event_date: "2026-12-23T18:00:00Z", pickup_send_at: null, pickup_paused: false, pickup_deadline: "2027-01-31", ...o });

describe("recordatorio de recogida de premios de Solidario", () => {
  it("sale 3 días después del evento a las 12:00 de Madrid, salvo que se fije otro momento", () => {
    expect(pickupAutoAt(new Date("2026-12-23T18:00:00Z")).toISOString()).toBe("2026-12-26T11:00:00.000Z");
    expect(pickupAutoAt(new Date("2026-07-10T17:00:00Z")).toISOString()).toBe("2026-07-13T10:00:00.000Z");
    expect(pickupSendAt(plan())?.toISOString()).toBe("2026-12-26T11:00:00.000Z");
    // Lunes 28 de diciembre a las 9:00 de Madrid.
    expect(pickupSendAt(plan({ pickup_send_at: "2026-12-28T08:00:00Z" }))?.toISOString()).toBe("2026-12-28T08:00:00.000Z");
    expect(pickupSendAt(plan({ event_date: null }))).toBeNull();
  });

  it("no envía antes de hora, en pausa, pasado el plazo ni con semanas de retraso", () => {
    const monday = plan({ pickup_send_at: "2026-12-28T08:00:00Z" });
    expect(pickupBlock(monday, new Date("2026-12-28T07:05:00Z"))).toBe("early");
    expect(pickupBlock(monday, new Date("2026-12-28T08:05:00Z"))).toBeNull();
    expect(pickupStartAt(monday, new Date("2026-12-28T08:05:00Z"))?.toISOString()).toBe("2026-12-28T08:00:00.000Z");
    expect(pickupBlock({ ...monday, pickup_paused: true }, new Date("2026-12-28T08:05:00Z"))).toBe("paused");
    expect(pickupBlock(plan({ pickup_deadline: "2026-12-27" }), new Date("2026-12-28T12:00:00Z"))).toBe("deadline");
    expect(pickupBlock(plan({ pickup_deadline: null }), new Date("2027-02-01T12:00:00Z"))).toBe("expired");
    expect(pickupBlock(plan({ event_date: null }), new Date())).toBe("undated");
  });

  it("solo escribe a quien sigue teniendo premios pendientes y nunca dos veces", async () => {
    const rows = ["ana", "luis"].map((k, i) => ({ id: `r${i}`, email_key: k, status: "pending", attempts: 0, batch_day: null as string | null }));
    const mails: string[] = [];
    const store: BatchStore<{ id: string }, { email: string }> = {
      events: async () => [{ id: "e" }],
      startAt: () => new Date("2026-12-28T08:00:00Z"),
      enroll: async () => {},
      usedOn: async (_e, day) => rows.filter((r) => r.batch_day === day).length,
      pending: async (_e, limit) => rows.filter((r) => r.status === "pending").slice(0, limit),
      claim: async (id, day, attempts) => { const r = rows.find((x) => x.id === id)!; if (r.status !== "pending") return false; Object.assign(r, { status: "sending", batch_day: day, attempts }); return true; },
      finish: async (id, status) => { rows.find((x) => x.id === id)!.status = status; },
      // Luis ya ha recogido todo: no hay nada que recordarle.
      person: async (_ev, key) => (key === "luis" ? null : { email: key }),
    };
    const send = async (_ev: { id: string }, p: { email: string }) => { mails.push(p.email); return true; };
    expect(await runBatches(store, send, new Date("2026-12-28T08:05:00Z"))).toMatchObject({ sent: 1, failed: 0 });
    expect(await runBatches(store, send, new Date("2026-12-29T11:05:00Z"))).toMatchObject({ sent: 0 });
    expect(mails).toEqual(["ana"]);
    expect(rows.map((r) => r.status)).toEqual(["sent", "skipped"]);
  });

  it("el correo lista los premios pendientes con número y caja, el plazo, cómo recogerlos, la consulta privada y el calendario", () => {
    const m = pickupEmail({ title: "X-Mas <Night>", slug: "x-mas" }, { nickname: "Ana", lang: "es", wins: [{ number: 42, prize: "Catan", box: 12 }, { number: 108, prize: "Dixit", box: null }] }, "2027-01-31");
    expect(m.subject).toBe("Tienes 2 premios pendientes por recoger · X-Mas <Night>");
    expect(m.html).toContain("<strong>#042</strong> · Catan · <strong>Caja 12</strong>");
    expect(m.html).toContain("<strong>#108</strong> · Dixit</div>");
    expect(m.html).toContain("hasta el <strong>31 de enero de 2027</strong>");
    expect(m.html).toContain("en cualquier noche de juegos o evento de KLEFF");
    expect(m.html).toContain("consulta con los organizadores");
    expect(m.html).toContain("https://kleff.es/solidario/x-mas/consulta");
    expect(m.html).toContain("https://kleff.es/actividades");
    const en = pickupEmail({ title: "X-Mas", slug: "x-mas" }, { nickname: "Ann", lang: "en", wins: [{ number: 7, prize: "Azul", box: null }] }, null);
    expect(en.subject).toBe("You have a prize waiting to be collected · X-Mas");
    expect(en.html).toContain("https://kleff.es/en/solidario/x-mas/consulta");
    expect(en.html).not.toContain("Collection deadline");
  });
});
