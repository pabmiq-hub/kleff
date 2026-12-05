import { createServerFn } from "@tanstack/react-start";
import {
  RECOVERY_CODE_TTL_MINUTES,
  RECOVERY_MAX_CODES_PER_WINDOW,
  buildRecoveredProfile,
  isRecoveryCode,
  isRecoveryEmail,
  normalizeRecoveryEmail,
  recoveryCodeUsable,
  type RecoveredProfile,
} from "@/konektum/lib/profileRecovery";
import { createAccountSession, readAccountSession } from "@/konektum/lib/account";

type Db = { from: (t: string) => any };

async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as Db;
}

async function hashCode(id: string, code: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${id}:${code}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sessionSecret(): string {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Sesiones no configuradas");
  return secret;
}

function randomCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String((buf[0] ?? 0) % 1_000_000).padStart(6, "0");
}

const likeExact = (email: string) => email.replace(/[\\%_]/g, (c) => `\\${c}`);

async function loadRows(client: Db, email: string) {
  const res = await client
    .from("kon_participants")
    .select("name, first_name, last_name, phone, birth_date, gender, preference, dating_preference, created_at, is_fake")
    .ilike("email", likeExact(email))
    .eq("is_fake", false)
    .order("created_at", { ascending: false })
    .limit(25);
  if (res.error) throw new Error("No se pudo consultar el historial");
  return res.data ?? [];
}

function emailHtml(code: string, lang: "es" | "en"): { subject: string; html: string } {
  const es = lang !== "en";
  const subject = es ? `${code} es tu código de KLEFF` : `${code} is your KLEFF code`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1a1a1a">
<p style="font-size:16px;margin:0 0 16px">${es ? "Usa este código para acceder a tus datos de KLEFF:" : "Use this code to access your KLEFF details:"}</p>
<p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:0 0 16px">${code}</p>
<p style="font-size:13px;color:#666;margin:0">${es ? `Caduca en ${RECOVERY_CODE_TTL_MINUTES} minutos. Si no lo has pedido tú, ignora este correo.` : `It expires in ${RECOVERY_CODE_TTL_MINUTES} minutes. If you didn't request it, just ignore this email.`}</p>
</div>`;
  return { subject, html };
}

/**
 * Sends a one-time code to the email if it has past registrations.
 * Always answers the same way so the form cannot be used to find out
 * whether an address is in the database.
 */
export const requestKonProfileCode = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; lang?: string }) => ({
    email: normalizeRecoveryEmail(data?.email),
    lang: data?.lang === "en" ? ("en" as const) : ("es" as const),
  }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    if (!isRecoveryEmail(data.email)) throw new Error("Correo no válido");
    const client = await db();

    const since = new Date(Date.now() - RECOVERY_CODE_TTL_MINUTES * 60_000).toISOString();
    const recent = await client
      .from("kon_profile_recovery_codes")
      .select("id", { count: "exact", head: true })
      .eq("email", data.email)
      .gte("created_at", since);
    if ((recent.count ?? 0) >= RECOVERY_MAX_CODES_PER_WINDOW) return { ok: true };

    const profile = buildRecoveredProfile(await loadRows(client, data.email));
    if (!profile) return { ok: true };

    const id = crypto.randomUUID();
    const code = randomCode();
    const inserted = await client.from("kon_profile_recovery_codes").insert({
      id,
      email: data.email,
      code_hash: await hashCode(id, code),
      expires_at: new Date(Date.now() + RECOVERY_CODE_TTL_MINUTES * 60_000).toISOString(),
    });
    if (inserted.error) throw new Error("No se pudo generar el código");

    const key = process.env["RESEND_API_KEY"];
    if (!key) throw new Error("El correo no está configurado");
    const { subject, html } = emailHtml(code, data.lang);
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "KLEFF <hola@kleff.es>", to: [data.email], subject, html }),
    });
    if (!res.ok) {
      await client.from("kon_profile_recovery_codes").delete().eq("id", id);
      throw new Error("No se pudo enviar el correo");
    }
    return { ok: true };
  });

/** Checks the code and, only then, returns the participant's saved details. */
export const verifyKonProfileCode = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; code: string }) => ({
    email: normalizeRecoveryEmail(data?.email),
    code: String(data?.code ?? "").trim(),
  }))
  .handler(async ({ data }): Promise<{ ok: true; profile: RecoveredProfile; session: string } | { ok: false }> => {
    if (!isRecoveryEmail(data.email) || !isRecoveryCode(data.code)) return { ok: false };
    const client = await db();
    const latest = await client
      .from("kon_profile_recovery_codes")
      .select("id, code_hash, attempts, expires_at, used_at")
      .eq("email", data.email)
      .order("created_at", { ascending: false })
      .limit(1);
    const row = (latest.data ?? [])[0];
    if (!row || !recoveryCodeUsable(row)) return { ok: false };

    // Count the attempt first (compare-and-swap) so parallel guesses cannot exceed the limit.
    const counted = await client
      .from("kon_profile_recovery_codes")
      .update({ attempts: row.attempts + 1 })
      .eq("id", row.id)
      .eq("attempts", row.attempts)
      .is("used_at", null)
      .select("id");
    if (counted.error || (counted.data ?? []).length !== 1) return { ok: false };

    if ((await hashCode(row.id, data.code)) !== row.code_hash) return { ok: false };

    const used = await client
      .from("kon_profile_recovery_codes")
      .update({ used_at: new Date().toISOString() })
      .eq("id", row.id)
      .is("used_at", null)
      .select("id");
    if (used.error || (used.data ?? []).length !== 1) return { ok: false };

    const profile = buildRecoveredProfile(await loadRows(client, data.email));
    if (!profile) return { ok: false };
    return { ok: true, profile, session: await createAccountSession(data.email, sessionSecret()) };
  });

/** Details for a browser that already proved its email (signed account session). */
export const getKonSavedProfile = createServerFn({ method: "POST" })
  .inputValidator((data: { session: string }) => ({ session: String(data?.session ?? "").slice(0, 600) }))
  .handler(async ({ data }): Promise<{ ok: true; profile: RecoveredProfile; email: string } | { ok: false }> => {
    const email = await readAccountSession(data.session, sessionSecret());
    if (!email) return { ok: false };
    const profile = buildRecoveredProfile(await loadRows(await db(), email));
    return profile ? { ok: true, profile, email } : { ok: false };
  });
