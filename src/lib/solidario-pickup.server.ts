// Recordatorio de recogida de premios de Solidario (solo servidor). Escribe únicamente a quien sigue
// teniendo premios sin marcar como entregados en el momento del envío, con el mismo motor de paquetes
// diarios que el correo de cierre: nadie lo recibe dos veces.
import { all } from "./solidario-draw.server";
import { donorOf, runBatches, sendsTable, type BatchStore, type ClosingPerson } from "./solidario-closing.server";
import { CLOSING_BATCH, closingNextAt, madridDay } from "./solidario-closing";
import { pickupAutoAt, pickupBlock, pickupSendAt, pickupStartAt, type PickupPlan } from "./solidario-pickup";
import { localize, solLang, type SolLang } from "./solidario-i18n";
import { boxOf } from "./solidario";

const TABLE = "solidario_pickup_sends";
const EV = "id,title,slug,status,event_date,i18n,pickup_deadline,pickup_send_at,pickup_paused";
export type PickupEvent = PickupPlan & { id: string; title: string; slug: string; status: string; i18n: unknown };
type RawWin = { number: number; title: string; i18n: unknown; box: number | null };
export type PickupWin = { number: number; prize: string; box: number | null };
export type PickupPerson = ClosingPerson & { wins: PickupWin[] };

const ok = <T>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

/** Premios sorteados y aún no entregados de una edición, por persona (correo normalizado). */
export async function pendingPickups(db: any, eventId: string, key?: string): Promise<Map<string, RawWin[]>> {
  const rows = await all<any>(() => {
    let q = db.from("solidario_prize_wins").select("id,unit,solidario_tickets!inner(number,email_key,event_id),solidario_prizes!inner(title,i18n,box_start)")
      .eq("solidario_tickets.event_id", eventId).is("delivered_at", null).order("id");
    if (key) q = q.eq("solidario_tickets.email_key", key);
    return q;
  });
  const out = new Map<string, RawWin[]>();
  for (const w of rows) {
    const k = w.solidario_tickets.email_key as string;
    const list = out.get(k) ?? [];
    list.push({ number: w.solidario_tickets.number, title: w.solidario_prizes.title, i18n: w.solidario_prizes.i18n, box: boxOf(w.solidario_prizes.box_start ?? null, w.unit) });
    out.set(k, list);
  }
  for (const list of out.values()) list.sort((a, b) => a.number - b.number);
  return out;
}
const inLang = (wins: RawWin[], lang: SolLang): PickupWin[] => wins.map((w) => ({ number: w.number, box: w.box, prize: localize({ title: w.title }, w.i18n, lang, ["title"]).title }));

export function pickupStore(db: any, now: Date): BatchStore<PickupEvent, PickupPerson> {
  const { enrollKeys, requeue: _r, ...table } = sendsTable(db, TABLE);
  const closing = sendsTable(db, "solidario_closing_sends");
  return {
    ...table,
    // El correo de cierre del mismo día gasta del mismo cupo: entre los dos no se pasa del límite diario.
    usedOn: async (eventId, day) => (await table.usedOn(eventId, day)) + (await closing.usedOn(eventId, day)),
    async events(eventId) {
      let q = db.from("solidario_events").select(EV).neq("status", "draft").eq("pickup_paused", false).order("event_date", { ascending: false }).limit(50);
      if (eventId) q = q.eq("id", eventId);
      return ok(await q) ?? [];
    },
    startAt: (ev) => pickupStartAt(ev, now),
    async enroll(ev) { await enrollKeys(ev.id, [...(await pendingPickups(db, ev.id)).keys()]); },
    // Quien ya lo ha recogido todo entre tanto no recibe nada (la fila queda como «skipped»).
    async person(ev, key) {
      const wins = (await pendingPickups(db, ev.id, key)).get(key);
      if (!wins?.length) return null;
      const who = await donorOf(db, ev.id, key);
      return who ? { ...who, wins: inLang(wins, who.lang) } : null;
    },
  };
}

/** Envía lo que toca ahora, de todas las ediciones o solo de una. */
export async function dispatchPickup(db: any, eventId?: string, now = new Date()) {
  const { sendPickupEmail } = await import("./solidario-email.server");
  return runBatches(pickupStore(db, now), (ev, p) => sendPickupEmail(localize({ title: ev.title, slug: ev.slug }, ev.i18n, p.lang, ["title"]), p, ev.pickup_deadline), now, eventId);
}

export async function pickupEvent(db: any, id: string): Promise<PickupEvent> {
  const ev = ok(await db.from("solidario_events").select(EV).eq("id", id).maybeSingle()) as PickupEvent | null;
  if (!ev) throw new Error("Esta edición ya no existe.");
  return ev;
}

/** Estado para el panel: programación, recuentos y la lista exacta de personas a las que se escribirá. */
export async function pickupState(db: any, id: string) {
  const ev = await pickupEvent(db, id);
  const now = new Date(), today = madridDay(now);
  const [wins, rows, dons] = await Promise.all([
    pendingPickups(db, id),
    all<{ email_key: string; status: string; batch_day: string | null; claimed_at: string | null }>(() => db.from(TABLE).select("email_key,status,batch_day,claimed_at").eq("event_id", id).order("id")),
    all<{ email_key: string; nickname: string; email: string; language: string; confirmed_at: string | null }>(() => db.from("solidario_donations").select("email_key,nickname,email,language,confirmed_at").eq("event_id", id).eq("status", "confirmed").order("id")),
  ]);
  const who = new Map<string, (typeof dons)[number]>();
  for (const d of dons) { const c = who.get(d.email_key); if (!c || (d.confirmed_at ?? "") > (c.confirmed_at ?? "")) who.set(d.email_key, d); }
  const byKey = new Map(rows.map((r) => [r.email_key, r]));
  const people = [...wins.entries()].map(([key, list]) => {
    const d = who.get(key);
    const lang = solLang(d?.language);
    return { nickname: d?.nickname ?? "—", email: d?.email ?? key, lang, status: byKey.get(key)?.status ?? "pending", wins: inLang(list, lang) };
  }).sort((a, b) => a.nickname.localeCompare(b.nickname, "es"));
  const waiting = people.filter((p) => p.status === "pending").length;
  const at = pickupSendAt(ev);
  const block = pickupBlock(ev, now);
  const usedToday = rows.filter((r) => r.batch_day === today).length;
  return {
    eventDate: ev.event_date, deadline: ev.pickup_deadline, customAt: ev.pickup_send_at, paused: ev.pickup_paused,
    autoAt: ev.event_date ? pickupAutoAt(new Date(ev.event_date)).toISOString() : null,
    sendAt: at?.toISOString() ?? null, block, batch: CLOSING_BATCH,
    people, waiting,
    prizes: people.reduce((n, p) => n + p.wins.length, 0),
    sent: rows.filter((r) => r.status === "sent").length,
    failed: rows.filter((r) => r.status === "failed").length,
    stuck: rows.filter((r) => r.status === "sending" && (!r.claimed_at || now.getTime() - new Date(r.claimed_at).getTime() > 3600_000)).length,
    nextAt: block === "early" ? at!.toISOString() : block ? null : closingNextAt({ now, startedAt: at, usedToday, pending: waiting })?.toISOString() ?? null,
  };
}

export const pickupRequeue = (db: any, eventId: string) => sendsTable(db, TABLE).requeue(eventId);
