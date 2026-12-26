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

/** Almacén de un envío por paquetes: una fila por persona y edición, reservada justo antes de enviar. */
export type BatchStore<E extends { id: string }, P> = Pick<ClosingStore, "usedOn" | "pending" | "claim" | "finish"> & {
  events(eventId?: string): Promise<E[]>;
  /** Desde cuándo cuenta el cupo diario; null si esta edición no envía ahora. */
  startAt(ev: E): Date | null;
  enroll(ev: E): Promise<void>;
  person(ev: E, key: string): Promise<P | null>;
};

/** Motor común de los correos por paquetes diarios (cierre y recogida de premios). */
export async function runBatches<E extends { id: string }, P>(store: BatchStore<E, P>, send: (ev: E, p: P) => Promise<boolean>, now = new Date(), eventId?: string) {
  const out = { events: 0, sent: 0, failed: 0 };
  const day = madridDay(now);
  for (const ev of await store.events(eventId)) {
    const startedAt = store.startAt(ev);
    if (!startedAt) continue;
    out.events++;
    await store.enroll(ev);
    const quota = closingQuota({ now, startedAt, usedToday: await store.usedOn(ev.id, day) });
    if (quota <= 0) continue;
    for (const row of await store.pending(ev.id, quota)) {
      const attempts = row.attempts + 1;
      if (!(await store.claim(row.id, day, attempts))) continue;
      const who = await store.person(ev, row.email_key);
      if (!who) { await store.finish(row.id, "skipped"); continue; }
      let ok = false;
      try { ok = await send(ev, who); } catch (e) { console.error("[solidario-batch]", e); }
      await store.finish(row.id, ok ? "sent" : attempts >= MAX_ATTEMPTS ? "failed" : "pending");
      if (ok) out.sent++; else out.failed++;
    }
  }
  return out;
}

export function runClosing(store: ClosingStore, send: ClosingSend, now = new Date(), eventId?: string) {
  return runBatches<ClosingEvent, ClosingPerson>({
    ...store,
    startAt: (ev) => (ev.closing_started_at ? new Date(ev.closing_started_at) : null),
    enroll: (ev) => store.enroll(ev.id),
    person: (ev, key) => store.person(ev.id, key),
  }, (ev, who) => send(localize(ev, ev.i18n, who.lang, EVENT_TEXT_FIELDS), who), now, eventId);
}

const ok = <T>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

/** Operaciones sobre una tabla de envíos (misma forma para cierre y recogida). */
export function sendsTable(db: any, table: string) {
  const T = () => db.from(table);
  return {
    async enrollKeys(eventId: string, keys: string[]) {
      for (let i = 0; i < keys.length; i += 200)
        ok(await T().upsert(keys.slice(i, i + 200).map((email_key) => ({ event_id: eventId, email_key })), { onConflict: "event_id,email_key", ignoreDuplicates: true }));
    },
    async usedOn(eventId: string, day: string) {
      const r = await T().select("id", { count: "exact", head: true }).eq("event_id", eventId).eq("batch_day", day);
      if (r.error) throw new Error(r.error.message);
      return (r.count as number | null) ?? 0;
    },
    async pending(eventId: string, limit: number): Promise<{ id: string; email_key: string; attempts: number }[]> {
      return ok(await T().select("id,email_key,attempts").eq("event_id", eventId).eq("status", "pending").order("created_at").order("id").limit(limit)) ?? [];
    },
    async claim(id: string, day: string, attempts: number) {
      const rows = ok(await T().update({ status: "sending", batch_day: day, attempts, claimed_at: new Date().toISOString() }).eq("id", id).eq("status", "pending").select("id")) as unknown[] | null;
      return !!rows?.length;
    },
    async finish(id: string, status: "sent" | "pending" | "failed" | "skipped") {
      ok(await T().update({ status, ...(status === "sent" ? { sent_at: new Date().toISOString() } : {}) }).eq("id", id));
    },
    /** Devuelve a la cola los fallidos y los que se quedaron a medias hace más de una hora. */
    async requeue(eventId: string) {
      const a = ok(await T().update({ status: "pending", attempts: 0 }).eq("event_id", eventId).eq("status", "failed").select("id")) as unknown[] | null;
      const b = ok(await T().update({ status: "pending" }).eq("event_id", eventId).eq("status", "sending").lt("claimed_at", new Date(Date.now() - 3600_000).toISOString()).select("id")) as unknown[] | null;
      return (a?.length ?? 0) + (b?.length ?? 0);
    },
  };
}

/** Última aportación validada de una persona: su pseudónimo, correo e idioma. */
export async function donorOf(db: any, eventId: string, key: string): Promise<ClosingPerson | null> {
  const rows = ok(await db.from("solidario_donations").select("nickname,email,language").eq("event_id", eventId).eq("email_key", key).eq("status", "confirmed").order("confirmed_at", { ascending: false }).limit(1)) as any[] | null;
  const d = rows?.[0];
  return d ? { nickname: d.nickname, email: d.email, lang: solLang(d.language) } : null;
}

export function closingStore(db: any): ClosingStore {
  const { enrollKeys, requeue: _r, ...table } = sendsTable(db, "solidario_closing_sends");
  return {
    ...table,
    async events(eventId) {
      let q = db.from("solidario_events").select("id,title,closing_message,closing_started_at,i18n").not("closing_started_at", "is", null).limit(50);
      if (eventId) q = q.eq("id", eventId);
      return ok(await q) ?? [];
    },
    async enroll(eventId) {
      const dons = await all<{ email_key: string }>(() => db.from("solidario_donations").select("email_key").eq("event_id", eventId).eq("status", "confirmed").order("id"));
      await enrollKeys(eventId, [...new Set(dons.map((d) => d.email_key).filter(Boolean))]);
    },
    person: (eventId, key) => donorOf(db, eventId, key),
  };
}

/** Envía lo que toca ahora, de todas las ediciones activadas o solo de una. */
export async function dispatchClosing(db: any, eventId?: string) {
  const { sendClosingEmail } = await import("./solidario-email.server");
  return runClosing(closingStore(db), sendClosingEmail, new Date(), eventId);
}
