import { createHash, randomBytes } from "crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendEmailSafe } from "@/lib/email/send.server";
import { memberInvitationEmail } from "@/lib/email/member-emails.server";
import type { MemberLocale } from "@/lib/member-area";
import { inviteDecision, type InviteDecision } from "@/lib/member-invite";
import { normalizeEmail } from "@/lib/membership";

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function generateInviteToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export async function existingAccountForEmail(
  email: string,
): Promise<{ userId: string | null; decision: InviteDecision }> {
  const target = normalizeEmail(email);
  const { data: usersList, error } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (error) throw new Error(error.message);
  const user = usersList.users.find((u) => u.email?.toLowerCase() === target);
  if (!user) return { userId: null, decision: "new" };
  const [{ data: profile, error: pErr }, { data: roles, error: rErr }] = await Promise.all([
    supabaseAdmin.from("profiles").select("id").eq("id", user.id).maybeSingle(),
    supabaseAdmin.from("user_roles").select("role").eq("user_id", user.id),
  ]);
  if (pErr || rErr) throw new Error((pErr ?? rErr)!.message);
  return {
    userId: user.id,
    decision: inviteDecision({ hasProfile: !!profile, roleCount: (roles ?? []).length }),
  };
}

export async function issueMemberInvitation(
  rawEmail: string,
  invitedBy: string,
  opts: { locale?: MemberLocale; approved?: boolean } = {},
) {
  const locale: MemberLocale = opts.locale ?? "es";
  const email = normalizeEmail(rawEmail);
  const existing = await existingAccountForEmail(email);
  if (existing.decision === "blocked") throw new Error("Ya existe un socio con ese correo");

  const { data: pending } = await supabaseAdmin
    .from("invitations")
    .select("id")
    .eq("email", email)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (pending) throw new Error("Ya existe una invitación pendiente para ese correo");

  const { raw, hash } = generateInviteToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: inserted, error: insertErr } = await supabaseAdmin
    .from("invitations")
    .insert({
      email,
      token_hash: hash,
      invited_by: invitedBy,
      locale,
      expires_at: expiresAt,
    })
    .select("id")
    .single();
  if (insertErr) throw new Error(insertErr.message);

  const origin = process.env["SITE_URL"] || "https://kleff.es";
  // El enlace abre el alta directamente en el idioma del correo.
  const inviteUrl = `${origin}/invite/${raw}${locale === "es" ? "" : `?lang=${locale}`}`;

  const { subject, html } = memberInvitationEmail({
    inviteUrl,
    expiresAt,
    locale,
    approved: opts.approved === true,
  });
  const emailResult = await sendEmailSafe({
    to: email,
    subject,
    html,
    tags: [{ name: "type", value: "invitation" }],
  });

  return {
    success: true as const,
    invitationId: inserted.id,
    inviteUrl,
    email,
    emailSent: !!emailResult,
  };
}