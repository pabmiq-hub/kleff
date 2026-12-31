import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sendEmailSafe } from "@/lib/email/send.server";
import { inviteDecision, type InviteDecision } from "@/lib/member-invite";
import { db } from "@/lib/permissions.server";
import { cuotaYear } from "@/lib/member-dues";
import { loadCuotasAnio, setMemberDues } from "@/lib/member-dues.server";
import { deleteMemberRecords, type MemberDeletionClient } from "@/lib/member-deletion";


// ---------------- Helpers ----------------

async function assertSuperAdmin(userId: string): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "super_admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: super admin role required");
}

/** Looks up an auth account by email and decides whether it can be (re)invited. */
async function existingAccountFor(email: string): Promise<{ userId: string | null; decision: InviteDecision }> {
  const { data: usersList, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw new Error(error.message);
  const user = usersList.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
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

/** Returns the lowest free member number (fills gaps left by deleted members). */
async function nextMemberNumber(): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("member_number")
    .order("member_number", { ascending: true });
  if (error) throw new Error(error.message);
  const taken = new Set((data ?? []).map((r) => r.member_number));
  let n = 1;
  while (taken.has(n)) n += 1;
  return n;
}

// ---------------- Public: validate invitation token ----------------

export const validateInvitation = createServerFn({ method: "POST" })
  .inputValidator((input: { token: string }) => z.object({ token: z.string().min(10).max(200) }).parse(input))
  .handler(async ({ data }) => {
    const { hashToken } = await import("@/lib/member-invite.server");
    const tokenHash = hashToken(data.token);
    const { data: invite, error } = await supabaseAdmin
      .from("invitations")
      .select("id, email, expires_at, accepted_at, revoked_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!invite) return { valid: false as const, reason: "not_found" as const };
    if (invite.revoked_at) return { valid: false as const, reason: "revoked" as const };
    if (invite.accepted_at) return { valid: false as const, reason: "used" as const };
    if (new Date(invite.expires_at) < new Date()) return { valid: false as const, reason: "expired" as const };
    return { valid: true as const, email: invite.email };
  });

// ---------------- Public: accept invitation (creates user + profile) ----------------

const profileSchema = z.object({
  token: z.string().min(10).max(200),
  password: z.string().min(8).max(72),
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Solo letras, números, punto, guion y guion bajo"),
  fullName: z.string().min(2).max(120),
  avatarUrl: z.string().url().max(500).nullable().optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(["female", "male", "non_binary", "other", "prefer_not_to_say"]),
  idDocument: z
    .string()
    .trim()
    .min(5)
    .max(40)
    .regex(/^[A-Za-z0-9 ./-]+$/, "Formato no válido"),
  ludoyaUsername: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-zA-Z0-9_.-]+$/)
    .nullable()
    .optional(),
  locale: z.enum(["es", "ca", "en"]).optional(),
});

