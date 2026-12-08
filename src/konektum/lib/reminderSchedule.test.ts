import { describe, expect, it } from "vitest";
import { claimAction, eventStart, isReminderDue, isReminderRunHour, reminderDueAt } from "./reminderSchedule";

const ev = (over: Record<string, unknown> = {}) => ({
  date: "2026-12-12",
  event_time: "19:00",
  reminder_mode: "24h",
  reminder_scheduled_at: null,
  ...over,
});

describe("automatic event reminder", () => {
  it("reads the event time as Madrid time, winter and summer", () => {
    expect(eventStart("2026-12-12", "19:00")?.toISOString()).toBe("2026-12-12T18:00:00.000Z");
    expect(eventStart("2026-07-10", "19:00")?.toISOString()).toBe("2026-07-10T17:00:00.000Z");
  });

  it("24h mode goes out in the 18:00 run of the day before, never earlier", () => {
    expect(reminderDueAt(ev())?.toISOString()).toBe("2026-12-11T18:00:00.000Z");
    expect(isReminderDue(ev(), new Date("2026-12-10T17:00:00Z"))).toBe(false);
    expect(isReminderDue(ev(), new Date("2026-12-11T17:00:00Z"))).toBe(true);
    // A late event (21:30) is still reminded the day before, at 18:00.
    expect(isReminderDue(ev({ event_time: "21:30" }), new Date("2026-12-11T17:00:00Z"))).toBe(true);
    // A morning event too: 18:00 of the previous day, not two days before.
    expect(isReminderDue(ev({ event_time: "10:00" }), new Date("2026-12-10T17:00:00Z"))).toBe(false);
    expect(isReminderDue(ev({ event_time: "10:00" }), new Date("2026-12-11T17:00:00Z"))).toBe(true);
  });

  it("the daily run happens at 18:00 Madrid time, winter and summer", () => {
    expect(isReminderRunHour(new Date("2026-12-11T17:00:00Z"))).toBe(true);
    expect(isReminderRunHour(new Date("2026-12-11T17:50:00Z"))).toBe(true);
    expect(isReminderRunHour(new Date("2026-12-11T16:00:00Z"))).toBe(false);
    expect(isReminderRunHour(new Date("2026-07-10T16:00:00Z"))).toBe(true);
    expect(isReminderRunHour(new Date("2026-07-10T17:00:00Z"))).toBe(false);
  });

  it("48h mode is due 48 hours before the start", () => {
    expect(reminderDueAt(ev({ reminder_mode: "48h" }))?.toISOString()).toBe("2026-12-10T18:00:00.000Z");
  });

  it("manual mode never sends on its own", () => {
    expect(reminderDueAt(ev({ reminder_mode: "manual" }))).toBeNull();
    expect(isReminderDue(ev({ reminder_mode: "manual" }), new Date("2026-12-12T10:00:00Z"))).toBe(false);
  });

  it("never sends once the event has started", () => {
    expect(isReminderDue(ev(), new Date("2026-12-12T18:00:00Z"))).toBe(false);
  });

  it("custom mode uses the configured moment as Madrid time", () => {
    const e = ev({ reminder_mode: "custom", reminder_scheduled_at: "2026-12-10T10:00:00+00:00" });
    expect(reminderDueAt(e)?.toISOString()).toBe("2026-12-10T09:00:00.000Z");
  });

  it("a participant already reminded is not reminded twice", () => {
    const due = new Date("2026-12-11T18:00:00Z");
    const now = new Date("2026-12-11T19:00:00Z");
    const sent = { status: "sent", attempts: 1, due_at: due.toISOString(), updated_at: now.toISOString() };
    expect(claimAction(sent, due, now)).toBe("skip");
    expect(claimAction(null, due, now)).toBe("insert");
  });

  it("failed sends are retried up to three times", () => {
    const due = new Date("2026-12-11T18:00:00Z");
    const now = new Date("2026-12-11T19:00:00Z");
    const base = { status: "retry", due_at: due.toISOString(), updated_at: now.toISOString() };
    expect(claimAction({ ...base, attempts: 2 }, due, now)).toBe("retake");
    expect(claimAction({ ...base, attempts: 3 }, due, now)).toBe("skip");
  });

  it("moving the event reminds again for the new date", () => {
    const now = new Date("2026-12-18T19:00:00Z");
    const sent = { status: "sent", attempts: 1, due_at: "2026-12-11T18:00:00.000Z", updated_at: "2026-12-11T18:05:00Z" };
    expect(claimAction(sent, new Date("2026-12-18T18:00:00Z"), now)).toBe("retake");
  });
});
