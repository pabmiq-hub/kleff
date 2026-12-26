import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { normalizeRetoSlug, retoSlugSchema } from "./retos";
import { boxClash, boxLabel, boxOf, BOX_MAX, emailKey, eventMethods, lookupNumbers, lookupPerson, nextUnit, numberInOrder, paymentMethod, PAYMENT_METHODS, pickIndex, sortAZ, type PaymentMethod } from "./solidario";
import { cleanTranslations, DEFAULT_EVENT_TEXTS, EVENT_TEXT_FIELDS, localize, PRIZE_TEXT_FIELDS, solCopy, solLang, SOL_LANGS, type SolLang, type Translations } from "./solidario-i18n";

async function admin(context: { supabase: any; userId: string }) {
  const { data: role, error } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "super_admin").maybeSingle();
  if (error || !role) throw new Error("Esta zona es solo para administradores.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}
async function pub() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}
function check<T = any>(r: { data: T; error: any }): T {
  if (r.error) throw new Error(r.error.code === "23505" ? "Ese enlace ya está en uso." : r.error.code === "23P01" ? "Ese número de caja ya lo tiene otro premio." : r.error.message);
  return r.data;
}
const uuid = z.string().uuid();
const amountS = z.number().positive().max(100000).transform((n) => Math.round(n * 100) / 100);
const nickS = z.string().trim().min(2, "Escribe un pseudónimo.").max(40);
const emailS = z.string().trim().email("Revisa el correo electrónico.").max(200);
const EV_COLS = "id,title,slug,event_date,location,cover_url,description,payment_info,legal_info,prizes_intro,status,euros_per_ticket,bonus_enabled,bonus_every,bonus_tickets,results_published,more_prizes_coming,payment_methods,i18n,closing_message,closing_started_at";

type EventRow = {
  id: string; title: string; slug: string; event_date: string | null; location: string | null; cover_url: string | null;
  description: string; payment_info: string; legal_info: string; prizes_intro: string; status: "draft" | "open" | "closed";
  euros_per_ticket: number; bonus_enabled: boolean; bonus_every: number; bonus_tickets: number; results_published: boolean; more_prizes_coming: boolean; payment_methods: PaymentMethod[]; i18n: Translations; closing_message: string; closing_started_at: string | null;
};
const toEvent = (r: any): EventRow => ({ ...r, euros_per_ticket: Number(r.euros_per_ticket), bonus_every: Number(r.bonus_every), payment_methods: eventMethods(r.payment_methods), i18n: cleanTranslations(r.i18n, EVENT_TEXT_FIELDS) });
/** La edición con sus textos en el idioma de quien la lee (lo que falte, en castellano). */
const inLang = (ev: EventRow, lang: SolLang) => localize(ev, ev.i18n, lang, EVENT_TEXT_FIELDS);
const langS = z.enum(SOL_LANGS).default("es");
async function eventById(db: any, id: string) {
  const r = check(await db.from("solidario_events").select(EV_COLS).eq("id", id).maybeSingle());
  if (!r) throw new Error("Esta edición ya no existe.");
  return toEvent(r);
}

async function sync(db: any, eventId: string, key: string) {
  const r = check(await db.rpc("solidario_sync_tickets", { _event: eventId, _email_key: key })) as { added: number[]; removed: number[] };
  return { added: r.added ?? [], removed: r.removed ?? [] };
}
/** Estado validado de una persona (identificada por su correo) dentro de una edición. */
async function person(db: any, eventId: string, key: string) {
  const dons = check(await db.from("solidario_donations").select("nickname,email,amount,confirmed_at,language").eq("event_id", eventId).eq("email_key", key).eq("status", "confirmed").order("confirmed_at", { ascending: false })) as any[];
  const tix = check(await db.from("solidario_tickets").select("number").eq("event_id", eventId).eq("email_key", key).order("number")) as any[];
  if (!dons.length) return null;
  return { nickname: dons[0].nickname as string, email: dons[0].email as string, lang: solLang(dons[0].language), total: dons.reduce((s, d) => s + Number(d.amount), 0), numbers: tix.map((t) => t.number as number) };
}
async function mailTickets(db: any, ev: EventRow, key: string, added: number[]) {
  const p = await person(db, ev.id, key);
  if (!p) return false;
  const { sendTicketsEmail } = await import("./solidario-email.server");
  const ok = await sendTicketsEmail(inLang(ev, p.lang), { ...p, added });
  if (ok) await db.from("solidario_donations").update({ tickets_email_sent_at: new Date().toISOString() }).eq("event_id", ev.id).eq("email_key", key).eq("status", "confirmed");
  return ok;
}

// ================= Admin: ediciones =================
export const solidarioAdminList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin(context);
    const evs = check(await db.from("solidario_events").select("id,title,slug,event_date,cover_url,status,solidario_tickets(count)").order("created_at", { ascending: false })) as any[];
    const dons = evs.length ? check(await db.from("solidario_donations").select("event_id,amount,status").in("event_id", evs.map((e) => e.id))) as any[] : [];
    return evs.map((e) => {
      const mine = dons.filter((d) => d.event_id === e.id);
      return {
        id: e.id as string, title: e.title as string, slug: e.slug as string, event_date: e.event_date as string | null, cover_url: e.cover_url as string | null, status: e.status as string,
        tickets: (e.solidario_tickets?.[0]?.count ?? 0) as number,
        raised: mine.filter((d) => d.status === "confirmed").reduce((s, d) => s + Number(d.amount), 0),
        pending: mine.filter((d) => d.status === "pending").length,
      };
    });
  });

