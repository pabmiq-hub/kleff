import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ db: null as unknown, middlewareCalls: 0 }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = {
      middleware: () => { state.middlewareCalls++; return chain; },
      inputValidator: () => chain,
      handler: (fn: unknown, serverFn?: unknown) => {
        const execute = (serverFn ?? fn) as (...args: unknown[]) => unknown;
        return Object.assign(execute, { __executeServer: execute });
      },
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ get supabaseAdmin() { return state.db; } }));

import { solidarioAdminDeliverPerson, solidarioAdminDrawAll } from "./solidario.functions";

type Row = Record<string, unknown>;
const call = solidarioAdminDeliverPerson as unknown as (input: { data: { eventId: string; email: string }; context: { userId: string; supabase: unknown } }) => Promise<unknown>;

/** Pequeño doble del cliente: aplica los filtros de la escritura a los datos de prueba. */
function database(tables: Record<string, Row[]>) {
  return { from: (table: string) => {
    const predicates: Array<(r: Row) => boolean> = [];
    let patch: Row | null = null;
    let bounds: [number, number] | null = null;
    let single = false;
    const q = {
      select: () => q,
      order: () => q,
      eq: (key: string, value: unknown) => { predicates.push((r) => r[key] === value); return q; },
      in: (key: string, values: unknown[]) => { predicates.push((r) => values.includes(r[key])); return q; },
      is: (key: string, value: unknown) => { predicates.push((r) => r[key] === value); return q; },
      range: (start: number, end: number) => { bounds = [start, end]; return q; },
      maybeSingle: () => { single = true; return q; },
      update: (value: Row) => { patch = value; return q; },
      then: (resolve: (r: { data: Row[] | Row | null; error: null }) => unknown) => {
        let rows = (tables[table] ?? []).filter((r) => predicates.every((p) => p(r)));
        if (bounds) rows = rows.slice(bounds[0], bounds[1] + 1);
        if (patch) for (const row of rows) Object.assign(row, patch);
        return Promise.resolve(resolve({ data: single ? rows[0] ?? null : rows, error: null }));
      },
    };
    return q;
  } };
}

describe("entrega conjunta administrativa", () => {
  let wins: Row[];
  let context: { userId: string; supabase: unknown };
  beforeEach(() => {
    wins = [
      { id: "w1", prize_id: "p1", ticket_id: "t1", delivered_at: null },
      { id: "w2", prize_id: "p1", ticket_id: "t2", delivered_at: "fecha original" },
      { id: "w3", prize_id: "p2", ticket_id: "t1", delivered_at: null },
      { id: "w4", prize_id: "p1", ticket_id: "otra-persona", delivered_at: null },
      { id: "w5", prize_id: "otro-evento", ticket_id: "t1", delivered_at: null },
    ];
    state.db = database({
      solidario_events: [{ id: "event", status: "open" }],
      solidario_tickets: [{ id: "t1", event_id: "event", email_key: "ana@example.com" }, { id: "t2", event_id: "event", email_key: "ana@example.com" }],
      solidario_prizes: [{ id: "p1", event_id: "event" }, { id: "p2", event_id: "event" }],
      solidario_prize_wins: wins,
    });
    context = { userId: "admin", supabase: database({ user_roles: [{ user_id: "admin", role: "super_admin" }] }) };
  });
  it("entrega todos los pendientes de la persona, sin cambiar fechas anteriores ni otras personas o ediciones", async () => {
    await call({ data: { eventId: "event", email: "ana@example.com" }, context });
    expect(wins[0]?.["delivered_at"]).toEqual(expect.any(String));
    expect(wins[2]?.["delivered_at"]).toBe(wins[0]?.["delivered_at"]);
    expect(wins[1]?.["delivered_at"]).toBe("fecha original");
    expect(wins[3]?.["delivered_at"]).toBeNull();
    expect(wins[4]?.["delivered_at"]).toBeNull();
    const firstDate = wins[0]?.["delivered_at"];
    await call({ data: { eventId: "event", email: "ana@example.com" }, context });
    expect(wins[0]?.["delivered_at"]).toBe(firstDate);
  });
  it("no modifica nada si la persona no tiene números en esa edición", async () => {
    await call({ data: { eventId: "event", email: "unknown@example.com" }, context });
    expect(wins.filter((r) => r["delivered_at"] === null)).toHaveLength(4);
  });
  it("rechaza a quien no tiene el rol de administrador", async () => {
    context.supabase = database({ user_roles: [] });
    await expect(call({ data: { eventId: "event", email: "ana@example.com" }, context })).rejects.toThrow("solo para administradores");
    expect(wins[0]?.["delivered_at"]).toBeNull();
  });
  it("también bloquea el sorteo completo a quien no es administrador", async () => {
    context.supabase = database({ user_roles: [] });
    const draw = solidarioAdminDrawAll as unknown as (input: { data: { eventId: string }; context: typeof context }) => Promise<unknown>;
    await expect(draw({ data: { eventId: "event" }, context })).rejects.toThrow("solo para administradores");
    expect(wins).toHaveLength(5);
  });
});