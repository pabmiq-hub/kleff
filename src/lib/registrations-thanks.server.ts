import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { thanksSendAt } from "@/lib/registrations-thanks";
import { lastEventDate } from "@/lib/registrations-sessions";

export async function dispatchEventThanks(): Promise<{ events: number; sent: number }> {
  const now = new Date();
  const since = now.getTime() - 7 * 86400_000;
  // The thank-you goes out after the LAST date; an event with several dates
  // may have started long before, so look back further for its first date.
  const firstSince = new Date(now.getTime() - 120 * 86400_000).toISOString();
  const { data: forms, error } = await supabaseAdmin
    .from("registration_forms")
    .select("id, title, event_date, extra_sessions, thanks_sent_at" as never)
    .gte("event_date", firstSince)
    .lte("event_date", now.toISOString())
    .is("thanks_sent_at" as never, null);
  if (error) throw new Error(error.message);

  const { sendEmailSafe } = await import("@/lib/email/send.server");
  const { eventThanksEmail } = await import("@/lib/email/templates.server");
  const { participantName } = await import("@/lib/registrations-email.server");

  let events = 0;
  let sent = 0;
  for (const f of (forms ?? []) as unknown as Array<{ id: string; title: string; event_date: string; extra_sessions: unknown }>) {
    const last = lastEventDate(f);
    // Same window as before, measured from the last date: never revive old events.
    if (!last || last.getTime() < since || last.getTime() > now.getTime()) continue;
    if (thanksSendAt(last).getTime() > now.getTime()) continue;
    // Claim atomically so overlapping runs never double-send.
    const { data: claimed } = await supabaseAdmin
      .from("registration_forms")
      .update({ thanks_sent_at: now.toISOString() } as never)
      .eq("id", f.id)
      .is("thanks_sent_at" as never, null)
      .select("id");
    if (!claimed?.length) continue;
    events++;
    const { data: rows } = await supabaseAdmin
      .from("registration_responses")
      .select("email_contact, data")
      .eq("form_id", f.id)
      .is("cancelled_at", null);
    const hasRecipient = ((rows ?? []) as Array<{ email_contact: string | null }>).some((r) => r.email_contact?.trim());
    if (!hasRecipient) {
      // Nobody to thank yet (e.g. a fresh copy still holding its old dates): leave it pending.
      await supabaseAdmin.from("registration_forms").update({ thanks_sent_at: null } as never).eq("id", f.id);
      events--;
      continue;
    }
    const seen = new Set<string>();
    for (const r of (rows ?? []) as Array<{ email_contact: string | null; data: Record<string, unknown> }>) {
      const to = r.email_contact?.trim().toLowerCase();
      if (!to || seen.has(to)) continue;
      seen.add(to);
      const tpl = eventThanksEmail({ formTitle: f.title, userName: participantName(r.data) ?? null });
      const res = await sendEmailSafe({ to, subject: tpl.subject, html: tpl.html, tags: [{ name: "type", value: "registration_thanks" }] });
      if (res) sent++;
    }
  }
  return { events, sent };
}