export const solidarioAdminCreate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { title: string; slug?: string; copyFrom?: string | null }) => z.object({ title: z.string().trim().min(1).max(120), slug: retoSlugSchema, copyFrom: uuid.nullish() }).parse({ ...d, slug: normalizeRetoSlug(d.slug || d.title) }))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    let base: Record<string, unknown> = { ...DEFAULT_EVENT_TEXTS.es, i18n: { ca: DEFAULT_EVENT_TEXTS.ca, en: DEFAULT_EVENT_TEXTS.en } };
    if (data.copyFrom) {
      const src = await eventById(db, data.copyFrom);
      const { id: _id, title: _t, slug: _s, status: _st, results_published: _r, event_date: _d, more_prizes_coming: _m, closing_started_at: _c, ...rest } = src;
      // El título es propio de cada edición: su traducción no se hereda.
      const i18n: Translations = {};
      for (const l of ["ca", "en"] as const) { const { title: _x, ...texts } = rest.i18n[l] ?? {}; if (Object.keys(texts).length) i18n[l] = texts; }
      base = { ...rest, i18n };
    }
    return check(await db.from("solidario_events").insert({ ...base, title: data.title, slug: data.slug }).select("id").single()) as { id: string };
  });

export const solidarioAdminDelete = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("solidario_events").delete().eq("id", data.id));
    return { ok: true };
  });

const eventInput = z.object({
  id: uuid,
  title: z.string().trim().min(1).max(120),
  slug: retoSlugSchema,
  event_date: z.string().max(40).nullish(),
  location: z.string().trim().max(200).nullish(),
  cover_url: z.string().url().max(1000).nullish().or(z.literal("")),
  description: z.string().max(6000),
  payment_info: z.string().max(3000),
  legal_info: z.string().max(3000),
  prizes_intro: z.string().max(3000),
  status: z.enum(["draft", "open", "closed"]),
  euros_per_ticket: amountS,
  bonus_enabled: z.boolean(),
  bonus_every: amountS,
  bonus_tickets: z.number().int().min(1).max(100),
  i18n: z.unknown().optional().transform((v) => cleanTranslations(v, EVENT_TEXT_FIELDS)),
});
export const solidarioAdminUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.input<typeof eventInput>) => eventInput.parse({ ...d, slug: normalizeRetoSlug(d.slug) }))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const { id, i18n: sent, ...rest } = data;
    // El saludo del correo de cierre se guarda desde su pestaña: Ajustes nunca pisa sus traducciones.
    const stored = (await eventById(db, id)).i18n;
    const i18n = cleanTranslations({ ca: { ...sent.ca, closing_message: stored.ca?.["closing_message"] ?? "" }, en: { ...sent.en, closing_message: stored.en?.["closing_message"] ?? "" } }, EVENT_TEXT_FIELDS);
    check(await db.from("solidario_events").update({ ...rest, i18n, cover_url: rest.cover_url || null, location: rest.location || null, event_date: rest.event_date || null }).eq("id", id));
    return { ok: true };
  });

export const solidarioAdminPublish = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; published: boolean }) => z.object({ id: uuid, published: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("solidario_events").update({ results_published: data.published }).eq("id", data.id));
    return { ok: true };
  });

export const solidarioAdminGet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const event = await eventById(db, data.id);
    // Por páginas: una sola lectura se corta a 1000 filas y los números altos se quedaban sin ganador en el panel.
    const { all } = await import("./solidario-draw.server");
    const [dons, tix, prizes, sponsors] = await Promise.all([
      all<any>(() => db.from("solidario_donations").select("id,nickname,email,email_key,amount,status,is_repeat,reminders,reminder_sent_at,tickets_email_sent_at,confirmed_at,created_at,language,payment_method").eq("event_id", data.id).order("created_at", { ascending: false }).order("id")),
      all<{ id: string; email_key: string; number: number }>(() => db.from("solidario_tickets").select("id,email_key,number").eq("event_id", data.id).order("number").order("id")),
      db.from("solidario_prizes").select("id,title,donor,description,image_url,sort_order,units,box_start,i18n,solidario_prize_wins(id,unit,ticket_id,notified_at,delivered_at)").eq("event_id", data.id).order("sort_order").order("created_at"),
      db.from("solidario_sponsors").select("id,name,logo_url,website,sort_order").eq("event_id", data.id).order("sort_order").order("created_at"),
    ]);
    return {
      event,
      donations: dons.map(({ payment_method, ...d }) => ({ ...d, amount: Number(d.amount), method: paymentMethod(payment_method) })) as Array<{ id: string; nickname: string; email: string; email_key: string; amount: number; status: "pending" | "confirmed" | "cancelled"; is_repeat: boolean; reminders: number; reminder_sent_at: string | null; tickets_email_sent_at: string | null; confirmed_at: string | null; created_at: string; language: string; method: PaymentMethod | null }>,
      tickets: tix,
      prizes: (check(prizes) as any[]).map(({ solidario_prize_wins: wins, ...p }) => ({ ...p, i18n: cleanTranslations(p.i18n, PRIZE_TEXT_FIELDS), wins: [...(wins ?? [])].sort((a: any, b: any) => a.unit - b.unit) })) as Array<{ id: string; title: string; donor: string; description: string; image_url: string | null; sort_order: number; units: number; box_start: number | null; i18n: Translations; wins: Array<{ id: string; unit: number; ticket_id: string; notified_at: string | null; delivered_at: string | null }> }>,
      sponsors: check(sponsors) as Array<{ id: string; name: string; logo_url: string | null; website: string | null; sort_order: number }>,
    };
  });

// ================= Admin: aportaciones =================
async function donationById(db: any, id: string) {
  const d = check(await db.from("solidario_donations").select("id,event_id,nickname,email,email_key,amount,status").eq("id", id).maybeSingle()) as any;
  if (!d) throw new Error("Esta aportación ya no existe.");
  return { ...d, amount: Number(d.amount) } as { id: string; event_id: string; nickname: string; email: string; email_key: string; amount: number; status: string };
}

