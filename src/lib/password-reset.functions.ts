import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Evita que se pueda llenar el buzón de alguien pidiendo enlaces sin parar.
const RESEND_WAIT_MS = 2 * 60 * 1000;

/**
 * Envía el enlace para cambiar la contraseña. Responde siempre igual, exista o
 * no la cuenta, para no revelar quién es socio.
 */
export const requestPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: z.string().trim().email().max(255), locale: z.enum(["es", "ca", "en"]) }).parse(input))
  .handler(async ({ data }) => {
    const done = { ok: true as const };
    const email = data.email.toLowerCase();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { existingAccountForEmail } = await import("@/lib/member-invite.server");

    const { userId } = await existingAccountForEmail(email);
    if (!userId) return done;

    const { data: account } = await supabaseAdmin.auth.admin.getUserById(userId);
    const lastSent = account.user?.recovery_sent_at;
    if (lastSent && Date.now() - new Date(lastSent).getTime() < RESEND_WAIT_MS) return done;

    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email });
    if (error) throw new Error(error.message);

    const { sendEmailSafe } = await import("@/lib/email/send.server");
    const { passwordResetEmail } = await import("@/lib/email/member-emails.server");
    const origin = process.env["SITE_URL"] || "https://kleff.es";
    // El código va tras "#": no llega a los registros del servidor ni a las analíticas.
    const { subject, html } = passwordResetEmail({
      resetUrl: `${origin}/restablecer#token=${link.properties.hashed_token}&lang=${data.locale}`,
      locale: data.locale,
    });
    await sendEmailSafe({ to: email, subject, html, tags: [{ name: "type", value: "password-reset" }] });
    return done;
  });
