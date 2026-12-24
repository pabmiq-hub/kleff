import { describe, expect, it } from "vitest";
import { eventSessions, extraSessionsError, lastEventDate, normalizeExtraSessions, splitSessions } from "./registrations-sessions";
import { thanksSendAt } from "./registrations-thanks";
import { buildIcs } from "./registrations-calendar";

const D1 = "2027-01-16T17:00:00.000Z";
const D2 = "2027-01-23T17:00:00.000Z";
const D3 = "2027-01-30T17:00:00.000Z";

describe("events with several dates", () => {
  it("keeps a single-date event exactly as before", () => {
    const form = { event_date: D1, event_location: "Hugo's Diner", extra_sessions: [] };
    expect(eventSessions(form).map((s) => s.iso)).toEqual([D1]);
    expect(lastEventDate(form)?.toISOString()).toBe(D1);
    expect(lastEventDate({ event_date: null })).toBeNull();
  });

  it("gives each date its own place and falls back to the main one", () => {
    const form = {
      event_date: D1, event_location: "Hugo's Diner",
      extra_sessions: [{ starts_at: D3, location: null }, { starts_at: D2, location: " Time Out Market " }],
    };
    expect(eventSessions(form).map((s) => [s.iso, s.location])).toEqual([
      [D1, "Hugo's Diner"], [D2, "Time Out Market"], [D3, "Hugo's Diner"],
    ]);
  });

  it("sends the thank-you email the day after the LAST date, at noon in Madrid", () => {
    const form = { event_date: D1, event_location: null, extra_sessions: [{ starts_at: D2, location: null }] };
    expect(thanksSendAt(lastEventDate(form)!).toISOString()).toBe("2027-01-24T11:00:00.000Z");
    const three = { ...form, extra_sessions: [{ starts_at: D2, location: null }, { starts_at: D3, location: null }] };
    expect(thanksSendAt(lastEventDate(three)!).toISOString()).toBe("2027-01-31T11:00:00.000Z");
  });

  it("rejects extra dates without a first date or not after it", () => {
    expect(extraSessionsError(null, [{ starts_at: D2, location: null }])).toMatch(/fecha principal/);
    expect(extraSessionsError(D2, [{ starts_at: D1, location: null }])).toMatch(/posteriores/);
    expect(extraSessionsError(D1, [{ starts_at: D2, location: null }])).toBeNull();
    expect(extraSessionsError(null, [])).toBeNull();
  });

  it("drops invalid and repeated dates", () => {
    expect(normalizeExtraSessions([{ starts_at: "nope" }, { starts_at: D2 }, { starts_at: D2, location: "x" }, null]))
      .toEqual([{ starts_at: D2, location: null }]);
  });

  it("splits dates typed in any order into first date and extras", () => {
    expect(splitSessions([{ starts_at: D2, location: "B" }, { starts_at: D1, location: "A" }])).toEqual({
      event_date: D1, event_location: "A", extra_sessions: [{ starts_at: D2, location: "B" }],
    });
  });

  it("puts one calendar entry per date in the .ics file", () => {
    const ics = buildIcs([
      { title: "T", start: new Date(D1), location: "A", uid: "t-1@kleff.es" },
      { title: "T", start: new Date(D2), location: "B", uid: "t-2@kleff.es" },
    ]);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics.match(/BEGIN:VCALENDAR/g)).toHaveLength(1);
    expect(ics).toContain("LOCATION:B");
  });
});
