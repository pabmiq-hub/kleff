import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Datos de pago del socio con sesión, o null si no tiene la cuota pendiente. */
export const getMyDuesNotice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { cuotaPendiente } = await import("@/lib/member-dues");
    const { duesPayment } = await import("@/lib/member-payment.server");
    // cuotas_socios no está en los tipos generados.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;
    const { data: profile } = await db
      .from("profiles")
      .select("username")
      .eq("id", context.userId)
      .maybeSingle();
    if (!profile?.username) return null;
    const { data: cuotas, error } = await db
      .from("cuotas_socios")
      .select("anio, estado, fecha_pago")
      .eq("socio_id", context.userId);
    // Sin datos fiables es mejor no reclamar nada.
    if (error || !cuotaPendiente(cuotas ?? [])) return null;
    return duesPayment(profile.username as string);
  });