/** Validar el pago: emite los números que correspondan y envía el correo con la numeración. */
export const solidarioAdminConfirm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const d = await donationById(db, data.id);
    const claimed = check(await db.from("solidario_donations").update({ status: "confirmed", confirmed_at: new Date().toISOString() }).eq("id", d.id).neq("status", "confirmed").select("id")) as any[];
    if (!claimed.length) throw new Error("Esta aportación ya estaba validada.");
    const ev = await eventById(db, d.event_id);
    const { added } = await sync(db, d.event_id, d.email_key);
    const emailed = await mailTickets(db, ev, d.email_key, added);
    return { added, emailed };
  });

export const solidarioAdminSetStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; status: "pending" | "cancelled" }) => z.object({ id: uuid, status: z.enum(["pending", "cancelled"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const d = await donationById(db, data.id);
    check(await db.from("solidario_donations").update({ status: data.status, confirmed_at: null }).eq("id", d.id));
    return sync(db, d.event_id, d.email_key);
  });

/** Alta manual o edición (importe, pseudónimo, correo). Si ya estaba validada, reajusta sus números. */
export const solidarioAdminSaveDonation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id?: string; eventId: string; nickname: string; email: string; amount: number; method?: PaymentMethod | null }) => z.object({ id: uuid.optional(), eventId: uuid, nickname: nickS, email: emailS, amount: amountS, method: z.enum(PAYMENT_METHODS).nullish() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const row = { nickname: data.nickname, email: data.email, email_key: emailKey(data.email), amount: data.amount, payment_method: data.method ?? null };
    if (!data.id) {
      check(await db.from("solidario_donations").insert({ ...row, event_id: data.eventId }));
      return { added: [] as number[], removed: [] as number[] };
    }
    const before = await donationById(db, data.id);
    check(await db.from("solidario_donations").update(row).eq("id", data.id));
    if (before.status !== "confirmed") return { added: [], removed: [] };
    const res = await sync(db, before.event_id, row.email_key);
    if (before.email_key !== row.email_key) {
      const old = await sync(db, before.event_id, before.email_key);
      res.removed.push(...old.removed);
    }
    return res;
  });

export const solidarioAdminDeleteDonation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const d = await donationById(db, data.id);
    check(await db.from("solidario_donations").delete().eq("id", d.id));
    return sync(db, d.event_id, d.email_key);
  });

export const solidarioAdminResend = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const d = await donationById(db, data.id);
    if (d.status !== "confirmed") throw new Error("Primero valida el pago.");
    const ok = await mailTickets(db, await eventById(db, d.event_id), d.email_key, []);
    if (!ok) throw new Error("No se ha podido enviar el correo.");
    return { ok };
  });

/** Recordatorio de abono: a una aportación pendiente o a todas las pendientes de la edición. */
export const solidarioAdminRemind = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; id?: string }) => z.object({ eventId: uuid, id: uuid.optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const ev = await eventById(db, data.eventId);
    let q = db.from("solidario_donations").select("id,nickname,email,amount,reminders,language,payment_method").eq("event_id", ev.id).eq("status", "pending").limit(500);
    if (data.id) q = q.eq("id", data.id);
    const rows = check(await q) as any[];
    const { sendPaymentEmail } = await import("./solidario-email.server");
    let sent = 0;
    for (const r of rows) {
      if (!(await sendPaymentEmail(inLang(ev, solLang(r.language)), { nickname: r.nickname, email: r.email, amount: Number(r.amount), lang: solLang(r.language), method: paymentMethod(r.payment_method) }, true))) continue;
      sent++;
      await db.from("solidario_donations").update({ reminders: r.reminders + 1, reminder_sent_at: new Date().toISOString() }).eq("id", r.id);
    }
    return { sent, total: rows.length };
  });

// ================= Admin: premios y sorteo =================
const boxS = z.number().int().min(1, "Las cajas se numeran desde el 1.").max(BOX_MAX);
/** Comprueba que las cajas de un premio no se pisan con las de otro de la misma edición. */
async function assertBoxFree(db: any, eventId: string, id: string | undefined, start: number, units: number) {
  if (start + units - 1 > BOX_MAX) throw new Error(`Las cajas llegan como mucho a la ${BOX_MAX}.`);
  const others = check(await db.from("solidario_prizes").select("id,title,units,box_start").eq("event_id", eventId).not("box_start", "is", null).limit(2000)) as Array<{ id: string; title: string; units: number; box_start: number }>;
  const clash = boxClash(others, id, start, units);
  if (clash) throw new Error(`${boxLabel(start, units)} se pisa con «${clash.title}» (${boxLabel(clash.box_start, clash.units)}). Elige otro número de caja o déjalo vacío.`);
}
const prizeInput = z.object({
  id: uuid.optional(), eventId: uuid,
  title: z.string().trim().min(1).max(160),
  donor: z.string().trim().max(160),
  description: z.string().trim().max(1000),
  image_url: z.string().url().max(1000).nullish().or(z.literal("")),
  sort_order: z.number().int().min(0).max(100000),
  units: z.number().int().min(1, "Un premio tiene al menos 1 unidad.").max(99).default(1),
  /** Primera caja del premio; null la quita y sin indicar se deja como está. */
  box_start: boxS.nullish(),
  i18n: z.unknown().optional().transform((v) => cleanTranslations(v, PRIZE_TEXT_FIELDS, 1000)),
});
export const solidarioAdminSavePrize = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.input<typeof prizeInput>) => prizeInput.parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const row = { title: data.title, donor: data.donor, description: data.description, image_url: data.image_url || null, sort_order: data.sort_order, units: data.units, i18n: data.i18n };
    if (data.id) {
      const drawn = await db.from("solidario_prize_wins").select("id", { count: "exact", head: true }).eq("prize_id", data.id);
      if (drawn.error) throw new Error(drawn.error.message);
      if ((drawn.count ?? 0) > data.units) throw new Error(`Ya hay ${drawn.count} unidades sorteadas de este premio: anula alguna antes de bajar las unidades.`);
    }
    let box = data.box_start;
    if (box === undefined && data.id) box = (check(await db.from("solidario_prizes").select("box_start").eq("id", data.id).maybeSingle()) as any)?.box_start ?? null;
    if (box != null) await assertBoxFree(db, data.eventId, data.id, box, data.units);
    if (data.id) check(await db.from("solidario_prizes").update({ ...row, box_start: box ?? null }).eq("id", data.id).eq("event_id", data.eventId));
    else check(await db.from("solidario_prizes").insert({ ...row, box_start: box ?? null, event_id: data.eventId }));
    return { ok: true };
  });

