import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  isPartnerVisiblePublicly,
  normalizeEmail,
  membershipApplicationSchema,
  type ApplicationLocale,
  type MembershipApplication,
  type PartnerDiscount,
} from "@/lib/membership";

async function assertSuperAdmin(userId: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "super_admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: super admin role required");
}

// ---------------- Public: active partner store discounts ----------------

export const listActivePartnerDiscounts = createServerFn({ method: "GET" }).handler(
  async (): Promise<PartnerDiscount[]> => {
    const { db } = await import("@/lib/permissions.server");
    const { data, error } = await db
      .from("cuentas_colaboracion")
      .select("id, nombre, logo_url, descuento_porcentaje, activa, web_url")
      .eq("activa", true)
      .order("nombre", { ascending: true });
    if (error) {
      console.warn("listActivePartnerDiscounts:", error.message);
      return [];
    }
    type PartnerRow = {
      id: string;
      nombre: string;
      logo_url: string | null;
      descuento_porcentaje: number | string | null;
      activa: boolean | null;
      web_url: string | null;
    };
    return ((data ?? []) as PartnerRow[])
      .map((row) => ({
        id: row.id,
        nombre: row.nombre,
        logo_url: row.logo_url ?? null,
        descuento_porcentaje:
          row.descuento_porcentaje === null || row.descuento_porcentaje === undefined
            ? 0
            : Number(row.descuento_porcentaje),
        activa: Boolean(row.activa),
        web_url: row.web_url ?? null,
      }))
      .filter(isPartnerVisiblePublicly)
      .map(({ activa: _activa, ...rest }) => rest);
  },
);

// ---------------- Public: submit membership application ----------------

export const submitMembershipApplication = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => membershipApplicationSchema.parse(input))
  .handler(async ({ data }) => {
    if (data.website.trim().length > 0) {
      return { ok: true as const, status: "submitted" as const };
    }

    const email = normalizeEmail(data.email);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { existingAccountForEmail } = await import("@/lib/member-invite.server");

    const existing = await existingAccountForEmail(email);
    if (existing.decision === "blocked") {
      return { ok: true as const, status: "already_member" as const };
    }

    const { data: pendingApp } = await supabaseAdmin
      .from("membership_applications")
      .select("id")
      .ilike("email", email)
      .eq("status", "pending")
      .maybeSingle();

    if (pendingApp) {
      return { ok: true as const, status: "already_pending" as const };
    }

    const { error } = await supabaseAdmin.from("membership_applications").insert({
      full_name: "",
      email,
      phone: null,
      notes: null,
      locale: data.locale as ApplicationLocale,
      status: "pending",
    });
    if (error) throw new Error(error.message);

    // Aviso al equipo: un fallo de correo nunca rompe la solicitud ya guardada.
    const { sendEmailSafe, TEAM_INBOX } = await import("@/lib/email/send.server");
    const { membershipApplicationAlertEmail } = await import("@/lib/email/member-emails.server");
    const origin = process.env["SITE_URL"] || "https://kleff.es";
    const alert = membershipApplicationAlertEmail({
      email,
      locale: data.locale as ApplicationLocale,
      adminUrl: `${origin}/admin/invitations`,
    });
    await sendEmailSafe({
      to: TEAM_INBOX,
      subject: alert.subject,
      html: alert.html,
      replyTo: email,
      tags: [{ name: "type", value: "membership-application-alert" }],
    });

    return { ok: true as const, status: "submitted" as const };
  });

// ---------------- Admin: list / approve / reject applications ----------------

export const listMembershipApplications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ applications: MembershipApplication[] }> => {
    await assertSuperAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cols =
      "id, full_name, email, phone, notes, locale, status, invitation_id, reviewed_at, created_at";
    const [{ data: pending, error: pErr }, { data: reviewed, error: rErr }] = await Promise.all([
      supabaseAdmin
        .from("membership_applications")
        .select(cols)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(500),
      supabaseAdmin
        .from("membership_applications")
        .select(cols)
        .neq("status", "pending")
        .order("reviewed_at", { ascending: false })
        .limit(200),
    ]);
    if (pErr) throw new Error(pErr.message);
    if (rErr) throw new Error(rErr.message);
    return {
      applications: [...(pending ?? []), ...(reviewed ?? [])] as MembershipApplication[],
    };
  });

export const approveMembershipApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { issueMemberInvitation } = await import("@/lib/member-invite.server");

    const { data: app, error: fetchErr } = await supabaseAdmin
      .from("membership_applications")
      .select("id, email, status, locale")
      .eq("id", data.id)
      .maybeSingle();
    if (fetchErr) throw new Error(fetchErr.message);
    if (!app) throw new Error("Solicitud no encontrada");
    if (app.status !== "pending") throw new Error("Esta solicitud ya fue revisada");

    const { asMemberLocale } = await import("@/lib/member-area");
    const invite = await issueMemberInvitation(app.email, context.userId, {
      locale: asMemberLocale(app.locale),
      approved: true,
    });

    const { error: updErr } = await supabaseAdmin
      .from("membership_applications")
      .update({
        status: "approved",
        invitation_id: invite.invitationId,
        reviewed_by: context.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", app.id);
    if (updErr) throw new Error(updErr.message);

    return invite;
  });

export const rejectMembershipApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("membership_applications")
      .update({
        status: "rejected",
        reviewed_by: context.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", data.id)
      .eq("status", "pending");
    if (error) throw new Error(error.message);
    return { success: true as const };
  });