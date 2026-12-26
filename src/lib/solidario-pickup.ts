// Reglas puras del recordatorio de recogida de premios de Solidario.
import { thanksSendAt } from "./registrations-thanks";
import { madridDay } from "./solidario-closing";
import type { SolLang } from "./solidario-i18n";

/** Días tras el evento en que sale el recordatorio (a las 12:00 de Madrid) si no se fija otro momento. */
export const PICKUP_DAYS = 3;
/** Pasado este margen desde la hora prevista, ya no se envía nada: un recordatorio muy atrasado confunde. */
export const PICKUP_WINDOW_DAYS = 21;

export type PickupPlan = { event_date: string | null; pickup_send_at: string | null; pickup_paused: boolean; pickup_deadline: string | null };

/** 12:00 de Madrid, PICKUP_DAYS días después del evento. */
export const pickupAutoAt = (eventDate: Date) => thanksSendAt(new Date(eventDate.getTime() + (PICKUP_DAYS - 1) * 86400_000));

/** Momento previsto: el fijado a mano o, si no, el automático. Null sin fecha de evento. */
export function pickupSendAt(ev: Pick<PickupPlan, "event_date" | "pickup_send_at">): Date | null {
  if (ev.pickup_send_at) return new Date(ev.pickup_send_at);
  return ev.event_date ? pickupAutoAt(new Date(ev.event_date)) : null;
}

/** Por qué no sale ahora, o null si toca enviar. */
export function pickupBlock(ev: PickupPlan, now: Date): "paused" | "undated" | "early" | "expired" | "deadline" | null {
  if (ev.pickup_paused) return "paused";
  const at = pickupSendAt(ev);
  if (!at) return "undated";
  if (at.getTime() > now.getTime()) return "early";
  if (ev.pickup_deadline && madridDay(now) > ev.pickup_deadline) return "deadline";
  if (now.getTime() - at.getTime() > PICKUP_WINDOW_DAYS * 86400_000) return "expired";
  return null;
}

/** Desde cuándo cuenta el cupo diario; null mientras no toque enviar. */
export const pickupStartAt = (ev: PickupPlan, now: Date) => (pickupBlock(ev, now) ? null : pickupSendAt(ev));

const LOCALE: Record<SolLang, string> = { es: "es-ES", ca: "ca-ES", en: "en-GB" };
/** «31 de enero de 2027» en el idioma de la persona; null si no hay fecha límite. */
export function pickupDeadlineText(deadline: string | null, lang: SolLang): string | null {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null;
  return new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${deadline}T12:00:00Z`));
}
