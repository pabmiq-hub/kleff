import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { assertSuperAdmin } from "@/lib/assert-role.server";
import { formatMadrid, isQuestionVisible } from "@/lib/registrations-calendar";
import { extraSessionsError, normalizeExtraSessions, splitSessions, eventSessions, type ExtraSession } from "@/lib/registrations-sessions";

/** Turns a stored answer into readable plain text for emails. */
function formatAnswer(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return typeof value === "boolean" ? (value ? "Sí" : "No") : String(value);
  }
  if (Array.isArray(value)) return value.map(formatAnswer).filter(Boolean).join(", ");
  if (typeof value === "object") {
    const o = value as Record<string, unknown>;
    for (const key of ["name", "title", "label", "value"]) {
      if (typeof o[key] === "string" && (o[key] as string).trim()) return o[key] as string;
    }
    return "";
  }
  return "";
}



const questionTypeSchema = z.enum([
  "text", "textarea", "email", "phone", "number", "select", "checkbox", "radio", "date", "file",
]);

export type RegistrationForm = {
  id: string;
  slug: string;
  kind: "form" | "external";
  title: string;
  description: string | null;
  cover_image_url: string | null;
  cover_position: string;
  external_iframe_height: number;
  is_published: boolean;
  external_mode: "redirect" | "iframe" | null;
  external_url: string | null;
  payment_required: boolean;
  payment_amount_cents: number | null;
  payment_currency: string;
  payment_instructions: string | null;
  payment_reminder_enabled?: boolean;
  payment_reminder_hours?: number;
  max_responses: number | null;
  closes_at: string | null;
  confirmation_message: string | null;
  notify_emails: string[];
  event_date: string | null;
  event_location: string | null;
  /** Later dates of the same event, each with an optional place of its own. */
  extra_sessions?: ExtraSession[];
  allow_guests: boolean;
  max_guests_per_response: number;
  send_confirmation_email: boolean;
  confirmation_email_subject: string | null;
  confirmation_email_body: string | null;
  reminder_enabled: boolean;
  reminder_at: string | null;
  reminder_subject: string | null;
  reminder_body: string | null;
  reminder_sent_at: string | null;
  reminder_offsets_hours: number[];
  description_html: string | null;
  highlights: Array<{ emoji: string; label: string; text: string }>;
  legal_info_html: string | null;
  legal_info_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type RegistrationQuestion = {
  id: string;
  form_id: string;
  position: number;
  type: z.infer<typeof questionTypeSchema>;
  required: boolean;
  label: string;
  help: string | null;
  options: Array<{ value: string; label: string }>;
  special: "guests" | "game_pick" | "contact_email" | "full_name" | "phone" | null;
  hide_after_wednesday: boolean;
};

/** Questions every native form always has, in this exact order, at the very top. */
export const CORE_QUESTIONS = [
  { special: "full_name" as const, label: "Nombre y apellidos", type: "text" as const, help: null as string | null, position: -3 },
  { special: "contact_email" as const, label: "Correo electrónico", type: "email" as const, help: "Aquí te enviaremos las comunicaciones del evento.", position: -2 },
  { special: "phone" as const, label: "Teléfono de contacto", type: "phone" as const, help: null as string | null, position: -1 },
];

const CORE_ORDER: Record<string, number> = { full_name: 0, contact_email: 1, phone: 2 };

export function sortQuestions(qs: RegistrationQuestion[]): RegistrationQuestion[] {
  const rank = (q: RegistrationQuestion) => (q.special && q.special in CORE_ORDER ? CORE_ORDER[q.special]! : 100);
  return [...qs].sort((a, b) => (rank(a) - rank(b)) || (a.position - b.position));
}

/** Creates the three mandatory questions when they are missing. */
async function ensureCoreQuestions(formId: string, existing: RegistrationQuestion[]) {
  const missing = CORE_QUESTIONS.filter((c) => !existing.some((q) => q.special === c.special));
  if (!missing.length) return existing;
  const { data: inserted } = await supabaseAdmin
    .from("registration_questions")
    .insert(missing.map((c) => ({
      form_id: formId, position: c.position, type: c.type, required: true,
      label: c.label, help: c.help, options: [], special: c.special, hide_after_wednesday: false,
    })) as never)
    .select("*");
  return [...existing, ...((inserted ?? []) as unknown as RegistrationQuestion[])];
}


// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RegistrationResponse = {
  id: string;
  form_id: string;
  email_contact: string | null;
  data: Record<string, any>;
  payment_status: "pending" | "paid" | "refunded" | "not_required";
  internal_notes: string | null;
  guests_count: number;
  cancelled_at: string | null;
  cancel_token: string;
  created_at: string;
};

// ---------------- PUBLIC ----------------

export type SeriesEdition = { id: string; slug: string; title: string; event_date: string | null };

/** An edition is open while its event date has not passed (and its deadline, if any). */
function isEditionOpen(f: { event_date: string | null; closes_at: string | null }, now = new Date()) {
  if (f.closes_at && new Date(f.closes_at) < now) return false;
  if (!f.event_date) return true;
  return new Date(f.event_date) >= now;
}

export const getPublishedForm = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().min(1).max(120), fecha: z.string().max(20).optional() }))
  .handler(async ({ data }) => {
    // Editions of a series share the same slug: load every published row for it.
    const { data: rowsBySlug } = await supabaseAdmin
      .from("registration_forms")
      .select("*")
      .eq("slug", data.slug)
      .eq("is_published", true)
      .order("event_date", { ascending: true, nullsFirst: false });
    const candidates = (rowsBySlug ?? []) as unknown as Array<RegistrationForm & { series_id?: string | null }>;
    if (candidates.length === 0) return { form: null, questions: [], responsesCount: 0, attendeesCount: 0, editions: [] as SeriesEdition[] };
    let f = candidates[0];
    let editions: SeriesEdition[] = [];
    const seriesId = candidates.find((c) => c.series_id)?.series_id ?? null;
    if (seriesId) {
      const { data: sib } = await supabaseAdmin
        .from("registration_forms")
        .select("*")
        .eq("series_id" as never, seriesId)
        .eq("is_published", true)
        .order("event_date", { ascending: true, nullsFirst: false });
      const all = (sib ?? []) as unknown as Array<RegistrationForm & { series_id: string }>;
      const open = all.filter((e) => isEditionOpen(e));
      editions = open.map((e) => ({ id: e.id, slug: e.slug, title: e.title, event_date: e.event_date }));
      const ymd = (d: string | null) => (d ? d.slice(0, 10).replace(/-/g, "") : "");
      const wanted = data.fecha ? open.find((e) => ymd(e.event_date) === data.fecha!.replace(/-/g, "")) : undefined;
      // Requested date → that edition; else next open one; else latest published edition.
      f = wanted ?? open[0] ?? [...all].sort((a, b) => String(b.event_date ?? "").localeCompare(String(a.event_date ?? "")))[0] ?? f;
    }
    const { data: questions } = await supabaseAdmin
      .from("registration_questions")
      .select("*")
      .eq("form_id", f.id)
      .order("position", { ascending: true });
    const { data: rows } = await supabaseAdmin
      .from("registration_responses")
      .select("guests_count, cancelled_at")
      .eq("form_id", f.id)
      .is("cancelled_at", null);
    const active = (rows ?? []) as Array<{ guests_count: number | null }>;
    const attendeesCount = active.reduce((n, r) => n + 1 + (r.guests_count ?? 0), 0);
    const all = sortQuestions(await ensureCoreQuestions(f.id, (questions ?? []) as unknown as RegistrationQuestion[]));
    const visible = all.filter((q) => isQuestionVisible(q, f.event_date));
    return {
      form: f,
      questions: visible,
      responsesCount: active.length,
      attendeesCount,
      editions,
    };
  });

