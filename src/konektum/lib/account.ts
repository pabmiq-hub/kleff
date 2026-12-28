/** Rules for the participant account ("Mi cuenta"): session token and event history. */

export const ACCOUNT_SESSION_DAYS = 30;
export const ACCOUNT_SESSION_STORAGE_KEY = "kon_account_session";

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromB64url(value: string): string | null {
  try {
    const bin = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

async function sign(email: string, exp: number, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`kon-account:v1:${email}:${exp}`));
  return b64url(new Uint8Array(sig));
}

/** Signed "this browser proved it owns this email" token; only issued after a valid emailed code. */
export async function createAccountSession(email: string, secret: string, now: Date = new Date()): Promise<string> {
  const exp = now.getTime() + ACCOUNT_SESSION_DAYS * 86_400_000;
  return `${b64url(enc.encode(email))}.${exp}.${await sign(email, exp, secret)}`;
}

/** Returns the email when the token is authentic and not expired; null otherwise. */
export async function readAccountSession(token: unknown, secret: string, now: Date = new Date()): Promise<string | null> {
  const parts = String(token ?? "").split(".");
  if (parts.length !== 3) return null;
  const email = fromB64url(parts[0]!);
  const exp = Number(parts[1]);
  if (!email || !Number.isFinite(exp) || exp <= now.getTime()) return null;
  const expected = await sign(email, exp, secret);
  const given = parts[2]!;
  if (expected.length !== given.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0 ? email : null;
}

export type AccountEventStatus = "upcoming" | "attended" | "cancelled" | "missed" | "past";

/** Non-held editions remain admin-only history, regardless of check-in. */
export function accountEventVisible(event: { status?: string | null; is_test_event?: boolean | null }): boolean {
  return !event.is_test_event && event.status !== "not_held";
}

/**
 * Same definitions as the profile counters (db/kon-profile-consolidation.sql):
 * attended = checked in and not cancelled; cancelled = every sign-up cancelled;
 * missed = event finished without check-in or cancellation.
 */
export function accountEventStatus(
  signups: { checked_in?: boolean | null; cancelled_at?: string | null }[],
  event: { status?: string | null; date?: string | null },
  now: Date = new Date(),
): AccountEventStatus {
  if (signups.some((s) => s.checked_in === true && !s.cancelled_at)) return "attended";
  if (signups.length > 0 && signups.every((s) => !!s.cancelled_at)) return "cancelled";
  if (event.status === "completed") return "missed";
  const day = String(event.date ?? "").slice(0, 10);
  const today = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
  return day && day < today ? "past" : "upcoming";
}
