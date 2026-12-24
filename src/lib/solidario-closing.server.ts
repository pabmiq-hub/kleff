// Correo de cierre de Solidario (solo servidor): apunta a cada persona con aportación validada y envía
// como máximo CLOSING_BATCH al día. Cada fila se reserva justo antes de su envío, así un proceso
// cortado o dos procesos a la vez nunca repiten un correo.
import { all } from "./solidario-draw.server";
import { closingQuota, madridDay } from "./solidario-closing";
import { EVENT_TEXT_FIELDS, localize, solLang, type SolLang } from "./solidario-i18n";

export type ClosingEvent = { id: string; title: string; closing_message: string; closing_started_at: string | null; i18n: unknown };
export type ClosingPerson = { nickname: string; email: string; lang: SolLang };
export type ClosingStore = {
  events(eventId?: string): Promise<ClosingEvent[]>;
  enroll(eventId: string): Promise<void>;
  usedOn(eventId: string, day: string): Promise<number>;
  pending(eventId: string, limit: number): Promise<{ id: string; email_key: string; attempts: number }[]>;
  claim(id: string, day: string, attempts: number): Promise<boolean>;
  finish(id: string, status: "sent" | "pending" | "failed" | "skipped"): Promise<void>;
  person(eventId: string, key: string): Promise<ClosingPerson | null>;
};
export type ClosingSend = (ev: { title: string; closing_message: string }, p: ClosingPerson) => Promise<boolean>;
const MAX_ATTEMPTS = 3;

export async function runClosing(store: ClosingStore, send: ClosingSend, now = new Date(), eventId?: string) {
  const out = { events: 0, sent: 0, failed: 0 };
  const day = madridDay(now);
  for (const ev of await store.events(eventId)) {
    if (!ev.closing_started_at) continue;
    out.events++;
    await store.enroll(ev.id);
    const quota = closingQuota({ now, startedAt: new Date(ev.closing_started_at), usedToday: await store.usedOn(ev.id, day) });
    if (quota <= 0) continue;
    for (const row of await store.pending(ev.id, quota)) {
      const attempts = row.attempts + 1;
      if (!(await store.claim(row.id, day, attempts))) continue;
      const who = await store.person(ev.id, row.email_key);
      if (!who) { await store.finish(row.id, "skipped"); continue; }
      let ok = false;
      try { ok = await send(localize(ev, ev.i18n, who.lang, EVENT_TEXT_FIELDS), who); } catch (e) { console.error("[solidario-closing]", e); }
      await store.finish(row.id, ok ? "sent" : attempts >= MAX_ATTEMPTS ? "failed" : "pending");
      if (ok) out.sent++; else out.failed++;
    }
  }
  return out;
}

const ok = <T>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

export function closingStore(db: any): ClosingStore {
  const T = () => db.from("solidario_closing_sends");
  return {
    async events(eventId) {
      let q = db.from("solidario_events").select("id,title,closing_message,closing_started_at,i18n").not("closing_started_at", "is", null).limit(50);
      if (eventId) q = q.eq("id", eventId);
      return ok(await q) ?? [];
    },
    async enroll(eventId) {
      const dons = await all<{ email_key: string }>(() => db.from("solidario_donations").select("email_key").eq("event_id", eventId).eq("status", "confirmed").order("id"));
      const keys = [...new Set(dons.map((d) => d.email_key).filter(Boolean))];
      for (let i = 0; i < keys.length; i += 200)
        ok(await T().upsert(keys.slice(i, i + 200).map((email_key) => ({ event_id: eventId, email_key })), { onConflict: "event_id,email_key", ignoreDuplicates: true }));
    },
    async usedOn(eventId, day) {
      const r = await T().select("id", { count: "exact", head: true }).eq("event_id", eventId).eq("batch_day", day);
      if (r.error) throw new Error(r.error.message);
      return r.count ?? 0;
    },
    async pending(eventId, limit) {
      return ok(await T().select("id,email_key,attempts").eq("event_id", eventId).eq("status", "pending").order("created_at").order("id").limit(limit)) ?? [];
    },
    async claim(id, day, attempts) {
      const rows = ok(await T().update({ status: "sending", batch_day: day, attempts, claimed_at: new Date().toISOString() }).eq("id", id).eq("status", "pending").select("id")) as unknown[] | null;
      return !!rows?.length;
    },
    async finish(id, status) {
      ok(await T().update({ status, ...(status === "sent" ? { sent_at: new Date().toISOString() } : {}) }).eq("id", id));
    },
    async person(eventId, key) {
      const rows = ok(await db.from("solidario_donations").select("nickname,email,language").eq("event_id", eventId).eq("email_key", key).eq("status", "confirmed").order("confirmed_at", { ascending: false }).limit(1)) as any[] | null;
      const d = rows?.[0];
      return d ? { nickname: d.nickname, email: d.email, lang: solLang(d.language) } : null;
    },
  };
}

/** Envía lo que toca ahora, de todas las ediciones activadas o solo de una. */
export async function dispatchClosing(db: any, eventId?: string) {
  const { sendClosingEmail } = await import("./solidario-email.server");
  return runClosing(closingStore(db), sendClosingEmail, new Date(), eventId);
}