/** Public catalog search for the "what do you want to play?" question. */
export const searchCatalogGames = createServerFn({ method: "POST" })
  .inputValidator(z.object({ q: z.string().max(80) }))
  .handler(async ({ data }) => {
    const term = data.q.trim();
    if (term.length < 2) return { games: [] as Array<{ id: string; title: string }> };
    const { data: rows } = await supabaseAdmin
      .from("bgg_games")
      .select("id, title, shelf")
      .eq("is_active", true)
      .not("shelf", "is", null)
      .not("shelf", "in", '("on_demand","restocking","especiales")')
      .ilike("title", `%${term}%`)
      .order("title", { ascending: true })
      .limit(15);
    return {
      games: ((rows ?? []) as Array<{ id: string; title: string }>).map((g) => ({
        id: g.id,
        title: g.title,
      })),
    };
  });

/**
 * Public game search for the "game_pick" question. Searches only the KLEFF
 * catalog (the games shown in /ludoteca) that have a real shelf location,
 * excluding "bajo pedido", "en reposición" and "especiales".
 */
export const searchGamesForPick = createServerFn({ method: "POST" })
  .inputValidator(z.object({ q: z.string().max(80) }))
  .handler(async ({ data }) => {
    const term = data.q.trim();
    type Game = { id: string; name: string; imageUrl: string | null; inCatalog: boolean };
    if (term.length < 2) return { games: [] as Game[] };

    const { data: rows, error } = await supabaseAdmin
      .from("bgg_games")
      .select("id, title, image_url")
      .eq("is_active", true)
      .not("shelf", "is", null)
      .not("shelf", "in", '("on_demand","restocking","especiales")')
      .ilike("title", `%${term}%`)
      .order("title", { ascending: true })
      .limit(10);
    if (error) throw new Error(error.message);

    const games: Game[] = ((rows ?? []) as Array<{ id: string; title: string; image_url: string | null }>)
      .map((g) => ({ id: g.id, name: g.title, imageUrl: g.image_url, inCatalog: true }));
    return { games };
  });


export const submitRegistration = createServerFn({ method: "POST" })
  .inputValidator(z.object({
    formId: z.string().uuid(),
    emailContact: z.string().email().max(255).optional(),
    guests: z.number().int().min(0).max(20).default(0),
    data: z.record(z.unknown()),
  }))
  .handler(async ({ data }) => {
    const { data: form } = await supabaseAdmin
      .from("registration_forms")
      .select("*")
      .eq("id", data.formId)
      .eq("is_published", true)
      .maybeSingle();
    if (!form) throw new Error("Formulario no disponible");
    const f = form as unknown as RegistrationForm;
    if (f.kind === "external" || f.external_mode) throw new Error("Este formulario es externo");
    if (f.closes_at && new Date(f.closes_at) < new Date()) {
      throw new Error("El plazo de inscripción ha finalizado");
    }
    if ((f as { series_id?: string | null }).series_id && f.event_date && new Date(f.event_date) < new Date()) {
      throw new Error("Esta edición ya se ha celebrado");
    }
    const guests = f.allow_guests ? Math.min(data.guests, f.max_guests_per_response) : 0;
    if (data.emailContact) {
      const { data: dup } = await supabaseAdmin
        .from("registration_responses")
        .select("id")
        .eq("form_id", f.id)
        .is("cancelled_at", null)
        .ilike("email_contact", data.emailContact.trim().replace(/[%_\\]/g, "\\$&"))
        .limit(1);
      if (dup && dup.length > 0) {
        throw new Error("Ya hay una inscripción con este correo electrónico en este evento. Si necesitas cambiarla, escríbenos a hola@kleff.es.");
      }
    }
    if (f.max_responses) {
      const { data: rows } = await supabaseAdmin
        .from("registration_responses")
        .select("guests_count")
        .eq("form_id", f.id)
        .is("cancelled_at", null);
      const taken = ((rows ?? []) as Array<{ guests_count: number | null }>)
        .reduce((n, r) => n + 1 + (r.guests_count ?? 0), 0);
      if (taken + 1 + guests > f.max_responses) {
        throw new Error("No quedan plazas suficientes disponibles");
      }
    }
    const { data: inserted, error } = await supabaseAdmin
      .from("registration_responses")
      .insert({
        form_id: f.id,
        email_contact: data.emailContact ?? null,
        guests_count: guests,
        data: data.data as never,
        payment_status: f.payment_required ? "pending" : "not_required",
      } as never)
      .select("id, cancel_token")
      .single();
    if (error) throw new Error(error.message);
    const row = inserted as { id: string; cancel_token: string };
    const responseId = row.id;

    // Fire-and-forget emails (never block the response)
    try {
      const { sendEmailSafe, TEAM_INBOX } = await import("@/lib/email/send.server");
      const { registrationTeamNotificationEmail } = await import("@/lib/email/templates.server");
      const { sendRegistrationEmail } = await import("@/lib/registrations-email.server");

      if (data.emailContact && f.send_confirmation_email !== false) {
        // Must be awaited: the serverless request ends as soon as we return.
        await sendRegistrationEmail("confirmation", f, {
          cancel_token: row.cancel_token,
          email_contact: data.emailContact,
          guests_count: guests,
          data: data.data as Record<string, unknown>,
        });
      }

      if (data.emailContact && f.reminder_enabled) {
        const { scheduleReminderEmails } = await import("@/lib/registrations-email.server");
        const ids = await scheduleReminderEmails(f, {
          cancel_token: row.cancel_token,
          email_contact: data.emailContact,
          guests_count: guests,
          data: data.data as Record<string, unknown>,
        });
        if (ids.length) {
          await supabaseAdmin
            .from("registration_responses")
            .update({ reminder_email_ids: ids } as never)
            .eq("id", responseId);
        }
      }

      const fp = f as unknown as { payment_required?: boolean; payment_reminder_enabled?: boolean; payment_reminder_hours?: number };
      if (data.emailContact && fp.payment_required && fp.payment_reminder_enabled) {
        const { sendPaymentReminderEmail } = await import("@/lib/registrations-email.server");
        const hours = fp.payment_reminder_hours === 48 ? 48 : 24;
        const id = await sendPaymentReminderEmail(f as never, {
          cancel_token: row.cancel_token,
          email_contact: data.emailContact,
          guests_count: guests,
          data: data.data as Record<string, unknown>,
        }, new Date(Date.now() + hours * 3600_000).toISOString());
        if (id) {
          await supabaseAdmin.from("registration_responses")
            .update({ payment_reminder_email_id: id } as never).eq("id", responseId);
        }
      }



      const { data: qRows } = await supabaseAdmin
        .from("registration_questions")
        .select("id, label, position, special")
        .eq("form_id", f.id)
        .order("position", { ascending: true });
      const answers = data.data as Record<string, unknown>;
      const fields = ((qRows ?? []) as Array<{ id: string; label: string; special: string | null }>)
        .map((q) => ({
          label: q.special === "game_pick" ? "Juegos solicitados" : q.label,
          value: q.special === "guests"
            ? (guests > 0 ? `+${guests}` : "Viene solo/a")
            : formatAnswer(answers[q.id]),
        }));

      const alert = registrationTeamNotificationEmail({
        formTitle: f.title,
        formId: f.id,
        responseId,
        emailContact: data.emailContact ?? null,
        guests,
        fields,
      });
      await sendEmailSafe({
        to: TEAM_INBOX,
        subject: alert.subject,
        html: alert.html,
        replyTo: data.emailContact ?? undefined,
        tags: [{ name: "type", value: "registration_team_alert" }],
      });
    } catch (err) {
      console.error("[registrations] email dispatch error:", err);
    }

    return {
      ok: true,
      responseId,
      cancelToken: row.cancel_token,
      confirmation: f.confirmation_message,
    };
  });