/** Buscador de juegos para rellenar un premio con su título y su caja: primero la ludoteca del club, después Ludoya. */
export const solidarioAdminSearchGames = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { q: string }) => z.object({ q: z.string().trim().max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    type Hit = { title: string; image_url: string; year: number | null; source: "club" | "ludoya" };
    if (data.q.length < 2) return [] as Hit[];
    const [own, ludoya] = await Promise.all([
      db.from("bgg_games").select("title,image_url,year_published").ilike("title", `%${data.q.replace(/[%_\\]/g, "\\$&")}%`).not("image_url", "is", null).order("title").limit(8),
      import("./ludoya.server").then((m) => m.searchLudoyaBoardgames(data.q, 12, 0)).catch((e) => { console.error("[solidario] búsqueda en Ludoya", e); return []; }),
    ]);
    const hits: Hit[] = ((own.data ?? []) as any[]).map((g) => ({ title: g.title, image_url: g.image_url, year: g.year_published ?? null, source: "club" }));
    const seen = new Set(hits.map((h) => `${h.title.toLowerCase()}|${h.year ?? ""}`));
    for (const g of ludoya) {
      const k = `${g.name.toLowerCase()}|${g.yearPublished ?? ""}`;
      if (!g.imageUrl || !/^https:\/\//.test(g.imageUrl) || seen.has(k)) continue;
      seen.add(k);
      hits.push({ title: g.name, image_url: g.imageUrl, year: g.yearPublished ?? null, source: "ludoya" });
    }
    return hits.slice(0, 16);
  });

export const solidarioAdminDeletePrize = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("solidario_prizes").delete().eq("id", data.id));
    return { ok: true };
  });

/** Ordena los premios de la A a la Z en un clic; después se puede retocar el orden de cualquiera a mano. */
export const solidarioAdminSortPrizes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const prizes = check(await db.from("solidario_prizes").select("id,title,sort_order").eq("event_id", data.eventId).limit(2000)) as Array<{ id: string; title: string; sort_order: number }>;
    const moved = sortAZ(prizes).map((p, i) => ({ id: p.id, from: p.sort_order, to: i + 1 })).filter((p) => p.from !== p.to);
    for (let i = 0; i < moved.length; i += 20) await Promise.all(moved.slice(i, i + 20).map(async (p) => { check(await db.from("solidario_prizes").update({ sort_order: p.to }).eq("id", p.id)); }));
    return { total: prizes.length };
  });

/** Numera las cajas de corrido (1 a N) en el orden actual de la lista, o quita todos los números. */
export const solidarioAdminNumberBoxes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; mode: "auto" | "clear" }) => z.object({ eventId: uuid, mode: z.enum(["auto", "clear"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const prizes = check(await db.from("solidario_prizes").select("id,units").eq("event_id", data.eventId).order("sort_order").order("created_at").limit(2000)) as Array<{ id: string; units: number }>;
    // Primero se vacían todos: así ninguna caja nueva choca con una antigua mientras se renumera.
    check(await db.from("solidario_prizes").update({ box_start: null }).eq("event_id", data.eventId).not("box_start", "is", null));
    if (data.mode === "clear") return { boxes: 0 };
    const starts = [...numberInOrder(prizes)];
    for (let i = 0; i < starts.length; i += 20) await Promise.all(starts.slice(i, i + 20).map(async ([id, box_start]) => { check(await db.from("solidario_prizes").update({ box_start }).eq("id", id)); }));
    return { boxes: prizes.reduce((n, p) => n + p.units, 0) };
  });

/** Pone o quita el número de caja de un premio (sus unidades ocupan cajas consecutivas desde ese número). */
export const solidarioAdminSetBox = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { prizeId: string; start: number | null }) => z.object({ prizeId: uuid, start: boxS.nullable() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const prize = check(await db.from("solidario_prizes").select("id,event_id,units").eq("id", data.prizeId).maybeSingle()) as any;
    if (!prize) throw new Error("Este premio ya no existe.");
    if (data.start != null) await assertBoxFree(db, prize.event_id, prize.id, data.start, prize.units);
    check(await db.from("solidario_prizes").update({ box_start: data.start }).eq("id", prize.id));
    return { ok: true };
  });

/** Marca una unidad sorteada como entregada en mano (o lo deshace). */
export const solidarioAdminSetDelivered = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { winId: string; delivered: boolean }) => z.object({ winId: uuid, delivered: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("solidario_prize_wins").update({ delivered_at: data.delivered ? new Date().toISOString() : null }).eq("id", data.winId));
    return { ok: true };
  });

