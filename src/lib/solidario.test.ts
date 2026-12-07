import { describe, expect, it } from "vitest";
import { formatTickets, parseAmount, pickIndex, ticketsFor } from "./solidario";

const base = { euros_per_ticket: 3, bonus_enabled: false, bonus_every: 10, bonus_tickets: 1 };

describe("ticketsFor", () => {
  it("da un número por cada X euros y el resto no cuenta", () => {
    expect(ticketsFor(3, base)).toBe(1);
    expect(ticketsFor(7, base)).toBe(2);
    expect(ticketsFor(2.99, base)).toBe(0);
  });
  it("suma los extras por tramo solo si están habilitados", () => {
    expect(ticketsFor(10, base)).toBe(3);
    expect(ticketsFor(10, { ...base, bonus_enabled: true })).toBe(4);
    expect(ticketsFor(20, { ...base, bonus_enabled: true, bonus_tickets: 2 })).toBe(6 + 4);
  });
  it("calcula sobre el total acumulado de la persona", () => {
    const r = { ...base, bonus_enabled: true };
    expect(ticketsFor(15, r) * 2).toBe(12);
    expect(ticketsFor(30, r)).toBe(13);
  });
  it("no pierde números por decimales", () => {
    expect(ticketsFor(0.3, { ...base, euros_per_ticket: 0.1 })).toBe(3);
  });
});

describe("pickIndex", () => {
  it("un premio por número: cada número tiene el mismo peso", () => {
    const seq = [0xffffffff, 5];
    expect(pickIndex(3, () => seq.shift()!)).toBe(2);
    expect(pickIndex(0)).toBe(-1);
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) counts[pickIndex(4)]!++;
    for (const c of counts) expect(c).toBeGreaterThan(800);
  });
});

describe("formato", () => {
  it("agrupa números consecutivos", () => {
    expect(formatTickets([12, 13, 14, 45, 47, 48])).toBe("#012–#014, #045, #047, #048");
  });
  it("lee importes con coma y rechaza los no válidos", () => {
    expect(parseAmount("12,5 €")).toBe(12.5);
    expect(parseAmount("0")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
  });
});