// ---------------- PUBLIC: cancellation ----------------

const tokenSchema = z.object({ token: z.string().uuid() });

export const getCancellationInfo = createServerFn({ method: "POST" })
  .inputValidator(tokenSchema)
  .handler(async ({ data }) => {
    const { data: row } = await supabaseAdmin
      .from("registration_responses")
      .select("id, form_id, guests_count, cancelled_at, email_contact")
      .eq("cancel_token", data.token)
      .maybeSingle();
    if (!row) return { found: false as const };
    const r = row as { id: string; form_id: string; guests_count: number | null; cancelled_at: string | null; email_contact: string | null };
    const { data: form } = await supabaseAdmin
      .from("registration_forms")
      .select("title, slug, event_date, event_location")
      .eq("id", r.form_id)
      .maybeSingle();
    const f = (form ?? { title: "", slug: "", event_date: null, event_location: null }) as {
      title: string; slug: string; event_date: string | null; event_location: string | null;
    };
    return {
      found: true as const,
      cancelled: !!r.cancelled_at,
      guests: r.guests_count ?? 0,
      email: r.email_contact,
      title: f.title,
      slug: f.slug,
      eventDate: f.event_date,
      eventLocation: f.event_location,
    };
  });

export const cancelRegistration = createServerFn({ method: "POST" })
  .inputValidator(tokenSchema)
  .handler(async ({ data }) => {
    const { data: row } = await supabaseAdmin
      .from("registration_responses")
      .select("id, form_id, guests_count, cancelled_at, email_contact, data, reminder_email_ids")
      .eq("cancel_token", data.token)
      .maybeSingle();
    if (!row) throw new Error("Inscripción no encontrada");
    const r = row as { id: string; form_id: string; guests_count: number | null; cancelled_at: string | null; email_contact: string | null; data: Record<string, unknown>; reminder_email_ids: string[] | null };
    if (r.cancelled_at) return { ok: true, alreadyCancelled: true };
    const { error } = await supabaseAdmin
      .from("registration_responses")
      .update({ cancelled_at: new Date().toISOString(), reminder_email_ids: [] } as never)
      .eq("id", r.id);
    if (error) throw new Error(error.message);

    try {
      const { cancelScheduledReminders } = await import("@/lib/registrations-email.server");
      await cancelScheduledReminders(Array.isArray(r.reminder_email_ids) ? r.reminder_email_ids : []);
    } catch (err) {
      console.error("[registrations] reminder cancellation error:", err);
    }


    try {
      const { data: form } = await supabaseAdmin
        .from("registration_forms")
        .select("id, title, notify_emails")
        .eq("id", r.form_id)
        .maybeSingle();
      const f = form as { id: string; title: string; notify_emails: string[] } | null;
      if (f) {
        const { sendEmailSafe, TEAM_INBOX } = await import("@/lib/email/send.server");
        const { registrationCancelTeamEmail } = await import("@/lib/email/templates.server");
        const { participantName } = await import("@/lib/registrations-email.server");
        const tpl = registrationCancelTeamEmail({
          formTitle: f.title,
          emailContact: r.email_contact,
          userName: participantName(r.data) ?? null,
          guests: r.guests_count ?? 0,
          formId: f.id,
        });
        const to = Array.from(new Set([...(f.notify_emails ?? []), TEAM_INBOX].map((e) => e.trim().toLowerCase()).filter(Boolean)));
        // Must be awaited: the worker stops once the response is returned.
        const sent = await sendEmailSafe({ to, subject: tpl.subject, html: tpl.html, tags: [{ name: "type", value: "registration_cancelled" }] });
        if (!sent) console.error("[registrations] cancel notification not delivered", { formId: f.id, to });
      }
    } catch (err) {
      console.error("[registrations] cancel notification error:", err);
    }
    return { ok: true, alreadyCancelled: false };
  });

// ---------------- ADMIN ----------------


export const adminListForms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { allowedFormIds } = await import("@/lib/permissions.server");
    const allowed = await allowedFormIds(context.userId);
    let query = supabaseAdmin
      .from("registration_forms")
      .select("id, slug, title, kind, is_published, external_mode, created_at, max_responses, closes_at, event_date, event_location, extra_sessions")
      .order("created_at", { ascending: false });
    if (allowed !== "all") query = query.in("id", allowed);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as unknown as Array<{ id: string; slug: string; title: string; kind: "form" | "external"; is_published: boolean; external_mode: string | null; created_at: string; max_responses: number | null; closes_at: string | null; event_date: string | null; event_location: string | null; extra_sessions: unknown }>;
    const ids = rows.map((d) => d.id);
    let participantCounts: Record<string, number> = {};
    if (ids.length) {
      const { data: rs } = await supabaseAdmin
        .from("registration_responses")
        .select("form_id, guests_count")
        .in("form_id", ids)
        .is("cancelled_at", null);
      participantCounts = ((rs ?? []) as Array<{ form_id: string; guests_count: number | null }>).reduce<Record<string, number>>((acc, r) => {
        acc[r.form_id] = (acc[r.form_id] ?? 0) + 1 + Math.max(0, r.guests_count ?? 0);
        return acc;
      }, {});
    }
    return { forms: rows.map((f) => ({ ...f, extra_sessions: normalizeExtraSessions(f.extra_sessions), participants: participantCounts[f.id] ?? 0 })) };
  });