/** Entrega de una persona: una sola escritura, solo pendientes de la edición indicada. */
export const solidarioAdminDeliverPerson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; email: string }) => z.object({ eventId: uuid, email: emailS.transform(emailKey) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    await eventById(db, data.eventId);
    const ids = async (table: string, withEmail: boolean) => {
      const out: string[] = [];
      for (;;) {
        let q = db.from(table).select("id").eq("event_id", data.eventId).order("id").range(out.length, out.length + 499);
        if (withEmail) q = q.eq("email_key", data.email);
        const page = check(await q) as Array<{ id: string }>;
        if (!page.length) return out;
        out.push(...page.map((r) => r.id));
      }
    };
    const [tickets, prizes] = await Promise.all([ids("solidario_tickets", true), ids("solidario_prizes", false)]);
    if (!tickets.length || !prizes.length) return { ok: true };
    check(await db.from("solidario_prize_wins").update({ delivered_at: new Date().toISOString() })
      .in("ticket_id", tickets).in("prize_id", prizes).is("delivered_at", null));
    return { ok: true };
  });

/** Aviso «muchos más por llegar» en la página de premios y en el botón del formulario. */
export const solidarioAdminSetMoreComing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; value: boolean }) => z.object({ id: uuid, value: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("solidario_events").update({ more_prizes_coming: data.value }).eq("id", data.id));
    return { ok: true };
  });

/** Qué formas de abono ofrece el formulario de esta edición (al menos una). */
export const solidarioAdminSetMethods = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; methods: PaymentMethod[] }) => z.object({ id: uuid, methods: z.array(z.enum(PAYMENT_METHODS)).min(1, "Deja al menos una forma de abono.").max(PAYMENT_METHODS.length) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const methods = PAYMENT_METHODS.filter((m) => data.methods.includes(m));
    check(await db.from("solidario_events").update({ payment_methods: methods }).eq("id", data.id));
    return { methods };
  });

// ================= Admin: entidades colaboradoras =================
const httpUrl = z.string().trim().url("Revisa la dirección web.").max(1000).refine((u) => /^https?:\/\//i.test(u), "La dirección debe empezar por https://");
const sponsorInput = z.object({
  id: uuid.optional(), eventId: uuid,
  name: z.string().trim().min(1, "Escribe el nombre de la entidad.").max(120),
  logo_url: httpUrl.nullish().or(z.literal("")),
  website: httpUrl.nullish().or(z.literal("")),
  sort_order: z.number().int().min(0).max(100000),
});
export const solidarioAdminSaveSponsor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.input<typeof sponsorInput>) => sponsorInput.parse({ ...d, website: d.website && !/^https?:\/\//i.test(d.website.trim()) ? `https://${d.website.trim()}` : d.website }))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const row = { name: data.name, logo_url: data.logo_url || null, website: data.website || null, sort_order: data.sort_order };
    if (data.id) check(await db.from("solidario_sponsors").update(row).eq("id", data.id).eq("event_id", data.eventId));
    else check(await db.from("solidario_sponsors").insert({ ...row, event_id: data.eventId }));
    return { ok: true };
  });

export const solidarioAdminDeleteSponsor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("solidario_sponsors").delete().eq("id", data.id));
    return { ok: true };
  });

/** Sortea la siguiente unidad de un premio entre los números que aún no han ganado. Cada número pesa igual. */
export const solidarioAdminDraw = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { prizeId: string }) => z.object({ prizeId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const prize = check(await db.from("solidario_prizes").select("id,event_id,units").eq("id", data.prizeId).maybeSingle()) as any;
    if (!prize) throw new Error("Este premio ya no existe.");
    const { all } = await import("./solidario-draw.server");
    for (let attempt = 0; attempt < 5; attempt++) {
      // Todas las páginas: con una sola lectura los números a partir del 1001 nunca entraban en el bombo.
      const [tix, wins] = await Promise.all([
        all<any>(() => db.from("solidario_tickets").select("id,number,email_key").eq("event_id", prize.event_id).order("number").order("id")),
        all<any>(() => db.from("solidario_prize_wins").select("prize_id,ticket_id,unit,solidario_prizes!inner(event_id)").eq("solidario_prizes.event_id", prize.event_id).order("id")),
      ]);
      const unit = nextUnit(prize.units, wins.filter((w) => w.prize_id === prize.id).map((w) => w.unit as number));
      if (!unit) throw new Error(prize.units > 1 ? "Ya se han sorteado todas las unidades de este premio." : "Este premio ya está sorteado.");
      const taken = new Set(wins.map((w) => w.ticket_id));
      const pool = tix.filter((t) => !taken.has(t.id));
      if (!pool.length) throw new Error("No quedan números sin premio en el bombo.");
      const t = pool[pickIndex(pool.length)];
      // ticket_id y (prize_id, unit) son únicos: si otro sorteo simultáneo se lleva el número o la unidad, se repite.
      const r = await db.from("solidario_prize_wins").insert({ prize_id: prize.id, ticket_id: t.id, unit }).select("id");
      if (r.error?.code === "23505") continue;
      check(r);
      const p = await person(db, prize.event_id, t.email_key);
      return { number: t.number as number, nickname: p?.nickname ?? "—", pool: pool.length, unit, units: prize.units as number };
    }
    throw new Error("No se ha podido completar el sorteo. Inténtalo de nuevo.");
  });

/** Completa todas las unidades pendientes sin publicar resultados ni enviar correos. */
export const solidarioAdminDrawAll = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    await eventById(db, data.eventId);
    const { drawAll } = await import("./solidario-draw.server");
    return drawAll(db, data.eventId);
  });

/** Anula el resultado de una unidad: su número vuelve al bombo. */
export const solidarioAdminClearWinner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { winId: string }) => z.object({ winId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    check(await db.from("solidario_prize_wins").delete().eq("id", data.winId));
    return { ok: true };
  });

