/** Rules for recovering a returning participant's details by email code. */
import { cleanName, inferHistoricalName } from "@/konektum/lib/participantNames";

export const RECOVERY_CODE_TTL_MINUTES = 15;
export const RECOVERY_MAX_ATTEMPTS = 5;
export const RECOVERY_MAX_CODES_PER_WINDOW = 3;

export interface RecoverySourceRow {
  name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
  birth_date?: string | null;
  gender?: string | null;
  preference?: string | null;
  dating_preference?: string | null;
  created_at?: string | null;
  is_fake?: boolean | null;
}

export interface RecoveredProfile {
  firstName: string;
  lastName: string;
  phone: string;
  birthDate: string;
  gender: string;
  preference: string;
  datingPreference: string;
}

export function normalizeRecoveryEmail(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export function isRecoveryEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isRecoveryCode(value: unknown): boolean {
  return /^\d{6}$/.test(String(value ?? ""));
}

/** A code can still be tried: not used, not expired, attempts left. */
export function recoveryCodeUsable(
  row: { attempts: number; expires_at: string; used_at: string | null },
  now: Date = new Date(),
): boolean {
  return !row.used_at && row.attempts < RECOVERY_MAX_ATTEMPTS && new Date(row.expires_at).getTime() > now.getTime();
}

/**
 * Newest registration wins field by field; older ones only fill gaps.
 * Explicit name parts take precedence over inference from a legacy full name.
 */
export function buildRecoveredProfile(rows: RecoverySourceRow[]): RecoveredProfile | null {
  const real = rows
    .filter((r) => !r.is_fake)
    .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")));
  if (real.length === 0) return null;
  const first = (pick: (r: RecoverySourceRow) => string | null | undefined) => {
    for (const r of real) {
      const v = String(pick(r) ?? "").trim();
      if (v) return v;
    }
    return "";
  };
  const explicit = real.find((r) => r.first_name?.trim());
  const legacy = real.find((r) => r.name?.trim());
  const parts = explicit
    ? { first_name: cleanName(explicit.first_name ?? ""), last_name: cleanName(explicit.last_name ?? "") }
    : inferHistoricalName(legacy?.name ?? "");
  return {
    firstName: parts.first_name,
    lastName: parts.last_name,
    phone: first((r) => r.phone),
    birthDate: first((r) => r.birth_date).slice(0, 10),
    gender: first((r) => r.gender),
    preference: first((r) => r.preference),
    datingPreference: first((r) => r.dating_preference),
  };
}