export const adminCreateForm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
    title: z.string().min(1).max(200),
    kind: z.enum(["form", "external"]).default("form"),
    external_mode: z.enum(["redirect", "iframe"]).nullable().optional(),
    external_url: z.string().url().max(2000).nullable().optional(),
    /** Optional dates of a native event, in any order; the earliest becomes the main date. */
    sessions: z.array(z.object({
      starts_at: z.string().min(10).max(40),
      location: z.string().max(300).nullable().optional(),
    })).max(12).optional(),
  }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    // Validate slug doesn't collide with reserved built-in routes
    const reserved = new Set([
      "admin", "app", "login", "super-admin", "blog", "medios", "ludoteca",
      "contacto", "contacte", "contact", "about", "sobre-nosotros", "qui-som",
      "actividades", "activitats", "activities", "como-funciona", "com-funciona",
      "how-it-works", "catan", "torneos", "tornejos", "tournaments",
      "blood-on-the-clocktower", "roles-ocultos", "rols-ocults", "hidden-roles",
      "cookies", "privacidad", "privacitat", "privacy", "aviso-legal", "avis-legal",
      "legal-notice", "terminos", "termes", "terms", "inscripcion", "invite",
      "api", "ca", "en", "sitemap.xml", "robots.txt",
    ]);
    if (reserved.has(data.slug)) {
      throw new Error(`El slug «${data.slug}» está reservado por el sistema. Usa otro nombre.`);
    }
    // Check collision with other forms / pages
    const { data: existingForm } = await supabaseAdmin
      .from("registration_forms").select("id").eq("slug", data.slug).maybeSingle();
    if (existingForm) throw new Error(`Ya existe una inscripción con el slug «${data.slug}».`);
    const { data: existingPage } = await supabaseAdmin
      .from("content_pages").select("id").or(`slug_es.eq.${data.slug},slug_ca.eq.${data.slug},slug_en.eq.${data.slug}`).maybeSingle();
    if (existingPage) throw new Error(`Ya existe una página con el slug «${data.slug}».`);

    const insertData: Record<string, unknown> = {
      slug: data.slug,
      title: data.title,
      kind: data.kind,
    };
    if (data.kind === "external") {
      insertData.external_mode = data.external_mode ?? "redirect";
      insertData.external_url = data.external_url ?? null;
    } else if (data.sessions?.length) {
      const split = splitSessions(data.sessions);
      if (split.event_date) {
        Object.assign(insertData, split);
        const all = eventSessions(split);
        insertData.highlights = [
          { emoji: "🗓", label: "Fecha", text: all.map((s) => formatMadrid(s.start)).join(" · ") },
          ...(split.event_location ? [{ emoji: "📍", label: "Lugar", text: split.event_location }] : []),
        ];
      }
    }
    const { data: row, error } = await supabaseAdmin
      .from("registration_forms")
      .insert(insertData as never)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: (row as { id: string }).id };
  });

export const adminGetForm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { assertFormAccess, allowedFormIds } = await import("@/lib/permissions.server");
    await assertFormAccess(context.userId, data.id);
    const { data: form, error } = await supabaseAdmin
      .from("registration_forms").select("*").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    const { data: qs } = await supabaseAdmin
      .from("registration_questions").select("*").eq("form_id", data.id).order("position", { ascending: true });
    const seriesId = (form as { series_id?: string | null }).series_id;
    let editions: Array<SeriesEdition & { is_published: boolean }> = [];
    if (seriesId) {
      const allowed = await allowedFormIds(context.userId);
      const { data: sib } = await supabaseAdmin
        .from("registration_forms")
        .select("id, slug, title, event_date, is_published")
        .eq("series_id" as never, seriesId)
        .order("event_date", { ascending: true, nullsFirst: false });
      editions = ((sib ?? []) as Array<SeriesEdition & { is_published: boolean }>)
        .filter((e) => allowed === "all" || allowed.includes(e.id));
    }
    return {
      form: form as unknown as RegistrationForm & { series_id?: string | null },
      questions: sortQuestions(await ensureCoreQuestions(data.id, (qs ?? []) as unknown as RegistrationQuestion[])),
      editions,
    };
  });

/**
 * Creates a new edition of a native form: same configuration, questions and
 * emails, new date, no registrations. Editions share the series public link.
 */
export const adminDuplicateEdition = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), event_date: z.string().min(10) }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { data: base, error } = await supabaseAdmin
      .from("registration_forms").select("*").eq("id", data.id).single();
    if (error || !base) throw new Error(error?.message ?? "Evento no encontrado");
    const b = base as Record<string, unknown>;
    if (b.kind === "external") throw new Error("Solo los formularios nativos admiten ediciones");
    const seriesId = (b.series_id as string | null) ?? (b.id as string);
    if (!b.series_id) {
      await supabaseAdmin.from("registration_forms").update({ series_id: seriesId } as never).eq("id", b.id as string);
    }
    // Every edition of a series shares the root's public slug.
    const { data: root } = await supabaseAdmin
      .from("registration_forms").select("slug").eq("id", seriesId).maybeSingle();
    const slug = (root as { slug?: string } | null)?.slug ?? (b.slug as string);
    const clone: Record<string, unknown> = { ...b };
    for (const k of ["id", "created_at", "updated_at"]) delete clone[k];
    Object.assign(clone, {
      slug,
      series_id: seriesId,
      event_date: data.event_date,
      // A new edition is a new single date; its own extra dates are added in Ajustes.
      extra_sessions: [],
      thanks_sent_at: null,
      is_published: false,
      closes_at: null,
      reminder_sent_at: null,
      reminder_at: null,
    });
    // Keep the «Fecha» highlight in sync with the new date (it is regenerated in Ajustes).
    const { data: row, error: insErr } = await supabaseAdmin
      .from("registration_forms").insert(clone as never).select("id").single();
    if (insErr) throw new Error(insErr.message);
    const newId = (row as { id: string }).id;
    const { data: qs } = await supabaseAdmin
      .from("registration_questions").select("*").eq("form_id", data.id);
    const qrows = ((qs ?? []) as Array<Record<string, unknown>>).map((q) => {
      const c: Record<string, unknown> = { ...q, form_id: newId };
      delete c.id; delete c.created_at; delete c.updated_at;
      return c;
    });
    if (qrows.length) {
      const { error: qErr } = await supabaseAdmin.from("registration_questions").insert(qrows as never);
      if (qErr) throw new Error(qErr.message);
    }
    return { id: newId };
  });

/**
 * Copies a native form as an independent event (own link, not part of a series):
 * same configuration and questions, unpublished draft, no registrations.
 */
export const adminCopyForm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { data: base, error } = await supabaseAdmin
      .from("registration_forms").select("*").eq("id", data.id).single();
    if (error || !base) throw new Error(error?.message ?? "Evento no encontrado");
    const b = base as Record<string, unknown>;
    if (b.kind === "external") throw new Error("Solo se pueden copiar eventos con inscripción nativa");
    const baseSlug = `${String(b.slug).slice(0, 100)}-copia`;
    let slug = baseSlug;
    for (let n = 2; n < 100; n++) {
      const { data: clash } = await supabaseAdmin
        .from("registration_forms").select("id").eq("slug", slug).maybeSingle();
      if (!clash) break;
      slug = `${baseSlug}-${n}`;
    }
    const clone: Record<string, unknown> = { ...b };
    for (const k of ["id", "created_at", "updated_at"]) delete clone[k];
    Object.assign(clone, {
      slug,
      title: `${String(b.title ?? "")} (copia)`.slice(0, 200),
      series_id: null,
      is_published: false,
      reminder_sent_at: null,
      // The copy keeps its dates and places, and its thank-you email is pending again.
      thanks_sent_at: null,
    });
    const { data: row, error: insErr } = await supabaseAdmin
      .from("registration_forms").insert(clone as never).select("id").single();
    if (insErr) throw new Error(insErr.message);
    const newId = (row as { id: string }).id;
    const { data: qs } = await supabaseAdmin
      .from("registration_questions").select("*").eq("form_id", data.id);
    const qrows = ((qs ?? []) as Array<Record<string, unknown>>).map((q) => {
      const c: Record<string, unknown> = { ...q, form_id: newId };
      delete c.id; delete c.created_at; delete c.updated_at;
      return c;
    });
    if (qrows.length) {
      const { error: qErr } = await supabaseAdmin.from("registration_questions").insert(qrows as never);
      if (qErr) throw new Error(qErr.message);
    }
    return { id: newId };
  });

