/**
 * Reglas de la zona de socios: guía de primeros pasos y condiciones de alquiler.
 * Las condiciones tienen versión: al cambiarlas de forma relevante se sube
 * RENTAL_TERMS_VERSION y todos los socios deben aceptarlas de nuevo.
 */
export const RENTAL_TERMS_VERSION = 1;

export type MemberLocale = "es" | "ca" | "en";

export interface MemberStateRow {
  onboarded_at: string | null;
  rental_terms_version: number | null;
  rental_terms_accepted_at: string | null;
}

export interface MemberArea {
  /** false solo para socios nuevos que aún no han visto los primeros pasos. */
  onboarded: boolean;
  rentalTermsAccepted: boolean;
  rentalTermsAcceptedAt: string | null;
  /** Enlace privado al grupo de WhatsApp; null si la cuenta no es de un socio. */
  whatsappUrl: string | null;
}

/** Solo vale la aceptación de la versión vigente de las condiciones. */
export function rentalTermsAccepted(
  state: Pick<MemberStateRow, "rental_terms_version" | "rental_terms_accepted_at"> | null | undefined,
  version: number = RENTAL_TERMS_VERSION,
): boolean {
  return !!state && !!state.rental_terms_accepted_at && state.rental_terms_version === version;
}

/** Un socio sin registro de estado es nuevo: todavía no ha visto los primeros pasos. */
export function needsOnboarding(state: Pick<MemberStateRow, "onboarded_at"> | null | undefined): boolean {
  return !state?.onboarded_at;
}

export function memberNumberLabel(n: number): string {
  return `K-${String(n).padStart(4, "0")}`;
}

export function asMemberLocale(value: unknown): MemberLocale {
  return value === "ca" || value === "en" ? value : "es";
}