export const acceptInvitation = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ data }) => {
    const { hashToken } = await import("@/lib/member-invite.server");
    const tokenHash = hashToken(data.token);

    // Validate invitation
    const { data: invite, error: inviteErr } = await supabaseAdmin
      .from("invitations")
      .select("id, email, expires_at, accepted_at, revoked_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (inviteErr) throw new Error(inviteErr.message);
    if (!invite) throw new Error("Invitación no encontrada");
    if (invite.revoked_at) throw new Error("La invitación ha sido revocada");
    if (invite.accepted_at) throw new Error("Esta invitación ya se ha utilizado");
    if (new Date(invite.expires_at) < new Date()) throw new Error("La invitación ha caducado");

    // Username uniqueness
    const { data: existingUsername } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("username", data.username)
      .maybeSingle();
    if (existingUsername) throw new Error("Ese nombre de usuario ya está en uso");

    // Encrypt DNI
    const { data: enc, error: encErr } = await supabaseAdmin.rpc("encrypt_id_document", {
      _plain: data.idDocument,
    });
    if (encErr || !enc || !Array.isArray(enc) || enc.length === 0) {
      throw new Error("Error cifrando el documento de identidad");
    }
    const { ciphertext, nonce } = enc[0] as { ciphertext: string; nonce: string };

    // Create auth user, or complete an account that was left without a member profile
    const existing = await existingAccountFor(invite.email);
    if (existing.decision === "blocked") throw new Error("Ya existe un socio con ese correo");
    const reused = existing.decision === "complete_existing" && existing.userId;
    const { data: created, error: createErr } = reused
      ? await supabaseAdmin.auth.admin.updateUserById(reused, {
          password: data.password,
          email_confirm: true,
          user_metadata: { username: data.username, full_name: data.fullName },
        })
      : await supabaseAdmin.auth.admin.createUser({
          email: invite.email,
          password: data.password,
          email_confirm: true,
          user_metadata: { username: data.username, full_name: data.fullName },
        });
    if (createErr || !created.user) throw new Error(createErr?.message ?? "Error creando el usuario");
    const userId = created.user.id;
    // A reused account existed before this invitation: never delete it on failure.
    const rollbackUser = async () => {
      if (!reused) await supabaseAdmin.auth.admin.deleteUser(userId);
    };

    // Optional Ludoya link: validate username against Ludoya before inserting
    let ludoyaUsername: string | null = null;
    if (data.ludoyaUsername) {
      try {
        const { findLudoyaUserByUsername } = await import("@/lib/ludoya.server");
        const ludoyaUser = await findLudoyaUserByUsername(data.ludoyaUsername);
        if (!ludoyaUser) {
          await rollbackUser();
          throw new Error("El usuario de Ludoya indicado no existe");
        }
        ludoyaUsername = ludoyaUser.username;
      } catch (err) {
        console.warn("Ludoya validation failed:", err instanceof Error ? err.message : err);
      }
    }

    // Insert profile (admin client bypasses RLS)
    const memberNumber = await nextMemberNumber();
    const { error: profileErr } = await supabaseAdmin.from("profiles").insert({
      id: userId,
      username: data.username,
      full_name: data.fullName,
      avatar_url: data.avatarUrl ?? null,
      date_of_birth: data.dateOfBirth,
      gender: data.gender,
      id_document_encrypted: ciphertext,
      id_document_nonce: nonce,
      member_number: memberNumber,
      ludoya_username: ludoyaUsername,
      preferred_locale: data.locale ?? "es",
    });
    if (profileErr) {
      await rollbackUser();
      throw new Error(`Error guardando el perfil: ${profileErr.message}`);
    }

    // Assign user role
    const { error: roleErr } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: userId, role: "user" });
    if (roleErr) {
      console.error("Error asignando rol:", roleErr.message);
    }

    // Fire-and-forget: invite the Ludoya user to the KLEFF group
    let ludoyaInvite: { status: string; httpStatus: number } | null = null;
    if (ludoyaUsername) {
      try {
        const { inviteToKleffGroup } = await import("@/lib/ludoya.server");
        const r = await inviteToKleffGroup(ludoyaUsername);
        ludoyaInvite = { status: r.status, httpStatus: r.httpStatus };
      } catch (err) {
        console.warn("Ludoya invite failed:", err instanceof Error ? err.message : err);
      }
    }

    // Mark invitation accepted
    await supabaseAdmin
      .from("invitations")
      .update({ accepted_at: new Date().toISOString(), accepted_by: userId })
      .eq("id", invite.id);

    // Correo de bienvenida en el idioma que eligió al crear la cuenta.
    const { memberWelcomeEmail } = await import("@/lib/email/member-emails.server");
    const { MEMBERS_WHATSAPP_URL } = await import("@/lib/member-area.server");
    const origin = process.env["SITE_URL"] || "https://kleff.es";
    const { rentalsEnabled } = await import("@/lib/rental-status.server");
    const { duesPayment } = await import("@/lib/member-payment.server");
    const welcome = memberWelcomeEmail({
      payment: duesPayment(data.username),
      rentalsSoon: !(await rentalsEnabled()),
      fullName: data.fullName,
      memberNumber,
      locale: data.locale ?? "es",
      appUrl: `${origin}/app`,
      whatsappUrl: MEMBERS_WHATSAPP_URL,
    });
    await sendEmailSafe({
      to: invite.email,
      subject: welcome.subject,
      html: welcome.html,
      tags: [{ name: "type", value: "member-welcome" }],
    });

    return { success: true, email: invite.email, ludoyaLinked: !!ludoyaUsername, ludoyaInvite };
  });