export const adminUpdateForm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    id: z.string().uuid(),
    patch: z.object({
      slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/).optional(),
      title: z.string().max(200).optional(),
      description: z.string().max(5000).nullable().optional(),
      description_html: z.string().max(60000).nullable().optional(),
      highlights: z.array(z.object({
        emoji: z.string().max(8).default(""),
        label: z.string().max(60),
        text: z.string().max(600),
      })).max(20).optional(),
      legal_info_html: z.string().max(60000).nullable().optional(),
      legal_info_enabled: z.boolean().optional(),
      cover_image_url: z.string().url().nullable().optional(),
      cover_position: z.string().max(50).optional(),
      external_iframe_height: z.number().int().min(400).max(20000).optional(),
      is_published: z.boolean().optional(),
      kind: z.enum(["form", "external"]).optional(),
      external_mode: z.enum(["redirect", "iframe"]).nullable().optional(),
      external_url: z.string().url().max(2000).nullable().optional(),
      payment_required: z.boolean().optional(),
      payment_amount_cents: z.number().int().min(0).nullable().optional(),
      payment_currency: z.string().length(3).optional(),
      payment_instructions: z.string().max(2000).nullable().optional(),
      payment_reminder_enabled: z.boolean().optional(),
      payment_reminder_hours: z.union([z.literal(24), z.literal(48)]).optional(),
      max_responses: z.number().int().min(1).nullable().optional(),
      closes_at: z.string().nullable().optional(),
      confirmation_message: z.string().max(2000).nullable().optional(),
      notify_emails: z.array(z.string().email()).max(10).optional(),
      event_date: z.string().nullable().optional(),
      event_location: z.string().max(300).nullable().optional(),
      extra_sessions: z.array(z.object({
        starts_at: z.string().min(10).max(40),
        location: z.string().max(300).nullable().optional(),
      })).max(11).optional(),
      allow_guests: z.boolean().optional(),
      max_guests_per_response: z.number().int().min(0).max(20).optional(),
      send_confirmation_email: z.boolean().optional(),
      confirmation_email_subject: z.string().max(200).nullable().optional(),
      confirmation_email_body: z.string().max(5000).nullable().optional(),
      reminder_enabled: z.boolean().optional(),
      reminder_at: z.string().nullable().optional(),
      reminder_subject: z.string().max(200).nullable().optional(),
      reminder_body: z.string().max(5000).nullable().optional(),
      reminder_offsets_hours: z.array(z.number().int().min(1).max(1440)).max(5).optional(),
    }),
  }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const patch: Record<string, unknown> = { ...data.patch };
    if (typeof patch["description_html"] === "string" || typeof patch["legal_info_html"] === "string") {
      const { sanitizeHtml } = await import("@/lib/sanitize.server");
      if (typeof patch["description_html"] === "string") patch["description_html"] = sanitizeHtml(patch["description_html"] as string);
      if (typeof patch["legal_info_html"] === "string") patch["legal_info_html"] = sanitizeHtml(patch["legal_info_html"] as string);
    }
    const REMINDER_FIELDS = [
      "event_date", "event_location", "extra_sessions", "title", "slug", "description",
      "reminder_subject", "reminder_body", "reminder_offsets_hours",
    ];
    const { data: before } = await supabaseAdmin
      .from("registration_forms").select("*").eq("id", data.id).maybeSingle();
    // Editions of a series share the public link: a slug change applies to the whole series.
    const mySeries = (before as unknown as { series_id: string | null } | null)?.series_id ?? null;
    if ("extra_sessions" in patch || "event_date" in patch) {
      const prevForm = (before ?? {}) as { event_date?: string | null; extra_sessions?: unknown };
      const nextDate = "event_date" in patch ? (patch["event_date"] as string | null) : prevForm.event_date ?? null;
      const nextExtras = normalizeExtraSessions("extra_sessions" in patch ? patch["extra_sessions"] : prevForm.extra_sessions);
      const problem = extraSessionsError(nextDate, nextExtras);
      if (problem) throw new Error(problem);
      if ("extra_sessions" in patch) patch["extra_sessions"] = nextExtras;
    }
    const newSlug = typeof patch["slug"] === "string" && before && patch["slug"] !== (before as { slug: string }).slug
      ? (patch["slug"] as string) : null;
    if (newSlug) {
      const { data: clashes } = await supabaseAdmin
        .from("registration_forms").select("id, series_id").eq("slug", newSlug).neq("id", data.id);
      const foreign = ((clashes ?? []) as unknown as Array<{ id: string; series_id: string | null }>)
        .some((c) => !mySeries || c.series_id !== mySeries);
      if (foreign) throw new Error(`Ya existe otra inscripción con el enlace «${newSlug}».`);
    }
    const { error } = await supabaseAdmin
      .from("registration_forms").update(patch as never).eq("id", data.id);
    if (error) throw new Error(error.message);
    if (newSlug && mySeries) {
      await supabaseAdmin.from("registration_forms").update({ slug: newSlug } as never).eq("series_id" as never, mySeries);
    }

    // If anything shown in the reminder changed, cancel queued reminders and reschedule them.
    let rescheduled = 0;
    const prev = (before ?? {}) as Record<string, unknown>;
    const differs = (k: string) =>
      k in patch && JSON.stringify(patch[k] ?? null) !== JSON.stringify(prev[k] ?? null);
    const changed = REMINDER_FIELDS.some(differs);
    const PAYMENT_FIELDS = [
      "event_date", "event_location", "extra_sessions", "title", "slug", "description",
      "payment_required", "payment_reminder_enabled", "payment_reminder_hours",
      "payment_amount_cents", "payment_currency", "payment_instructions",
    ];
    const paymentChanged = PAYMENT_FIELDS.some(differs);
    if (before && (changed || paymentChanged)) {
      const { data: after } = await supabaseAdmin
        .from("registration_forms").select("*").eq("id", data.id).maybeSingle();
      const { data: rows } = await supabaseAdmin
        .from("registration_responses")
        .select("id, cancel_token, email_contact, guests_count, data, reminder_email_ids, payment_reminder_email_id, payment_status, created_at")
        .eq("form_id", data.id)
        .is("cancelled_at", null);
      const { cancelScheduledReminders, scheduleReminderEmails, sendPaymentReminderEmail } =
        await import("@/lib/registrations-email.server");
      const fa = (after ?? {}) as { reminder_enabled?: boolean; payment_required?: boolean; payment_reminder_enabled?: boolean; payment_reminder_hours?: number };
      const list = (rows ?? []) as unknown as Array<{
        id: string; cancel_token: string; email_contact: string | null; guests_count: number | null;
        data: Record<string, unknown> | null; reminder_email_ids: string[] | null;
        payment_reminder_email_id: string | null; payment_status: string | null; created_at: string;
      }>;
      for (let i = 0; i < list.length; i += 5) {
        await Promise.allSettled(list.slice(i, i + 5).map(async (r) => {
          if (changed) {
            await cancelScheduledReminders(Array.isArray(r.reminder_email_ids) ? r.reminder_email_ids : []);
            const ids = fa.reminder_enabled === false ? [] : await scheduleReminderEmails(after as never, r);
            await supabaseAdmin.from("registration_responses")
              .update({ reminder_email_ids: ids } as never).eq("id", r.id);
            if (ids.length) rescheduled++;
          }
          if (paymentChanged && r.payment_reminder_email_id) {
            // Rendered HTML is frozen at scheduling time: always cancel and rebuild.
            await cancelScheduledReminders([r.payment_reminder_email_id]);
            let newId: string | null = null;
            const hours = fa.payment_reminder_hours === 48 ? 48 : 24;
            const at = new Date(new Date(r.created_at).getTime() + hours * 3600_000);
            if (fa.payment_required && fa.payment_reminder_enabled && r.payment_status === "pending"
              && at.getTime() > Date.now() + 60_000) {
              newId = await sendPaymentReminderEmail(after as never, r, at.toISOString());
            }
            await supabaseAdmin.from("registration_responses")
              .update({ payment_reminder_email_id: newId } as never).eq("id", r.id);
            if (newId) rescheduled++;
          }
        }));
      }
    }
    return { ok: true, rescheduled };
  });

