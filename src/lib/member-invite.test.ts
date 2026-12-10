import { describe, expect, it } from "vitest";
import { inviteDecision } from "./member-invite";

describe("invitación de socios con correo ya registrado", () => {
  it("un correo sin cuenta se invita con normalidad", () => {
    expect(inviteDecision(null)).toBe("new");
  });
  it("una cuenta sin ficha de socio ni rol se puede volver a invitar", () => {
    expect(inviteDecision({ hasProfile: false, roleCount: 0 })).toBe("complete_existing");
  });
  it("un socio con ficha no se puede invitar otra vez", () => {
    expect(inviteDecision({ hasProfile: true, roleCount: 1 })).toBe("blocked");
  });
  it("una cuenta de administración sin ficha tampoco", () => {
    expect(inviteDecision({ hasProfile: false, roleCount: 1 })).toBe("blocked");
  });
});
