import { describe, expect, it } from "vitest";
import { CLOSING_BATCH, closingNextAt, closingQuota, madridDay } from "./solidario-closing";
import { runClosing, type ClosingStore } from "./solidario-closing.server";
import { closingEmail } from "./solidario-email.server";
import { GOOGLE_REVIEW_URL } from "./registrations-thanks";

const started = new Date("2026-12-24T12:30:00Z"); // 13:30 en Madrid

function memory(people: number) {
  const rows = Array.from({ length: people }, (_, i) => ({ id: `r${i}`, email_key: `p${i}@x.es`, status: "pending", attempts: 0, batch_day: null as string | null }));
  const mails: string[] = [];
  const store: ClosingStore = {
    events: async () => [{ id: "e", title: "X-Mas", closing_message: "Felices fiestas", closing_started_at: started.toISOString(), i18n: { en: { closing_message: "Happy holidays" } } }],
    enroll: async () => {},
    usedOn: async (_e, day) => rows.filter((r) => r.batch_day === day).length,
    pending: async (_e, limit) => rows.filter((r) => r.status === "pending").slice(0, limit),
    claim: async (id, day, attempts) => { const r = rows.find((x) => x.id === id)!; if (r.status !== "pending") return false; Object.assign(r, { status: "sending", batch_day: day, attempts }); return true; },
    finish: async (id, status) => { rows.find((x) => x.id === id)!.status = status; },
    person: async (_e, key) => ({ nickname: key, email: key, lang: key === "p0@x.es" ? "en" : "es" }),
  };
  return { rows, mails, store };
}

describe("correo de cierre de Solidario", () => {
  it("permite 80 el día de la activación y, después, solo desde las 12:00 de Madrid", () => {
    expect(CLOSING_BATCH).toBe(80);
    expect(closingQuota({ now: started, startedAt: started, usedToday: 0 })).toBe(80);
    expect(closingQuota({ now: started, startedAt: started, usedToday: 80 })).toBe(0);
    expect(closingQuota({ now: new Date("2026-12-25T10:59:00Z"), startedAt: started, usedToday: 0 })).toBe(0); // 11:59
    expect(closingQuota({ now: new Date("2026-12-25T11:05:00Z"), startedAt: started, usedToday: 0 })).toBe(80); // 12:05
    expect(closingQuota({ now: started, startedAt: null, usedToday: 0 })).toBe(0);
  });

  it("anuncia el siguiente paquete a las 12:00 del día siguiente", () => {
    expect(closingNextAt({ now: started, startedAt: started, usedToday: 80, pending: 52 })?.toISOString()).toBe("2026-12-25T11:00:00.000Z");
    expect(closingNextAt({ now: new Date("2026-12-25T08:00:00Z"), startedAt: started, usedToday: 0, pending: 52 })?.toISOString()).toBe("2026-12-25T11:00:00.000Z");
    expect(closingNextAt({ now: started, startedAt: started, usedToday: 80, pending: 0 })).toBeNull();
    expect(madridDay(new Date("2026-12-24T23:30:00Z"))).toBe("2026-12-25");
  });

  it("reparte 132 personas en 80 hoy y 52 mañana, sin repetir a nadie", async () => {
    const m = memory(132);
    const send = async (ev: { closing_message: string }, p: { email: string }) => { m.mails.push(`${p.email}|${ev.closing_message}`); return true; };
    expect((await runClosing(m.store, send, started)).sent).toBe(80);
    expect((await runClosing(m.store, send, new Date("2026-12-24T18:05:00Z"))).sent).toBe(0);
    expect((await runClosing(m.store, send, new Date("2026-12-25T09:05:00Z"))).sent).toBe(0);
    expect((await runClosing(m.store, send, new Date("2026-12-25T11:05:00Z"))).sent).toBe(52);
    expect((await runClosing(m.store, send, new Date("2026-12-26T11:05:00Z"))).sent).toBe(0);
    expect(new Set(m.mails.map((x) => x.split("|")[0])).size).toBe(132);
    expect(m.mails).toHaveLength(132);
    expect(m.mails[0]).toBe("p0@x.es|Happy holidays");
    expect(m.mails[1]).toBe("p1@x.es|Felices fiestas");
  });

  it("un envío fallido gasta cupo de hoy y se reintenta otro día, hasta tres veces", async () => {
    const m = memory(1);
    const fail = async () => false;
    expect(await runClosing(m.store, fail, started)).toMatchObject({ sent: 0, failed: 1 });
    expect(m.rows[0]).toMatchObject({ status: "pending", attempts: 1 });
    await runClosing(m.store, fail, new Date("2026-12-25T11:05:00Z"));
    await runClosing(m.store, fail, new Date("2026-12-26T11:05:00Z"));
    expect(m.rows[0]).toMatchObject({ status: "failed", attempts: 3 });
  });

  it("no envía una fila que otro proceso ya ha reservado", async () => {
    const m = memory(2);
    const claim = m.store.claim;
    m.store.claim = async (id, day, attempts) => (id === "r0" ? false : claim(id, day, attempts));
    expect((await runClosing(m.store, async () => true, started)).sent).toBe(1);
  });

  it("el correo lleva el agradecimiento, el saludo de la edición y el enlace de reseñas de Google", () => {
    const es = closingEmail({ title: "X-Mas <Night>", closing_message: "Te deseamos unas **felices fiestas**." }, { nickname: "Ana", lang: "es" });
    expect(es.html).toContain("Gracias por tu aportación a la rifa solidaria <strong>X-Mas &lt;Night&gt;</strong>.");
    expect(es.html).toContain("<strong>felices fiestas</strong>");
    expect(es.html).toContain(GOOGLE_REVIEW_URL);
    expect(es.html).toContain("5 ⭐ en Google");
    const en = closingEmail({ title: "X-Mas", closing_message: "" }, { nickname: "Ann", lang: "en" });
    expect(en.html).toContain('<html lang="en">');
    expect(en.html).toContain("See you very soon.");
    expect(en.subject).toBe("Thank you for your contribution to X-Mas ⭐");
  });
});