export const adminDeleteForm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { error } = await supabaseAdmin.from("registration_forms").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminUpsertQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    id: z.string().uuid().optional(),
    form_id: z.string().uuid(),
    position: z.number().int().min(0).max(1000),
    type: questionTypeSchema,
    required: z.boolean(),
    label: z.string().max(300),
    help: z.string().max(1000).nullable().optional(),
    options: z.array(z.object({
      value: z.string().min(1).max(120),
      label: z.string().max(200),
    })).max(50).default([]),
    special: z.enum(["guests", "game_pick", "contact_email", "full_name", "phone"]).nullable().optional(),
    hide_after_wednesday: z.boolean().optional(),
  }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    if (data.id) {
      const { error } = await supabaseAdmin
        .from("registration_questions")
        .update({
          position: data.position, type: data.type, required: data.required,
          label: data.label, help: data.help,
          special: data.special ?? null,
          hide_after_wednesday: data.hide_after_wednesday ?? false,
          options: data.options as never,
        } as never)
        .eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    // Singleton specials must never be duplicated.
    if (data.special && ["guests", "game_pick", "contact_email", "full_name", "phone"].includes(data.special)) {
      const { data: dup } = await supabaseAdmin
        .from("registration_questions")
        .select("id")
        .eq("form_id", data.form_id)
        .eq("special", data.special)
        .limit(1)
        .maybeSingle();
      if (dup) return { id: (dup as { id: string }).id };
    }
    const { data: row, error } = await supabaseAdmin

      .from("registration_questions")
      .insert({
        form_id: data.form_id, position: data.position, type: data.type, required: data.required,
        label: data.label, help: data.help,
        special: data.special ?? null,
        hide_after_wednesday: data.hide_after_wednesday ?? false,
        options: data.options as never,
      } as never)
      .select("id").single();
    if (error) throw new Error(error.message);
    return { id: (row as { id: string }).id };
  });

export const adminDeleteQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { error } = await supabaseAdmin.from("registration_questions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminReorderQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ form_id: z.string().uuid(), orderedIds: z.array(z.string().uuid()).max(100) }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    await Promise.all(data.orderedIds.map((id, idx) =>
      supabaseAdmin.from("registration_questions")
        .update({ position: idx } as never)
        .eq("id", id).eq("form_id", data.form_id)
    ));
    return { ok: true };
  });

export const adminListResponses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ form_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { assertFormAccess } = await import("@/lib/permissions.server");
    await assertFormAccess(context.userId, data.form_id);
    const { data: rows, error } = await supabaseAdmin
      .from("registration_responses")
      .select("*")
      .eq("form_id", data.form_id)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { responses: (rows ?? []) as unknown as RegistrationResponse[] };
  });

export const adminUpdateResponse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    id: z.string().uuid(),
    payment_status: z.enum(["pending", "paid", "refunded", "not_required"]).optional(),
    internal_notes: z.string().max(2000).nullable().optional(),
    guests_count: z.number().int().min(0).max(20).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { getAdminAccess, hasPermission } = await import("@/lib/permissions.server");
    const { data: row, error: rowErr } = await supabaseAdmin
      .from("registration_responses")
      .select("form_id")
      .eq("id", data.id)
      .single();
    if (rowErr || !row) throw new Error("Inscripción no encontrada");
    const access = await getAdminAccess(context.userId);
    const formId = (row as { form_id: string }).form_id;
    if (!access.isSuperAdmin && !hasPermission(access, "inscripcion", { minNivel: "escritura", recursoId: formId })) {
      throw new Error("Forbidden: no tienes permiso de edición sobre esta inscripción");
    }
    const patch: Record<string, unknown> = {};
    if (data.payment_status) patch.payment_status = data.payment_status;
    if (data.internal_notes !== undefined) patch.internal_notes = data.internal_notes;
    if (data.guests_count !== undefined) patch.guests_count = data.guests_count;
    if (data.payment_status && data.payment_status !== "pending") {
      // Paid/refunded: cancel any queued payment reminder.
      const { data: cur } = await supabaseAdmin
        .from("registration_responses").select("payment_reminder_email_id").eq("id", data.id).maybeSingle();
      const rid = (cur as { payment_reminder_email_id?: string | null } | null)?.payment_reminder_email_id;
      if (rid) {
        const { cancelScheduledReminders } = await import("@/lib/registrations-email.server");
        await cancelScheduledReminders([rid]);
        patch.payment_reminder_email_id = null;
      }
    }
    const { error } = await supabaseAdmin.from("registration_responses").update(patch as never).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteResponse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: row } = await supabaseAdmin
      .from("registration_responses").select("form_id").eq("id", data.id).maybeSingle();
    const formId = (row as { form_id?: string } | null)?.form_id;
    const { getAdminAccess, hasPermission } = await import("@/lib/permissions.server");
    const access = await getAdminAccess(context.userId);
    if (!formId || (!access.isSuperAdmin && !hasPermission(access, "inscripcion", { minNivel: "escritura", recursoId: formId }))) {
      throw new Error("Forbidden: no tienes permiso de edición sobre esta inscripción");
    }
    const { error } = await supabaseAdmin.from("registration_responses").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Manually send the reminder email to every active registration (or a single one). */
export const adminSendReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ form_id: z.string().uuid(), response_id: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    const { getAdminAccess, hasPermission } = await import("@/lib/permissions.server");
    const access = await getAdminAccess(context.userId);
    if (!access.isSuperAdmin && !hasPermission(access, "inscripcion", { minNivel: "escritura", recursoId: data.form_id })) {
      throw new Error("Forbidden: no tienes permiso de edición sobre esta inscripción");
    }
    const { data: form } = await supabaseAdmin
      .from("registration_forms").select("*").eq("id", data.form_id).maybeSingle();
    if (!form) throw new Error("Formulario no encontrado");
    const f = form as unknown as RegistrationForm;
    let query = supabaseAdmin
      .from("registration_responses")
      .select("id, cancel_token, email_contact, guests_count, data")
      .eq("form_id", f.id)
      .is("cancelled_at", null)
      .not("email_contact", "is", null);
    if (data.response_id) query = query.eq("id", data.response_id);
    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);
    const list = (rows ?? []) as Array<{ cancel_token: string; email_contact: string | null; guests_count: number | null; data: Record<string, unknown> }>;
    const { sendRegistrationEmail } = await import("@/lib/registrations-email.server");
    for (const r of list) {
      await sendRegistrationEmail("reminder", f, r);
    }
    return { sent: list.length };
  });

