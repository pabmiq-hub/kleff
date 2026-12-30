import type { Locale } from "./config";

/** Etiqueta que acompaña al alquiler mientras está en standby. */
export const RENTALS_SOON: Record<Locale, string> = { es: "próximamente", ca: "properament", en: "coming soon" };

export function withSoon(title: string, locale: Locale, soon: boolean): string {
  return soon ? `${title} (${RENTALS_SOON[locale]})` : title;
}