/** Un correo por persona premiada con todos sus números ganadores aún no avisados. */
export const solidarioAdminNotifyWinners = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const ev = await eventById(db, data.eventId);
    const { all } = await import("./solidario-draw.server");
    const wins = await all<any>(() => db.from("solidario_prize_wins").select("id,unit,solidario_tickets(number,email_key),solidario_prizes!inner(event_id,title,donor,i18n,box_start)").eq("solidario_prizes.event_id", ev.id).is("notified_at", null).order("id"));
    const byKey = new Map<string, { ids: string[]; wins: { number: number; prize: any; donor: string; box: number | null }[] }>();
    for (const w of wins) {
      const t = w.solidario_tickets, p = w.solidario_prizes;
      if (!t || !p) continue;
      const g = byKey.get(t.email_key) ?? { ids: [], wins: [] };
      g.ids.push(w.id);
      g.wins.push({ number: t.number, prize: p, donor: p.donor, box: boxOf(p.box_start ?? null, w.unit) });
      byKey.set(t.email_key, g);
    }
    const { sendWinnerEmail } = await import("./solidario-email.server");
    let sent = 0;
    for (const [key, g] of byKey) {
      const who = await person(db, ev.id, key);
      if (!who) continue;
      // Reserva antes de enviar: dos pulsaciones seguidas no duplican el aviso.
      const claimed = check(await db.from("solidario_prize_wins").update({ notified_at: new Date().toISOString() }).in("id", g.ids).is("notified_at", null).select("id")) as any[];
      if (!claimed.length) continue;
      const ok = await sendWinnerEmail(inLang(ev, who.lang), { nickname: who.nickname, email: who.email, lang: who.lang, wins: g.wins.sort((a, b) => a.number - b.number).map((w) => ({ ...w, prize: localize({ title: w.prize.title as string }, w.prize.i18n, who.lang, ["title"]).title })) });
      if (ok) sent++;
      else await db.from("solidario_prize_wins").update({ notified_at: null }).in("id", claimed.map((c) => c.id));
    }
    return { sent, people: byKey.size };
  });

// ================= Público =================
export const solidarioResolveSlug = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string().max(60) }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const r = check(await db.from("solidario_events").select("slug,status").eq("slug", data.slug.toLowerCase()).maybeSingle()) as any;
    return r && r.status !== "draft" ? { slug: r.slug as string } : null;
  });

/** Datos públicos de una edición: nunca incluye correos ni importes de nadie. */
export const solidarioPublic = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string; lang?: SolLang }) => z.object({ slug: z.string().max(60), lang: langS }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const raw = check(await db.from("solidario_events").select(EV_COLS).eq("slug", data.slug.toLowerCase()).maybeSingle());
    if (!raw || raw.status === "draft") return null;
    const { id, results_published, i18n: _i18n, closing_message: _cm, closing_started_at: _cs, ...event } = inLang(toEvent(raw), data.lang);
    const [pr, sp] = await Promise.all([
      db.from("solidario_prizes").select("id,title,donor,description,image_url,units,i18n,solidario_prize_wins(unit,solidario_tickets(number,email_key))").eq("event_id", id).order("sort_order").order("created_at").limit(2000),
      db.from("solidario_sponsors").select("id,name,logo_url,website").eq("event_id", id).order("sort_order").order("created_at").limit(200),
    ]);
    const prizes = check(pr) as any[], sponsors = check(sp) as any[];
    const winsOf = (p: any) => results_published ? [...((p.solidario_prize_wins ?? []) as any[])].filter((w) => w.solidario_tickets).sort((a, b) => a.unit - b.unit) : [];
    const nick = new Map<string, string>();
    if (results_published) {
      const keys = [...new Set(prizes.flatMap((p) => winsOf(p).map((w) => w.solidario_tickets.email_key as string)))];
      if (keys.length) {
        const dons = check(await db.from("solidario_donations").select("email_key,nickname,confirmed_at").eq("event_id", id).eq("status", "confirmed").in("email_key", keys).order("confirmed_at", { ascending: true })) as any[];
        for (const d of dons) nick.set(d.email_key, d.nickname);
      }
    }
    return {
      event,
      resultsPublished: results_published,
      prizes: prizes.map((p) => ({
        id: p.id as string, ...localize({ title: p.title as string, description: p.description as string }, p.i18n, data.lang, PRIZE_TEXT_FIELDS), donor: p.donor as string, image_url: p.image_url as string | null, units: p.units as number,
        // Solo con los resultados publicados; nunca correos.
        winners: winsOf(p).map((w) => ({ number: w.solidario_tickets.number as number, nickname: nick.get(w.solidario_tickets.email_key) ?? "—" })),
      })),
      sponsors: sponsors.map((x) => ({ id: x.id as string, name: x.name as string, logo_url: x.logo_url as string | null, website: x.website as string | null })),
    };
  });

/**
 * Consulta privada: con su correo o pseudónimo, una persona ve solo sus números y el premio de cada uno.
 * No depende de «Publicar resultados» y nunca devuelve correos, importes ni datos de otras personas.
 */
