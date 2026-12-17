import { z } from "zod";

export interface PartnerDiscount {
  id: string;
  nombre: string;
  logo_url: string | null;
  descuento_porcentaje: number;
  web_url: string | null;
}

export type ApplicationStatus = "pending" | "approved" | "rejected";
export type ApplicationLocale = "es" | "ca" | "en";

export interface MembershipApplication {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  notes: string | null;
  locale: ApplicationLocale;
  status: ApplicationStatus;
  invitation_id: string | null;
  reviewed_at: string | null;
  created_at: string;
}

/** Standard d6 visible faces (top, left, right): distinct and no opposite pair sums to 7. */
export const KLEFF_DIE_FACES: readonly [number, number, number] = [6, 2, 3];

export function isValidDieCorner(faces: readonly [number, number, number]): boolean {
  const [a, b, c] = faces;
  const inRange = [a, b, c].every((n) => Number.isInteger(n) && n >= 1 && n <= 6);
  if (!inRange) return false;
  if (a === b || b === c || a === c) return false;
  if (a + b === 7 || b + c === 7 || a + c === 7) return false;
  return true;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePartnerDiscount(raw: number | string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(String(raw).replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > 100) {
    throw new Error("El porcentaje de descuento debe estar entre 0 y 100");
  }
  return Math.round(n * 100) / 100;
}

export function normalizeWebUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function formatDiscountPercent(value: number, locale: ApplicationLocale = "es"): string {
  const rounded = Math.round(value * 100) / 100;
  const text = Number.isInteger(rounded)
    ? String(rounded)
    : locale === "en"
      ? String(rounded)
      : String(rounded).replace(".", ",");
  return `${text}%`;
}

export function isPartnerVisiblePublicly(partner: {
  activa?: boolean | null;
  descuento_porcentaje?: number | null;
}): boolean {
  return Boolean(partner.activa) && typeof partner.descuento_porcentaje === "number" && partner.descuento_porcentaje > 0;
}
/** Public request collects email only; personal details belong to invitation acceptance. */
export const membershipApplicationSchema = z.object({
  email: z.string().trim().email().max(255).transform(normalizeEmail),
  locale: z.enum(["es", "ca", "en"]).optional().default("es"),
  website: z.string().max(100).optional().default(""),
});
