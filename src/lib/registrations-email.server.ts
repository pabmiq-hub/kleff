// Server-only helpers to build & send registration emails (confirmation / reminder).
import {
  buildIcs,
  formatMadrid,
  googleCalendarUrl,
  renderTemplateText,
} from "@/lib/registrations-calendar";

export interface EmailFormLike {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  event_date?: string | null;
  event_location?: string | null;
  confirmation_message?: string | null;
  confirmation_email_subject?: string | null;
  confirmation_email_body?: string | null;
  reminder_subject?: string | null;
  reminder_body?: string | null;
  reminder_offsets_hours?: number[] | null;
}

export interface EmailResponseLike {
  cancel_token: string;
  email_contact?: string | null;
  guests_count?: number | null;
  data?: Record<string, unknown> | null;
}

export function siteUrl(): string {
  return (process.env.PUBLIC_APP_URL ?? "https://www.kleff.es").replace(/\/$/, "");
}

export function participantName(data?: Record<string, unknown> | null): string | undefined {
  if (!data) return undefined;
  for (const key of Object.keys(data)) {
    if (/nom|name/i.test(key)) {
      const v = data[key];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
  }
  return undefined;
}

export const DEFAULT_CONFIRMATION_BODY =
  "Hemos recibido tu inscripción a {{titulo}}. ¡Ya tienes tu plaza reservada!";
export const DEFAULT_REMINDER_BODY =
  "Te recordamos que {{titulo}} es muy pronto. ¡Te esperamos!";

export function templateVars(form: EmailFormLike, name?: string, guests = 0) {
  return {
    nombre: name ?? "",
    titulo: form.title,
    fecha: form.event_date ? formatMadrid(form.event_date) : "",
    ubicacion: form.event_location ?? "",
    invitados: String(guests),
  };
}

export function buildRegistrationEmail(
  kind: "confirmation" | "reminder",
  form: EmailFormLike,
  response: EmailResponseLike,
) {
  const name = participantName(response.data);
  const guests = response.guests_count ?? 0;
  const vars = templateVars(form, name, guests);
  const site = siteUrl();

  const rawBody =
    kind === "confirmation"
      ? form.confirmation_email_body || form.confirmation_message || DEFAULT_CONFIRMATION_BODY
      : form.reminder_body || DEFAULT_REMINDER_BODY;
  const rawSubject =
    kind === "confirmation"
      ? form.confirmation_email_subject || `Inscripción confirmada — {{titulo}}`
      : form.reminder_subject || `Recordatorio — {{titulo}}`;

  const start = form.event_date ? new Date(form.event_date) : null;
  const hasDate = !!start && !Number.isNaN(start.getTime());

  return {
    subject: renderTemplateText(rawSubject, vars),
    intro: renderTemplateText(rawBody, vars),
    userName: name,
    eventDateLabel: hasDate ? formatMadrid(start as Date) : null,
    eventLocation: form.event_location ?? null,
    guests,
    googleUrl: hasDate
      ? googleCalendarUrl({
          title: form.title,
          start: start as Date,
          location: form.event_location ?? undefined,
          description: form.description ?? undefined,
          url: `${site}/${form.slug}`,
        })
      : null,
    icsUrl: hasDate ? `${site}/api/public/registro-ics/${response.cancel_token}` : null,
    cancelUrl: `${site}/inscripcion/baja/${response.cancel_token}`,
    eventUrl: `${site}/${form.slug}`,
  };
}

export function icsForResponse(form: EmailFormLike, token: string): string | null {
  if (!form.event_date) return null;
  const start = new Date(form.event_date);
  if (Number.isNaN(start.getTime())) return null;
  return buildIcs({
    title: form.title,
    start,
    location: form.event_location ?? undefined,
    description: form.description ?? undefined,
    url: `${siteUrl()}/${form.slug}`,
    uid: `${token}@kleff.es`,
  });
}

export async function sendRegistrationEmail(
  kind: "confirmation" | "reminder",
  form: EmailFormLike,
  response: EmailResponseLike,
): Promise<void> {
  if (!response.email_contact) return;
  const { sendEmailSafe } = await import("@/lib/email/send.server");
  const { registrationEventEmail } = await import("@/lib/email/templates.server");
  const built = buildRegistrationEmail(kind, form, response);
  const tpl = registrationEventEmail({ kind, formTitle: form.title, ...built });
  await sendEmailSafe({
    to: response.email_contact,
    subject: tpl.subject,
    html: tpl.html,
    tags: [{ name: "type", value: `registration_${kind}` }],
  });
}

/** Default reminder offsets (hours before the event) when the admin sets none. */
export const REMINDER_OFFSETS_HOURS = [72, 48, 24] as const;

/** Normalizes an admin-provided list of hours-before-the-event values. */
export function normalizeReminderOffsets(value: unknown): number[] {
  const list = Array.isArray(value) ? value : [];
  const cleaned = list
    .map((v) => Math.round(Number(v)))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 24 * 60);
  const unique = Array.from(new Set(cleaned)).sort((a, b) => b - a).slice(0, 5);
  return unique.length ? unique : [...REMINDER_OFFSETS_HOURS];
}

/** The email provider only accepts scheduling up to 30 days ahead. */
const SCHEDULE_HORIZON_MS = 29 * 24 * 3600_000;

/** True when a reminder moment is still ahead and close enough to be scheduled. */
export function isSchedulableReminder(at: number, now: number): boolean {
  return at > now + 60_000 && at <= now + SCHEDULE_HORIZON_MS;
}