export const solidarioLookup = createServerFn({ method: "POST" })
  .inputValidator((d: { slug: string; query: string; lang?: SolLang }) => z.object({ slug: z.string().max(60), query: z.string().trim().min(2).max(200), lang: langS }).parse(d))
  .handler(async ({ data }) => {
    const db = await pub();
    const ev = check(await db.from("solidario_events").select("id,status").eq("slug", data.slug.toLowerCase()).maybeSingle()) as any;
    if (!ev || ev.status === "draft") return { status: "none" as const };
    const byEmail = data.query.includes("@");
    const dons: Array<{ email_key: string; nickname: string; status: string; confirmed_at: string | null; created_at: string }> = [];
    for (;;) {
      let q = db.from("solidario_donations").select("email_key,nickname,status,confirmed_at,created_at").eq("event_id", ev.id).in("status", ["pending", "confirmed"]).order("id").range(dons.length, dons.length + 999);
      if (byEmail) q = q.eq("email_key", emailKey(data.query));
      const page = check(await q) as typeof dons;
      dons.push(...page);
      if (page.length < 1000) break;
    }
    const who = lookupPerson(data.query, dons);
    if (who.kind !== "found") return { status: who.kind };
    const mine = dons.filter((d) => emailKey(d.email_key) === who.key);
    const stamp = (d: (typeof dons)[number]) => `${d.status === "confirmed" ? "1" : "0"}${d.confirmed_at ?? d.created_at}`;
    const latest = [...mine].sort((a, b) => stamp(b).localeCompare(stamp(a)))[0]!;
    const numbers: number[] = [];
    for (;;) {
      const page = check(await db.from("solidario_tickets").select("number").eq("event_id", ev.id).eq("email_key", who.key).order("number").range(numbers.length, numbers.length + 999)) as Array<{ number: number }>;
      numbers.push(...page.map((t) => t.number));
      if (page.length < 1000) break;
    }
    const wins = numbers.length
      ? check(await db.from("solidario_prize_wins").select("unit,solidario_tickets!inner(number,email_key,event_id),solidario_prizes!inner(event_id,title,i18n,box_start)")
        .eq("solidario_prizes.event_id", ev.id).eq("solidario_tickets.event_id", ev.id).eq("solidario_tickets.email_key", who.key).limit(1000)) as any[]
      : [];
    return {
      status: "found" as const,
      nickname: latest.nickname,
      pending: mine.some((d) => d.status === "pending"),
      numbers: lookupNumbers(numbers, wins.map((w) => ({
        number: w.solidario_tickets.number as number,
        title: localize({ title: w.solidario_prizes.title as string }, w.solidario_prizes.i18n, data.lang, ["title"]).title,
        box: boxOf(w.solidario_prizes.box_start ?? null, w.unit),
      }))),
    };
  });

const donateInput = z.object({
  slug: z.string().max(60), nickname: z.string().trim().min(2, "errNickname").max(40, "errNickname"), email: z.string().trim().email("errEmail").max(200, "errEmail"), amount: amountS,
  method: z.enum(PAYMENT_METHODS, { errorMap: () => ({ message: "errMethod" }) }),
  repeat: z.boolean(), consent: z.literal(true, { errorMap: () => ({ message: "errConsent" }) }), lang: langS,
});
export const solidarioDonate = createServerFn({ method: "POST" })
  .inputValidator((d: z.input<typeof donateInput>) => {
    const r = donateInput.safeParse(d);
    if (!r.success) {
      // Los avisos salen en el idioma del formulario.
      const t = solCopy[solLang(d?.lang)] as Record<string, unknown>;
      const m = t[r.error.issues[0]?.message ?? ""];
      throw new Error(typeof m === "string" ? m : solCopy[solLang(d?.lang)].errData);
    }
    return r.data;
  })
  .handler(async ({ data }) => {
    const db = await pub();
    const t = solCopy[data.lang];
    const raw = check(await db.from("solidario_events").select(EV_COLS).eq("slug", data.slug.toLowerCase()).maybeSingle());
    if (!raw || raw.status !== "open") throw new Error(t.errClosed);
    const ev = toEvent(raw);
    if (!ev.payment_methods.includes(data.method)) throw new Error(t.errMethod);
    const key = emailKey(data.email);
    const open = check(await db.from("solidario_donations").select("id", { count: "exact", head: false }).eq("event_id", ev.id).eq("email_key", key).eq("status", "pending")) as any[];
    if (open.length >= 5) throw new Error(t.errTooMany);
    check(await db.from("solidario_donations").insert({ event_id: ev.id, nickname: data.nickname, email: data.email, email_key: key, amount: data.amount, is_repeat: data.repeat, language: data.lang, payment_method: data.method }));
    const { sendPaymentEmail } = await import("./solidario-email.server");
    await sendPaymentEmail(inLang(ev, data.lang), { nickname: data.nickname, email: data.email, amount: data.amount, lang: data.lang, method: data.method }, false);
    return { ok: true };
  });

// ================= Admin: correo de cierre =================
async function closingState(db: any, ev: EventRow) {
  const { all } = await import("./solidario-draw.server");
  const { closingNextAt, madridDay, CLOSING_BATCH } = await import("./solidario-closing");
  const [dons, rows] = await Promise.all([
    all<{ email_key: string }>(() => db.from("solidario_donations").select("email_key").eq("event_id", ev.id).eq("status", "confirmed").order("id")),
    all<{ email_key: string; status: string; batch_day: string | null; claimed_at: string | null }>(() => db.from("solidario_closing_sends").select("email_key,status,batch_day,claimed_at").eq("event_id", ev.id).order("id")),
  ]);
  const now = new Date(), today = madridDay(now);
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const enrolled = new Set(rows.map((r) => r.email_key));
  // Quien aún no está apuntado (aportación validada después) entra en el siguiente paquete.
  const pending = count("pending") + new Set(dons.map((d) => d.email_key).filter((k) => !enrolled.has(k))).size;
  const usedToday = rows.filter((r) => r.batch_day === today).length;
  const startedAt = ev.closing_started_at ? new Date(ev.closing_started_at) : null;
  return {
    message: ev.closing_message, ca: ev.i18n.ca?.["closing_message"] ?? "", en: ev.i18n.en?.["closing_message"] ?? "",
    startedAt: ev.closing_started_at, batch: CLOSING_BATCH,
    people: new Set(dons.map((d) => d.email_key)).size,
    sent: count("sent"), pending, failed: count("failed"),
    stuck: rows.filter((r) => r.status === "sending" && (!r.claimed_at || now.getTime() - new Date(r.claimed_at).getTime() > 3600_000)).length,
    sentToday: rows.filter((r) => r.batch_day === today && r.status === "sent").length,
    nextAt: closingNextAt({ now, startedAt, usedToday, pending })?.toISOString() ?? null,
  };
}

