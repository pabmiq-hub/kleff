// Automatic Konektum event reminder (server-only). Called by the cron hook a few
// times within the daily 18:00 hour (to drain batches and retry failures); safe to repeat: each participant is
// claimed in kon_reminder_claims before sending, so nobody is reminded twice.
import { createClient } from "@/lib/kon-fn/client.server";
import { markInternalCall } from "@/lib/kon-fn/_shared/internalCall";
import { runKonFunction } from "@/lib/kon-fn/registry.server";
import { claimAction, isReminderDue, reminderDueAt, type ReminderClaimLike } from "@/konektum/lib/reminderSchedule";

/** Emails per run, so one run always finishes well inside the request limit. */
const BATCH = 40;

interface ClaimRow extends ReminderClaimLike {
  participant_id: string;
}

export async function dispatchKonReminders(now = new Date()): Promise<{ events: number; sent: number; failed: number }> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Backend not configured");
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const since = new Date(now.getTime() - 36 * 3600_000).toISOString().slice(0, 10);
  const { data: events, error } = await supabase
    .from("events")
    .select("id, date, event_time, reminder_mode, reminder_scheduled_at")
    .eq("status", "pending")
    .eq("is_test_event", false)
    .neq("reminder_mode", "manual")
    .gte("date", since);
  if (error) throw new Error(error.message);

  const out = { events: 0, sent: 0, failed: 0 };
  let budget = BATCH;

  for (const event of events ?? []) {
    if (budget <= 0) break;
    if (!isReminderDue(event, now)) continue;
    const due = reminderDueAt(event)!;
    const dueIso = due.toISOString();

    const [{ data: people, error: pErr }, { data: claims, error: cErr }] = await Promise.all([
      supabase
        .from("participants")
        .select("id, email, created_at")
        .eq("event_id", event.id)
        .is("cancelled_at", null)
        .eq("is_fake", false)
        .not("email", "is", null)
        // Whoever signs up after the reminder moment already gets the confirmation.
        .lte("created_at", dueIso),
      supabase.from("reminder_claims").select("participant_id, status, attempts, due_at, updated_at").eq("event_id", event.id),
    ]);
    if (pErr || cErr) {
      console.error("[kon-reminders] read failed", event.id, pErr?.message ?? cErr?.message);
      continue;
    }
    const byId = new Map<string, ClaimRow>((claims ?? []).map((c: ClaimRow) => [c.participant_id, c]));
    const claimed: string[] = [];
    const stamp = now.toISOString();

    for (const p of people ?? []) {
      if (claimed.length >= budget) break;
      if (!String(p.email ?? "").trim()) continue;
      const claim = byId.get(p.id);
      const action = claimAction(claim, due, now);
      if (action === "skip") continue;
      if (action === "insert") {
        const { data: row } = await supabase
          .from("reminder_claims")
          .upsert(
            { event_id: event.id, participant_id: p.id, status: "pending", attempts: 1, due_at: dueIso, updated_at: stamp },
            { onConflict: "event_id,participant_id", ignoreDuplicates: true },
          )
          .select("participant_id");
        if (row?.length) claimed.push(p.id);
      } else {
        const sameDue = claim!.due_at != null && new Date(claim!.due_at).getTime() === due.getTime();
        // Compare-and-swap on the previous stamp: a concurrent run loses the claim.
        const { data: row } = await supabase
          .from("reminder_claims")
          .update({ status: "pending", attempts: sameDue ? claim!.attempts + 1 : 1, due_at: dueIso, updated_at: stamp, sent_at: null })
          .eq("event_id", event.id)
          .eq("participant_id", p.id)
          .eq("updated_at", claim!.updated_at)
          .select("participant_id");
        if (row?.length) claimed.push(p.id);
      }
    }
    if (!claimed.length) continue;
    out.events++;
    budget -= claimed.length;

    const ok = new Set<string>();
    try {
      const req = markInternalCall(
        new Request("https://kleff.es/api/public/kon/send-reminder-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event_id: event.id, participant_ids: claimed, reminder_type: "event" }),
        }),
      );
      const res = await runKonFunction("send-reminder-email", req);
      const body = (await res.json().catch(() => null)) as { results?: { id: string; success: boolean }[]; error?: string } | null;
      if (!res.ok) console.error("[kon-reminders] send failed", event.id, res.status, body?.error);
      for (const r of body?.results ?? []) if (r.success) ok.add(r.id);
    } catch (err) {
      console.error("[kon-reminders] send threw", event.id, err);
    }

    const sentIds = claimed.filter((id) => ok.has(id));
    const failedIds = claimed.filter((id) => !ok.has(id));
    const done = new Date().toISOString();
    if (sentIds.length) {
      await supabase.from("reminder_claims").update({ status: "sent", sent_at: done, updated_at: done })
        .eq("event_id", event.id).in("participant_id", sentIds);
    }
    if (failedIds.length) {
      await supabase.from("reminder_claims").update({ status: "retry", updated_at: done })
        .eq("event_id", event.id).in("participant_id", failedIds);
    }
    out.sent += sentIds.length;
    out.failed += failedIds.length;
  }
  return out;
}
