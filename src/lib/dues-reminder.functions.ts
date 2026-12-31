import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const TEMPLATE = "dues-reminder";

type Recipient = {
  id: string;
  fullName: string;
  username: string;
  email: string;
  locale: "es" | "ca" | "en";
  lastSentAt: string | null;
};

/** Socios con la cuota pendiente y correo conocido. Solo para super admin. */
async function pendingRecipients(userId: string): Promise<Recipient[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { cuotaPendiente } = await import("@/lib/member-dues");
  // Varias de estas tablas no están en los tipos generados.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabaseAdmin as any;

  const { data: admin } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "super_admin")
    .maybeSingle();
  if (!admin) throw new Error("No autorizado");

  const { data: profiles, error } = await db
    .from("profiles")
    .select("id, username, full_name, preferred_locale")
    .order("member_number", { ascending: true });
  if (error) throw new Error(error.message);
  // Sin las cuotas no se puede saber quién debe: mejor no enviar nada.
  const { data: cuotas, error: duesError } = await db
    .from("cuotas_socios")
    .select("socio_id, anio, estado, fecha_pago");
  if (duesError) throw new Error(duesError.message);

  const { data: users, error: usersError } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) throw new Error(usersError.message);
  const emails = new Map((users?.users ?? []).map((u) => [u.id, u.email]));

  const { data: log } = await db
    .from("email_send_log")
    .select("recipient_email, created_at")
    .eq("template_name", TEMPLATE)
    .eq("status", "sent")
    .order("created_at", { ascending: true });
  const sent = new Map<string, string>(
    (log ?? []).map((l: { recipient_email: string; created_at: string }) => [l.recipient_email, l.created_at]),
  );

  type Cuota = { socio_id: string; anio: number; estado: string; fecha_pago: string | null };
  type Profile = { id: string; username: string; full_name: string; preferred_locale: string | null };
  return ((profiles ?? []) as Profile[]).flatMap((p) => {
    const email = emails.get(p.id);
    if (!email || !cuotaPendiente(((cuotas ?? []) as Cuota[]).filter((c) => c.socio_id === p.id))) return [];
    const locale = p.preferred_locale === "ca" || p.preferred_locale === "en" ? p.preferred_locale : "es";
    return [{ id: p.id, fullName: p.full_name, username: p.username, email, locale, lastSentAt: sent.get(email) ?? null }];
  });
}

export const listDuesReminderRecipients = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ recipients: await pendingRecipients(context.userId) }));

export const sendDuesReminders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ ids: z.array(z.string().uuid()).min(1).max(500) }).parse(input))
  .handler(async ({ data, context }) => {
    // Se recalcula en el servidor: nadie que ya haya pagado recibe el correo.
    const wanted = new Set(data.ids);
    const recipients = (await pendingRecipients(context.userId)).filter((r) => wanted.has(r.id));

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { duesReminderEmail } = await import("@/lib/email/member-emails.server");
    const { duesPayment } = await import("@/lib/member-payment.server");
    const { sendEmail } = await import("@/lib/email/send.server");
    const origin = process.env["SITE_URL"] || "https://kleff.es";

    let sent = 0;
    const failed: string[] = [];
    for (const r of recipients) {
      const mail = duesReminderEmail({
        fullName: r.fullName,
        locale: r.locale,
        appUrl: `${origin}/app`,
        payment: duesPayment(r.username),
      });
      try {
        await sendEmail({ to: r.email, ...mail, tags: [{ name: "type", value: TEMPLATE }] });
        sent += 1;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabaseAdmin as any)
          .from("email_send_log")
          .insert({ template_name: TEMPLATE, recipient_email: r.email, status: "sent" });
      } catch {
        failed.push(r.email);
      }
    }
    return { sent, failed };
  });
