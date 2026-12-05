import { describe, expect, it } from "vitest";
import { expectedScheduledReminders, isSchedulableReminder } from "./registrations-email.server";

const NOW = Date.parse("2026-12-05T12:00:00Z");
const DAY = 24 * 3600_000;

describe("registration reminders safety net", () => {
  it("only schedules reminders that are ahead and within 29 days", () => {
    expect(isSchedulableReminder(NOW - 1, NOW)).toBe(false);
    expect(isSchedulableReminder(NOW + 29 * DAY, NOW)).toBe(true);
    expect(isSchedulableReminder(NOW + 29 * DAY + 1, NOW)).toBe(false);
  });

  it("expects the 72, 48 and 24 hour reminders once the event is close enough", () => {
    expect(expectedScheduledReminders(new Date(NOW + 10 * DAY).toISOString(), [72, 48, 24], NOW)).toBe(3);
  });

  it("expects none yet for an event more than a month away", () => {
    expect(expectedScheduledReminders(new Date(NOW + 60 * DAY).toISOString(), [72, 48, 24], NOW)).toBe(0);
  });

  it("expects only the reminders still ahead", () => {
    expect(expectedScheduledReminders(new Date(NOW + 2.5 * DAY).toISOString(), [72, 48, 24], NOW)).toBe(2);
    expect(expectedScheduledReminders(null, [24], NOW)).toBe(0);
  });
});
