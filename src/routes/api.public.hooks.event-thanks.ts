import { createFileRoute } from "@tanstack/react-router";

// Public cron hook: idempotent, only sends thank-you emails that are due
// (12:00 Madrid the day after each event), and claims each event once. It also sends the
// Solidario closing emails and prize pick-up reminders that are due, claiming each recipient once.
export const Route = createFileRoute("/api/public/hooks/event-thanks")({
  server: {
    handlers: {
      POST: async () => {
        const result: Record<string, unknown> = { ok: true };
        try {
          const { dispatchEventThanks } = await import("@/lib/registrations-thanks.server");
          Object.assign(result, await dispatchEventThanks());
        } catch (err) {
          console.error("[event-thanks]", err);
          result["ok"] = false;
        }
        // Correo de cierre de Solidario: como máximo un paquete diario por edición. Solo devuelve recuentos.
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { dispatchClosing } = await import("@/lib/solidario-closing.server");
          result["solidario"] = await dispatchClosing(supabaseAdmin);
        } catch (err) {
          console.error("[solidario-closing]", err);
          result["ok"] = false;
        }
        // Recordatorio de recogida de premios de Solidario: solo a quien aún tiene premios sin retirar.
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { dispatchPickup } = await import("@/lib/solidario-pickup.server");
          result["solidarioPickup"] = await dispatchPickup(supabaseAdmin);
        } catch (err) {
          console.error("[solidario-pickup]", err);
          result["ok"] = false;
        }
        return Response.json(result, { status: result["ok"] ? 200 : 500 });
      },
    },
  },
});
