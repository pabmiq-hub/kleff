import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseExcludedEmails } from "./registration-exclusions";

export const adminListExcludedEmails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "super_admin" });
    if (roleError || !allowed) throw new Error("Acceso denegado");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("suppressed_emails").select("id,email,reason,metadata,created_at").order("created_at", { ascending: false });
    if (error) throw new Error("No se pudo cargar la lista de exclusión");
    return (data ?? []).map(({ metadata, ...row }) => ({ ...row, reason: metadata && typeof metadata === "object" && !Array.isArray(metadata) && typeof metadata["note"] === "string" ? metadata["note"] : ({ unsubscribe: "Petición de baja", bounce: "Correo no entregable", complaint: "Queja de correo" }[row.reason] ?? row.reason) }));
  });

export const adminAddExcludedEmails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ emails: z.string().min(1).max(20000), reason: z.string().max(500).default("") }))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "super_admin" });
    if (roleError || !allowed) throw new Error("Acceso denegado");
    const parsed = parseExcludedEmails(data.emails);
    if (parsed.invalid.length) throw new Error(`Correos no válidos: ${parsed.invalid.join(", ")}`);
    if (!parsed.emails.length) throw new Error("Introduce al menos un correo válido");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: added, error } = await supabaseAdmin.from("suppressed_emails").upsert(
      parsed.emails.map((email) => ({ email, reason: "unsubscribe", metadata: { source: "registration_invitation_admin", note: data.reason.trim() || "Exclusión de invitaciones" } })),
      { onConflict: "email", ignoreDuplicates: true },
    ).select("id");
    if (error) throw new Error("No se pudieron guardar las exclusiones");
    return { added: added?.length ?? 0, alreadyExcluded: parsed.emails.length - (added?.length ?? 0) };
  });

export const adminRemoveExcludedEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "super_admin" });
    if (roleError || !allowed) throw new Error("Acceso denegado");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("suppressed_emails").delete().eq("id", data.id);
    if (error) throw new Error("No se pudo quitar la exclusión");
    return { success: true };
  });