// ---------------- Admin: send invitation ----------------

export const createInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        email: z.string().email().max(255).toLowerCase(),
        locale: z.enum(["es", "ca", "en"]).default("es"),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { issueMemberInvitation } = await import("@/lib/member-invite.server");
    return issueMemberInvitation(data.email, context.userId, { locale: data.locale });
  });

// ---------------- Admin: list invitations ----------------

export const listInvitations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.userId);
    const { data, error } = await supabaseAdmin
      .from("invitations")
      .select("id, email, locale, expires_at, accepted_at, revoked_at, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return { invitations: data ?? [] };
  });

// ---------------- Admin: revoke invitation ----------------

export const revokeInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const { error } = await supabaseAdmin
      .from("invitations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", data.id)
      .is("accepted_at", null);
    if (error) throw new Error(error.message);
    return { success: true };
  });

// ---------------- Admin: list users with profile + role ----------------

export const listUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.userId);
    const { data: profiles, error } = await supabaseAdmin
      .from("profiles")
      .select("id, member_number, username, full_name, avatar_url, date_of_birth, gender, created_at, ludoya_username, dues_paid, dues_paid_at, dues_paid_by")
      .order("member_number", { ascending: true });
    if (error) throw new Error(error.message);

    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("user_id, role");
    const roleMap = new Map<string, string[]>();
    (roles ?? []).forEach((r) => {
      const arr = roleMap.get(r.user_id) ?? [];
      arr.push(r.role);
      roleMap.set(r.user_id, arr);
    });

    const { data: usersList } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const emailMap = new Map<string, string>();
    (usersList?.users ?? []).forEach((u) => {
      if (u.email) emailMap.set(u.id, u.email);
    });

    // El estado de la cuota sale de Finanzas → Cuotas (año en curso), no del interruptor antiguo.
    const duesYear = cuotaYear();
    const cuotas = await loadCuotasAnio(db, duesYear);

    return {
      duesYear,
      users: (profiles ?? []).map((p) => ({
        ...p,
        dues_status: cuotas.get(p.id)?.estado ?? "pendiente",
        dues_exempt_reason: cuotas.get(p.id)?.motivo_exencion ?? null,
        dues_amount: cuotas.get(p.id)?.importe ?? 0,
        dues_paid_at: cuotas.get(p.id)?.fecha_pago ?? null,
        email: emailMap.get(p.id) ?? null,
        roles: roleMap.get(p.id) ?? [],
      })),
    };
  });

// ---------------- Admin: toggle dues paid ----------------

export const setMemberDuesPaid = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        status: z.enum(["pendiente", "pagado", "exento"]),
        reason: z.string().max(500).nullable().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    const cuota = await setMemberDues(db, {
      socio_id: data.userId,
      anio: cuotaYear(),
      estado: data.status,
      motivo_exencion: data.reason ?? null,
    });
    await supabaseAdmin
      .from("profiles")
      .update({ dues_paid_by: data.status === "pendiente" ? null : context.userId })
      .eq("id", data.userId);
    return {
      success: true,
      status: cuota.estado,
      reason: cuota.motivo_exencion,
      amount: cuota.importe,
      paidAt: cuota.fecha_pago,
    };
  });

// ---------------- Admin: get DNI of a user ----------------

export const getUserIdDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    // Use the authenticated client so the audit log records auth.uid() correctly
    const { data: result, error } = await context.supabase.rpc("get_id_document", {
      _target_user_id: data.userId,
    });
    if (error) throw new Error(error.message);
    return { idDocument: result as string | null };
  });

// ---------------- Admin: delete a member ----------------

export const deleteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.userId);
    if (data.userId === context.userId) throw new Error("No puedes eliminar tu propia cuenta");

    await deleteMemberRecords(supabaseAdmin as unknown as MemberDeletionClient, data.userId);
    return { success: true };
  });