/** Manually send the pending-payment reminder to everyone who hasn't paid yet. */
export const adminSendPaymentReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ form_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { getAdminAccess, hasPermission } = await import("@/lib/permissions.server");
    const access = await getAdminAccess(context.userId);
    if (!access.isSuperAdmin && !hasPermission(access, "inscripcion", { minNivel: "escritura", recursoId: data.form_id })) {
      throw new Error("Forbidden");
    }
    const { data: form } = await supabaseAdmin
      .from("registration_forms").select("*").eq("id", data.form_id).maybeSingle();
    if (!form) throw new Error("Formulario no encontrado");
    const { data: rows, error } = await supabaseAdmin
      .from("registration_responses")
      .select("id, cancel_token, email_contact, guests_count, data")
      .eq("form_id", data.form_id)
      .eq("payment_status", "pending")
      .is("cancelled_at", null)
      .not("email_contact", "is", null);
    if (error) throw new Error(error.message);
    const { sendPaymentReminderEmail } = await import("@/lib/registrations-email.server");
    let sent = 0;
    for (const r of (rows ?? []) as RecipientRow[]) {
      if (await sendPaymentReminderEmail(form as never, r)) sent++;
    }
    return { sent };
  });


type RecipientRow = {
  id: string;
  cancel_token: string;
  email_contact: string | null;
  guests_count: number | null;
  data: Record<string, unknown>;
};

async function loadFormOrThrow(formId: string): Promise<RegistrationForm> {
  const { data: form } = await supabaseAdmin
    .from("registration_forms").select("*").eq("id", formId).maybeSingle();
  if (!form) throw new Error("Formulario no encontrado");
  return form as unknown as RegistrationForm;
}

async function loadRecipients(formId: string, ids?: string[]): Promise<RecipientRow[]> {
  let query = supabaseAdmin
    .from("registration_responses")
    .select("id, cancel_token, email_contact, guests_count, data")
    .eq("form_id", formId)
    .is("cancelled_at", null)
    .not("email_contact", "is", null)
    .order("created_at", { ascending: true });
  if (ids && ids.length) query = query.in("id", ids);
  const { data: rows, error } = await query;
  if (error) throw new Error(error.message);
  return (rows ?? []) as unknown as RecipientRow[];
}

const SAMPLE_RECIPIENT: RecipientRow = {
  id: "00000000-0000-0000-0000-000000000000",
  cancel_token: "00000000-0000-0000-0000-000000000000",
  email_contact: "participante@ejemplo.com",
  guests_count: 1,
  data: { nombre: "Marta" },
};

/** Preview of the emails as the participant will receive them. */
export const adminPreviewEmails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ form_id: z.string().uuid(), response_id: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    const { getAdminAccess, hasPermission } = await import("@/lib/permissions.server");
    const access = await getAdminAccess(context.userId);
    if (!access.isSuperAdmin && !hasPermission(access, "inscripcion", { minNivel: "escritura", recursoId: data.form_id })) {
      throw new Error("Forbidden: no tienes permiso de edición sobre esta inscripción");
    }
    const f = await loadFormOrThrow(data.form_id);
    const { buildRegistrationEmail } = await import("@/lib/registrations-email.server");
    const { registrationEventEmail } = await import("@/lib/email/templates.server");
    let sample: RecipientRow = { ...SAMPLE_RECIPIENT, guests_count: f.allow_guests ? 1 : 0 };
    if (data.response_id) {
      const rows = await loadRecipients(f.id, [data.response_id]);
      if (rows[0]) sample = rows[0];
    }
    const make = (kind: "confirmation" | "reminder") => {
      const built = buildRegistrationEmail(kind, f, sample);
      return registrationEventEmail({ kind, formTitle: f.title, ...built });
    };
    return { confirmation: make("confirmation"), reminder: make("reminder") };
  });

// ---------------- COMUNICADOS ----------------

export type RegistrationAnnouncement = {
  id: string;
  form_id: string;
  subject: string;
  body_html: string;
  blocks: AnnouncementBlocks;
  recipients_count: number;
  failed_count: number;
  sent_at: string | null;
  created_at: string;
};

export type AnnouncementBlocks = {
  event_details?: boolean;
  calendar?: boolean;
  cancel?: boolean;
  form_link?: boolean;
};

const announcementBlocksSchema = z.object({
  event_details: z.boolean().optional(),
  calendar: z.boolean().optional(),
  cancel: z.boolean().optional(),
  form_link: z.boolean().optional(),
});

async function buildAnnouncement(
  f: RegistrationForm,
  recipient: RecipientRow,
  subject: string,
  bodyHtml: string,
  blocks: AnnouncementBlocks,
) {
  const { buildRegistrationEmail } = await import("@/lib/registrations-email.server");
  const { announcementEmail } = await import("@/lib/email/templates.server");
  const { renderTemplateText } = await import("@/lib/registrations-calendar");
  const built = buildRegistrationEmail("reminder", f, recipient);
  const vars = {
    nombre: built.userName ?? "",
    titulo: f.title,
    fecha: built.eventDateLabel ?? "",
    ubicacion: f.event_location ?? "",
    invitados: String(recipient.guests_count ?? 0),
  };
  return announcementEmail({
    formTitle: f.title,
    subject: renderTemplateText(subject, vars),
    bodyHtml: renderTemplateText(bodyHtml, vars),
    userName: built.userName ?? null,
    eventDateLabel: built.eventDateLabel,
    eventLocation: built.eventLocation,
    googleUrl: built.googleUrl,
    icsUrl: built.icsUrl,
    cancelUrl: built.cancelUrl,
    eventUrl: built.eventUrl,
    includeEventDetails: !!blocks.event_details,
    includeCalendar: !!blocks.calendar,
    includeCancel: !!blocks.cancel,
    includeFormLink: !!blocks.form_link,
  });
}

/** Renders the announcement exactly as the first recipient will receive it. */
export const adminPreviewAnnouncement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    form_id: z.string().uuid(),
    subject: z.string().min(1).max(200),
    body_html: z.string().max(20000),
    blocks: announcementBlocksSchema,
    response_ids: z.array(z.string().uuid()).optional(),
  }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const f = await loadFormOrThrow(data.form_id);
    const { sanitizeHtml } = await import("@/lib/sanitize.server");
    const recipients = await loadRecipients(f.id, data.response_ids);
    const sample = recipients[0] ?? { ...SAMPLE_RECIPIENT, guests_count: f.allow_guests ? 1 : 0 };
    const email = await buildAnnouncement(f, sample, data.subject, sanitizeHtml(data.body_html), data.blocks);
    return { ...email, recipients: recipients.length };
  });

