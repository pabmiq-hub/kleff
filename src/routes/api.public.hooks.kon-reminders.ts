import { createFileRoute } from "@tanstack/react-router";

// Public cron hook: idempotent. Sends the automatic Konektum event reminders
// that are due and re-schedules registration-form reminders that were lost.
// Returns counts only.
export const Route = createFileRoute("/api/public/hooks/kon-reminders")({
  server: {
    handlers: {
      POST: async () => {
        const result: Record<string, unknown> = { ok: true };
        try {
          const { dispatchKonReminders } = await import("@/lib/kon-reminders.server");
          result.konektum = await dispatchKonReminders();
        } catch (err) {
          console.error("[kon-reminders]", err);
          result.ok = false;
        }
        try {
          const { repairRegistrationReminders } = await import("@/lib/registrations-email.server");
          result.registrations = await repairRegistrationReminders();
        } catch (err) {
          console.error("[registration-reminders]", err);
          result.ok = false;
        }
        return Response.json(result, { status: result.ok ? 200 : 500 });
      },
    },
  },
});