/** How many reminders a sign-up should have scheduled right now. */
export function expectedScheduledReminders(eventDate: string | null | undefined, offsets: unknown, now: number): number {
  if (!eventDate) return 0;
  const start = new Date(eventDate).getTime();
  if (Number.isNaN(start)) return 0;
  return normalizeReminderOffsets(offsets).filter((h) => isSchedulableReminder(start - h * 3600_000, now)).length;
}

/**
 * Safety net run by the cron hook: sign-ups of forms with the automatic
 * reminder on that have fewer reminders scheduled than they should (the
 * event was more than 30 days away, or scheduling failed) get them
 * re-scheduled. Bounded per run; never touches cancelled sign-ups.
 */
export async function repairRegistrationReminders(limit = 25): Promise<{ repaired: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const now = Date.now();
  const { data: forms, error } = await supabaseAdmin
    .from("registration_forms")
    .select("*")
    .eq("reminder_enabled", true)
    .gt("event_date", new Date(now).toISOString());
  if (error) throw new Error(error.message);
  let repaired = 0;
  let attempted = 0;
  for (const form of (forms ?? []) as unknown as (EmailFormLike & { id: string })[]) {
    if (attempted >= limit) break;
    const expected = expectedScheduledReminders(form.event_date, form.reminder_offsets_hours, now);
    if (!expected) continue;
    const { data: rows } = await supabaseAdmin
      .from("registration_responses")
      .select("id, cancel_token, email_contact, guests_count, data, reminder_email_ids")
      .eq("form_id", form.id)
      .is("cancelled_at", null)
      .not("email_contact", "is", null);
    for (const r of (rows ?? []) as unknown as (EmailResponseLike & { id: string; reminder_email_ids: string[] | null })[]) {
      if (attempted >= limit) break;
      const current = Array.isArray(r.reminder_email_ids) ? r.reminder_email_ids : [];
      if (current.length >= expected) continue;
      attempted++;
      await cancelScheduledReminders(current);
      const ids = await scheduleReminderEmails(form, r);
      await supabaseAdmin.from("registration_responses").update({ reminder_email_ids: ids } as never).eq("id", r.id);
      if (ids.length) repaired++;
    }
  }
  return { repaired };
}

/**
 * Schedules reminder emails at the offsets configured by the admin, directly
 * with the email provider. Returns the scheduled email IDs for later cancellation.
 */
export async function scheduleReminderEmails(
  form: EmailFormLike,
  response: EmailResponseLike,
): Promise<string[]> {
  if (!response.email_contact || !form.event_date) return [];
  const start = new Date(form.event_date);
  if (Number.isNaN(start.getTime())) return [];
  const { sendEmailSafe } = await import("@/lib/email/send.server");
  const { registrationEventEmail } = await import("@/lib/email/templates.server");
  const built = buildRegistrationEmail("reminder", form, response);
  const tpl = registrationEventEmail({ kind: "reminder", formTitle: form.title, ...built });
  const ids: string[] = [];
  const now = Date.now();
  for (const hours of normalizeReminderOffsets(form.reminder_offsets_hours)) {
    const at = new Date(start.getTime() - hours * 3600_000);
    if (!isSchedulableReminder(at.getTime(), now)) continue;
    const res = await sendEmailSafe({
      to: response.email_contact,
      subject: tpl.subject,
      html: tpl.html,
      scheduledAt: at.toISOString(),
      tags: [{ name: "type", value: `registration_reminder_${hours}h` }],
    });
    if (res?.id) ids.push(res.id);
  }
  return ids;
}

/** Cancels previously scheduled reminder emails. Never throws. */
export async function cancelScheduledReminders(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const { cancelScheduledEmail } = await import("@/lib/email/send.server");
  await Promise.all(ids.map((id) => cancelScheduledEmail(id)));
}

/**
 * Sends (or schedules, when scheduledAt is given) the pending-payment reminder.
 * Returns the email id, or null if nothing was sent.
 */
export async function sendPaymentReminderEmail(
  form: EmailFormLike & {
    payment_amount_cents?: number | null;
    payment_currency?: string | null;
    payment_instructions?: string | null;
  },
  response: EmailResponseLike,
  scheduledAt?: string,
): Promise<string | null> {
  if (!response.email_contact) return null;
  const { sendEmailSafe } = await import("@/lib/email/send.server");
  const { registrationEventEmail } = await import("@/lib/email/templates.server");
  const built = buildRegistrationEmail("reminder", form, response);
  const people = 1 + (response.guests_count ?? 0);
  let amount = "";
  if (form.payment_amount_cents) {
    const total = (form.payment_amount_cents * people) / 100;
    amount = new Intl.NumberFormat("es-ES", { style: "currency", currency: form.payment_currency || "EUR" }).format(total);
  }
  const intro = [
    `Aún no nos consta el pago de tu inscripción a ${form.title}.`,
    amount ? `Importe pendiente: ${amount}${people > 1 ? ` (${people} plazas)` : ""}.` : "",
    form.payment_instructions ? `Cómo pagar: ${form.payment_instructions}` : "",
    "Si ya lo has hecho, ignora este mensaje. ¡Gracias!",
  ].filter(Boolean).join("\n\n");
  const tpl = registrationEventEmail({
    kind: "reminder",
    formTitle: form.title,
    ...built,
    subject: `Pago pendiente — ${form.title}`,
    intro,
    googleUrl: null,
    icsUrl: null,
  });
  const res = await sendEmailSafe({
    to: response.email_contact,
    subject: tpl.subject,
    html: tpl.html,
    scheduledAt,
    tags: [{ name: "type", value: "registration_payment_reminder" }],
  });
  return res?.id ?? null;
}
