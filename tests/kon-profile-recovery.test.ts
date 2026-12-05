import { describe, expect, it } from "vitest";
import {
  RECOVERY_MAX_ATTEMPTS,
  buildRecoveredProfile,
  isRecoveryCode,
  normalizeRecoveryEmail,
  recoveryCodeUsable,
} from "@/konektum/lib/profileRecovery";

const now = new Date("2026-12-05T18:00:00Z");
const live = { attempts: 0, expires_at: "2026-12-05T18:10:00Z", used_at: null };

describe("recuperación de datos por correo", () => {
  it("un código caducado, ya usado o con 5 intentos no sirve", () => {
    expect(RECOVERY_MAX_ATTEMPTS).toBe(5);
    expect(recoveryCodeUsable(live, now)).toBe(true);
    expect(recoveryCodeUsable({ ...live, expires_at: "2026-12-05T17:59:00Z" }, now)).toBe(false);
    expect(recoveryCodeUsable({ ...live, used_at: "2026-12-05T17:58:00Z" }, now)).toBe(false);
    expect(recoveryCodeUsable({ ...live, attempts: 5 }, now)).toBe(false);
    expect(recoveryCodeUsable({ ...live, attempts: 4 }, now)).toBe(true);
  });

  it("solo acepta códigos de 6 cifras y normaliza el correo", () => {
    expect(isRecoveryCode("012345")).toBe(true);
    expect(isRecoveryCode("12345")).toBe(false);
    expect(isRecoveryCode("12345a")).toBe(false);
    expect(normalizeRecoveryEmail("  Laura@Example.COM ")).toBe("laura@example.com");
  });

  it("la inscripción más reciente manda y las antiguas solo rellenan huecos", () => {
    const profile = buildRecoveredProfile([
      { name: "Laura Pérez", phone: "600111222", birth_date: "1990-04-02", gender: "Mujer", created_at: "2025-01-01" },
      { name: "Laura Perez Gil", first_name: "Laura", last_name: "Pérez Gil", phone: "", gender: "Woman", created_at: "2026-06-01" },
    ]);
    expect(profile).toMatchObject({
      firstName: "Laura", lastName: "Pérez Gil", phone: "600111222", birthDate: "1990-04-02", gender: "Woman",
    });
  });

  it("infiere nombre compuesto en históricos y no devuelve participantes de prueba", () => {
    expect(buildRecoveredProfile([{ name: "María José López", created_at: "2024-01-01" }]))
      .toMatchObject({ firstName: "María José", lastName: "López" });
    expect(buildRecoveredProfile([{ name: "Bot Uno", is_fake: true }])).toBeNull();
    expect(buildRecoveredProfile([])).toBeNull();
  });
});