/** Sends the announcement to every active registration (or the selected ones). */
export const adminSendAnnouncement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    form_id: z.string().uuid(),
    subject: z.string().min(1).max(200),
    body_html: z.string().max(20000),
    blocks: announcementBlocksSchema,
    response_ids: z.array(z.string().uuid()).optional(),
  }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const f = await loadFormOrThrow(data.form_id);
    const { sanitizeHtml } = await import("@/lib/sanitize.server");
    const { sendEmailSafe } = await import("@/lib/email/send.server");
    const body = sanitizeHtml(data.body_html);
    const recipients = await loadRecipients(f.id, data.response_ids);

    let sent = 0;
    let failed = 0;
    const BATCH = 5;
    for (let i = 0; i < recipients.length; i += BATCH) {
      const slice = recipients.slice(i, i + BATCH);
      const results = await Promise.allSettled(slice.map(async (r) => {
        const email = await buildAnnouncement(f, r, data.subject, body, data.blocks);
        const res = await sendEmailSafe({
          to: r.email_contact as string,
          subject: email.subject,
          html: email.html,
          tags: [{ name: "type", value: "registration_announcement" }],
        });
        if (!res) throw new Error("send failed");
        return res;
      }));
      for (const res of results) {
        if (res.status === "fulfilled") sent += 1;
        else failed += 1;
      }
    }

    await supabaseAdmin.from("registration_announcements").insert({
      form_id: f.id,
      subject: data.subject,
      body_html: body,
      blocks: data.blocks,
      recipients_count: sent,
      failed_count: failed,
      sent_at: new Date().toISOString(),
      created_by: context.userId,
    } as never);

    return { sent, failed };
  });

/** History of announcements sent for a registration form. */
export const adminListAnnouncements = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ form_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { data: rows, error } = await supabaseAdmin
      .from("registration_announcements")
      .select("*")
      .eq("form_id", data.form_id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return { announcements: (rows ?? []) as unknown as RegistrationAnnouncement[] };
  });

// ---------------- INVITE PAST REGISTRANTS ----------------

const inviteSchema = z.object({
  source_form_ids: z.array(z.string().uuid()).max(500),
  all_sources: z.boolean().default(false),
  include_cancelled: z.boolean().default(false),
  target: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("form"), form_id: z.string().uuid(), location: z.string().max(300).nullable().optional() }),
    z.object({ kind: z.literal("external"), url: z.string().url().max(1000), title: z.string().min(1).max(200), date_label: z.string().max(200).optional(), location: z.string().max(300).optional() }),
  ]),
  button_label: z.string().max(80).optional(),
  subject: z.string().max(200).default(""),
  body_html: z.string().max(20000).default(""),
});
type InviteInput = z.infer<typeof inviteSchema>;

async function resolveInvite(data: InviteInput) {
  const { buildInviteAudience, isSafeHttpUrl } = await import("@/lib/registrations-invite");
  const { siteUrl, participantName } = await import("@/lib/registrations-email.server");
  const { formatMadrid } = await import("@/lib/registrations-calendar");

  let target: { title: string; url: string; dateLabel: string | null; location: string | null; formId: string | null };
  if (data.target.kind === "form") {
    const f = await loadFormOrThrow(data.target.form_id);
    const override = data.target.location;
    target = {
      title: f.title,
      url: `${siteUrl()}/${f.slug}`,
      dateLabel: eventSessions(f).map((s) => formatMadrid(s.start)).join(" · ") || null,
      location: override !== undefined && override !== null ? override.trim() || null : f.event_location ?? null,
      formId: f.id,
    };
  } else {
    if (!isSafeHttpUrl(data.target.url)) throw new Error("Enlace externo no válido");
    target = { title: data.target.title, url: data.target.url, dateLabel: data.target.date_label?.trim() || null, location: data.target.location?.trim() || null, formId: null };
  }

  let q = supabaseAdmin.from("registration_responses").select("email_contact, data, created_at, cancelled_at, form_id").not("email_contact", "is", null);
  if (!data.all_sources) {
    if (!data.source_form_ids.length) return { target, audience: { recipients: [], found: 0, skippedRegistered: 0, skippedCancelled: 0, skippedExcluded: 0 } };
    q = q.in("form_id", data.source_form_ids);
  }
  const { data: rows, error } = await q.limit(20000);
  if (error) throw new Error(error.message);

  let registered: string[] = [];
  if (target.formId) {
    const { data: reg } = await supabaseAdmin.from("registration_responses").select("email_contact").eq("form_id", target.formId).is("cancelled_at", null);
    registered = ((reg ?? []) as Array<{ email_contact: string | null }>).map((r) => r.email_contact ?? "");
  }
  const { data: sup, error: suppressionError } = await supabaseAdmin.from("suppressed_emails").select("email");
  if (suppressionError) throw new Error("No se pudo comprobar la lista de exclusión; no se enviarán invitaciones");
  const suppressed = (sup ?? []).map((s) => s.email);

  const audience = buildInviteAudience(
    ((rows ?? []) as Array<{ email_contact: string | null; data: Record<string, unknown> | null; created_at: string; cancelled_at: string | null; form_id: string }>)
      .filter((r) => r.form_id !== target.formId)
      .map((r) => ({ email: r.email_contact, name: participantName(r.data) ?? null, created_at: r.created_at, cancelled: !!r.cancelled_at })),
    { includeCancelled: data.include_cancelled, alreadyRegistered: registered, suppressed },
  );
  return { target, audience };
}

async function buildInviteHtml(data: InviteInput, target: Awaited<ReturnType<typeof resolveInvite>>["target"], name: string | null) {
  const { renderInviteEmail } = await import("@/lib/registrations-invite");
  const { sanitizeHtml } = await import("@/lib/sanitize.server");
  return renderInviteEmail({
    name,
    bodyHtml: sanitizeHtml(data.body_html || ""),
    title: target.title,
    dateLabel: target.dateLabel,
    location: target.location,
    url: target.url,
    buttonLabel: data.button_label?.trim() || "Ver evento e inscribirme",
  });
}

/** Counts unique recipients and renders the invitation preview. */
export const adminPreviewInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(inviteSchema)
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { target, audience } = await resolveInvite(data);
    const html = await buildInviteHtml(data, target, audience.recipients[0]?.name ?? "Marta");
    return { html, recipients: audience.recipients.length, found: audience.found, skippedRegistered: audience.skippedRegistered, skippedCancelled: audience.skippedCancelled, skippedExcluded: audience.skippedExcluded, targetUrl: target.url };
  });

/** Sends one invitation per unique email. */
export const adminSendInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(inviteSchema)
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    if (!data.subject.trim()) throw new Error("Falta el asunto");
    const { sendEmailSafe } = await import("@/lib/email/send.server");
    const { target, audience } = await resolveInvite(data);
    let sent = 0;
    let failed = 0;
    const BATCH = 5;
    for (let i = 0; i < audience.recipients.length; i += BATCH) {
      const slice = audience.recipients.slice(i, i + BATCH);
      const results = await Promise.allSettled(slice.map(async (r) => {
        const html = await buildInviteHtml(data, target, r.name);
        const res = await sendEmailSafe({ to: r.email, subject: data.subject.trim(), html, tags: [{ name: "type", value: "registration_invite" }] });
        if (!res) throw new Error("send failed");
      }));
      for (const res of results) res.status === "fulfilled" ? (sent += 1) : (failed += 1);
    }
    if (target.formId) {
      await supabaseAdmin.from("registration_announcements").insert({
        form_id: target.formId,
        subject: `[Invitación] ${data.subject.trim()}`,
        body_html: data.body_html,
        blocks: {},
        recipients_count: sent,
        failed_count: failed,
        sent_at: new Date().toISOString(),
        created_by: context.userId,
      } as never);
    }
    return { sent, failed };
  });
