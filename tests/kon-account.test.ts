import { describe, expect, it } from "vitest";
import { ACCOUNT_SESSION_DAYS, accountEventStatus, accountEventVisible, createAccountSession, readAccountSession } from "@/konektum/lib/account";
import { mutualMatches } from "@/konektum/lib/matches";

const now = new Date("2026-12-05T18:00:00Z");
const sel = (a: string, b: string, t: string, sl = false) => ({ selector_id: a, selected_id: b, selection_type: t, is_super_like: sl });

describe("sesión de Mi cuenta", () => {
  it("solo vale la sesión firmada, del mismo correo y durante 30 días", async () => {
    expect(ACCOUNT_SESSION_DAYS).toBe(30);
    const token = await createAccountSession("ana@example.com", "secret", now);
    expect(await readAccountSession(token, "secret", now)).toBe("ana@example.com");
    expect(await readAccountSession(token, "other-secret", now)).toBeNull();
    expect(await readAccountSession(token, "secret", new Date(now.getTime() + 31 * 86_400_000))).toBeNull();
    const [, exp, sig] = token.split(".");
    const forged = `${btoa("otra@example.com").replace(/=+$/, "")}.${exp}.${sig}`;
    expect(await readAccountSession(forged, "secret", now)).toBeNull();
    expect(await readAccountSession("", "secret", now)).toBeNull();
  });
});

describe("historial de eventos de la cuenta", () => {
  it("oculta los eventos no celebrados sin ocultar los próximos o celebrados", () => {
    expect(accountEventVisible({ status: "not_held", is_test_event: false })).toBe(false);
    expect(accountEventVisible({ status: "pending", is_test_event: false })).toBe(true);
    expect(accountEventVisible({ status: "completed", is_test_event: false })).toBe(true);
  });
  it("clasifica igual que los contadores del perfil", () => {
    const done = { status: "completed", date: "2026-11-01" };
    expect(accountEventStatus([{ checked_in: true, cancelled_at: null }], done, now)).toBe("attended");
    expect(accountEventStatus([{ checked_in: true, cancelled_at: "2026-10-30" }], done, now)).toBe("cancelled");
    expect(accountEventStatus([{ checked_in: false, cancelled_at: null }], done, now)).toBe("missed");
    expect(accountEventStatus([{ checked_in: false }], { status: "pending", date: "2026-12-20" }, now)).toBe("upcoming");
    expect(accountEventStatus([{ checked_in: false }], { status: "pending", date: "2026-12-05" }, now)).toBe("upcoming");
    expect(accountEventStatus([{ checked_in: false }], { status: "pending", date: "2026-10-01" }, now)).toBe("past");
  });
});

describe("conexiones mutuas", () => {
  it("solo hay conexión si la elección es recíproca y del mismo tipo", () => {
    expect(mutualMatches([sel("a", "b", "friendship")], [])).toEqual([]);
    expect(mutualMatches([sel("a", "b", "friendship"), sel("b", "a", "both")], [])).toEqual([
      { a: "a", b: "b", friendship: true, dating: false, isSuperMatch: false },
    ]);
    const cross = mutualMatches([sel("a", "b", "friendship"), sel("b", "a", "dating")], []);
    expect(cross[0]).toMatchObject({ friendship: false, dating: false });
  });
  it("un super like cuenta como ambos y un flechazo aceptado es mutuo", () => {
    expect(mutualMatches([sel("a", "b", "friendship", true), sel("b", "a", "dating")], [])[0]).toMatchObject({
      friendship: false, dating: true, isSuperMatch: true,
    });
    expect(mutualMatches([], [{ requester_id: "a", target_id: "b" }])).toEqual([
      { a: "a", b: "b", friendship: true, dating: true, isSuperMatch: true },
    ]);
  });
  it("quien pidió no compartir sus datos no aparece en ninguna conexión", () => {
    const s = [sel("a", "b", "both"), sel("b", "a", "both"), sel("a", "c", "both"), sel("c", "a", "both")];
    const pairs = mutualMatches(s, [{ requester_id: "b", target_id: "c" }], new Set(["b"]));
    expect(pairs).toEqual([{ a: "a", b: "c", friendship: true, dating: true, isSuperMatch: false }]);
  });
});