export const solidarioAdminClosingGet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    return closingState(db, await eventById(db, data.eventId));
  });

const closingText = z.string().trim().max(1500);
export const solidarioAdminClosingSave = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; message: string; ca: string; en: string }) => z.object({ eventId: uuid, message: closingText, ca: closingText, en: closingText }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const ev = await eventById(db, data.eventId);
    // Sin texto en castellano no hay traducciones: los tres idiomas usan el saludo por defecto.
    const i18n = cleanTranslations({ ca: { ...ev.i18n.ca, closing_message: data.message ? data.ca : "" }, en: { ...ev.i18n.en, closing_message: data.message ? data.en : "" } }, EVENT_TEXT_FIELDS);
    check(await db.from("solidario_events").update({ closing_message: data.message, i18n }).eq("id", ev.id));
    return { ok: true };
  });

/** Activa el envío (sale ya el primer paquete y el resto en días consecutivos) o lo pausa. */
export const solidarioAdminClosingSet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; active: boolean }) => z.object({ eventId: uuid, active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    if (!data.active) {
      check(await db.from("solidario_events").update({ closing_started_at: null }).eq("id", data.eventId));
      return { sent: 0, failed: 0 };
    }
    check(await db.from("solidario_events").update({ closing_started_at: new Date().toISOString() }).eq("id", data.eventId).is("closing_started_at", null));
    const { dispatchClosing } = await import("./solidario-closing.server");
    const r = await dispatchClosing(db, data.eventId);
    return { sent: r.sent, failed: r.failed };
  });

/** Devuelve a la cola los envíos fallidos y los que se quedaron a medias hace más de una hora. */
export const solidarioAdminClosingRetry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const { sendsTable } = await import("./solidario-closing.server");
    return { requeued: await sendsTable(db, "solidario_closing_sends").requeue(data.eventId) };
  });

// ================= Admin: recordatorio de recogida de premios =================
export const solidarioAdminPickupGet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const { pickupState } = await import("./solidario-pickup.server");
    return pickupState(db, data.eventId);
  });

const instantS = z.string().max(40).refine((v) => !Number.isNaN(Date.parse(v)), "Revisa la fecha y la hora.").transform((v) => new Date(v).toISOString());
/** Plazo de recogida, momento del envío (vacío = automático) y pausa. */
export const solidarioAdminPickupSave = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string; deadline: string | null; sendAt: string | null; paused: boolean }) => z.object({
    eventId: uuid, deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Revisa la fecha límite.").nullable(), sendAt: instantS.nullable(), paused: z.boolean(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    await eventById(db, data.eventId);
    check(await db.from("solidario_events").update({ pickup_deadline: data.deadline, pickup_send_at: data.sendAt, pickup_paused: data.paused }).eq("id", data.eventId));
    return { ok: true };
  });

/** Adelanta el recordatorio: sale ya el primer paquete y, si hay más de 80 personas, el resto en días consecutivos. */
export const solidarioAdminPickupSendNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    await eventById(db, data.eventId);
    check(await db.from("solidario_events").update({ pickup_send_at: new Date().toISOString(), pickup_paused: false }).eq("id", data.eventId));
    const { dispatchPickup } = await import("./solidario-pickup.server");
    const r = await dispatchPickup(db, data.eventId);
    return { sent: r.sent, failed: r.failed };
  });

export const solidarioAdminPickupRetry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => z.object({ eventId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin(context);
    const { pickupRequeue } = await import("./solidario-pickup.server");
    return { requeued: await pickupRequeue(db, data.eventId) };
  });

/** Borrador de traducción al catalán y al inglés de los textos en castellano (el administrador lo revisa antes de guardar). */
export const solidarioAdminTranslate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { texts: Record<string, string> }) => z.object({ texts: z.record(z.string().max(40), z.string().max(6000)) }).parse(d))
  .handler(async ({ data, context }) => {
    await admin(context);
    const texts = Object.fromEntries(Object.entries(data.texts).filter(([, v]) => v.trim()));
    if (!Object.keys(texts).length) return { ca: {}, en: {} } as { ca: Record<string, string>; en: Record<string, string> };
    const { aiText } = await import("./ai.server");
    const out = await aiText({
      tag: "[solidario]", json: true,
      system: 'Eres traductor de un club de juegos de mesa de Barcelona. Traduce del castellano al catalán y al inglés los textos de un evento benéfico con rifa. Conserva exactamente el formato: los saltos de línea, las marcas de negrita (**texto**) y cursiva (*texto*) alrededor de las mismas palabras traducidas, y los guiones o números con que empieza cada línea de una lista. Conserva también nombres propios, títulos de juegos, importes, teléfonos, IBAN, correos y enlaces sin cambios. Responde solo con JSON: {"ca": {<clave>: <texto>}, "en": {<clave>: <texto>}} con las mismas claves recibidas.',
      user: JSON.stringify(texts),
    });
    let parsed: any = null;
    try { parsed = out ? JSON.parse(out) : null; } catch { parsed = null; }
    if (!parsed) throw new Error("No se ha podido traducir ahora mismo. Inténtalo de nuevo o escribe la traducción a mano.");
    const pick = (l: "ca" | "en") => Object.fromEntries(Object.keys(texts).filter((k) => typeof parsed?.[l]?.[k] === "string" && parsed[l][k].trim()).map((k) => [k, String(parsed[l][k]).trim()]));
    return { ca: pick("ca"), en: pick("en") };
  });
