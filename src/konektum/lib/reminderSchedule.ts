/** Pure rules for the automatic event reminder (when it is due, who is retried). */

export const REMINDER_MAX_ATTEMPTS = 3;
/** A claim left "pending" this long means the run that took it died mid-way. */
export const REMINDER_STALE_CLAIM_MS = 20 * 60_000;

const MADRID = "Europe/Madrid";

function madridOffsetMs(ts: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MADRID,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(ts));
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
  return asUtc - Math.floor(ts / 1000) * 1000;
}

/** Converts a Madrid wall-clock time into the matching instant. */
export function madridToUtc(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  let utc = guess - madridOffsetMs(guess);
  const second = madridOffsetMs(utc);
  if (guess - second !== utc) utc = guess - second;
  return new Date(utc);
}

/** Event start as an instant; events without a time are treated as starting at 12:00. */
export function eventStart(date: string | null | undefined, time: string | null | undefined): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(date ?? ""));
  if (!d) return null;
  const t = /(\d{1,2})\s*[:.h]\s*(\d{2})/.exec(String(time ?? ""));
  const hour = t ? Number(t[1]) : 12;
  const minute = t ? Number(t[2]) : 0;
  if (hour > 23 || minute > 59) return null;
  return madridToUtc(Number(d[1]), Number(d[2]), Number(d[3]), hour, minute);
}

export interface ReminderEventLike {
  date?: string | null;
  event_time?: string | null;
  reminder_mode?: string | null;
  reminder_scheduled_at?: string | null;
}

/** Instant at which the automatic reminder must go out; null when the event is manual. */
export function reminderDueAt(event: ReminderEventLike): Date | null {
  const mode = String(event.reminder_mode ?? "manual").trim().toLowerCase();
  if (mode === "custom") {
    if (!event.reminder_scheduled_at) return null;
    const at = new Date(event.reminder_scheduled_at);
    if (Number.isNaN(at.getTime())) return null;
    // The settings form saves the admin's local (Madrid) clock without a zone.
    return madridToUtc(at.getUTCFullYear(), at.getUTCMonth() + 1, at.getUTCDate(), at.getUTCHours(), at.getUTCMinutes());
  }
  const hours = /^(\d{1,3})h$/.exec(mode);
  if (!hours) return null;
  const start = eventStart(event.date, event.event_time);
  if (!start) return null;
  return new Date(start.getTime() - Number(hours[1]) * 3600_000);
}

/** The automatic reminders go out once a day, in this Madrid hour. */
export const REMINDER_RUN_HOUR = 18;

function madridParts(at: Date): { day: string; hour: number } {
  const shifted = new Date(at.getTime() + madridOffsetMs(at.getTime()));
  return { day: shifted.toISOString().slice(0, 10), hour: shifted.getUTCHours() };
}

/** True during the daily sending hour (18:00–18:59 in Madrid, summer and winter). */
export function isReminderRunHour(now: Date): boolean {
  return madridParts(now).hour === REMINDER_RUN_HOUR;
}

/**
 * Reminders are sent in one daily run, so one is due from the run of the Madrid
 * day on which its configured moment falls (never a day late) until the event starts.
 */
export function isReminderDue(event: ReminderEventLike, now: Date): boolean {
  const due = reminderDueAt(event);
  const start = eventStart(event.date, event.event_time);
  if (!due || !start) return false;
  return madridParts(due).day <= madridParts(now).day && now.getTime() < start.getTime();
}

export interface ReminderClaimLike {
  status: string;
  attempts: number;
  due_at: string | null;
  updated_at: string;
}

export type ClaimAction = "insert" | "retake" | "skip";

/** Decides whether a participant still needs the reminder for this due moment. */
export function claimAction(claim: ReminderClaimLike | null | undefined, due: Date, now: Date): ClaimAction {
  if (!claim) return "insert";
  const sameDue = claim.due_at != null && new Date(claim.due_at).getTime() === due.getTime();
  if (!sameDue) return "retake"; // the event was moved: remind again for the new date
  if (claim.status === "sent") return "skip";
  if (claim.attempts >= REMINDER_MAX_ATTEMPTS) return "skip";
  if (claim.status === "retry") return "retake";
  const age = now.getTime() - new Date(claim.updated_at).getTime();
  return age >= REMINDER_STALE_CLAIM_MS ? "retake" : "skip";
}
