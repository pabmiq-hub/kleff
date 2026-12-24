// Reglas puras del correo de cierre de Solidario: paquetes diarios para no pasar el límite del proveedor de correo.
import { thanksSendAt } from "./registrations-thanks";

/** Personas como máximo por día y edición. */
export const CLOSING_BATCH = 80;
const TZ = "Europe/Madrid";

/** Día natural en Madrid, como AAAA-MM-DD. */
export const madridDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const madridHour = (d: Date) => Number(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(d));

type Clock = { now: Date; startedAt: Date | null; usedToday: number };

/** Cuántos correos pueden salir ahora: el día de la activación, enseguida; los siguientes, desde las 12:00 de Madrid. */
export function closingQuota({ now, startedAt, usedToday }: Clock): number {
  if (!startedAt || startedAt.getTime() > now.getTime()) return 0;
  if (madridDay(now) !== madridDay(startedAt) && madridHour(now) < 12) return 0;
  return Math.max(0, CLOSING_BATCH - usedToday);
}

/** Cuándo sale el siguiente paquete (`now` si puede salir ya); null si no queda nadie o el envío está parado. */
export function closingNextAt(o: Clock & { pending: number }): Date | null {
  if (!o.startedAt || o.pending <= 0) return null;
  if (closingQuota(o) > 0) return o.now;
  const noonToday = thanksSendAt(new Date(o.now.getTime() - 86400_000));
  return noonToday.getTime() > o.now.getTime() ? noonToday : thanksSendAt(o.now);
}

/** Paquetes diarios que faltan para terminar. */
export const closingBatchesLeft = (pending: number) => Math.ceil(Math.max(0, pending) / CLOSING_BATCH);
