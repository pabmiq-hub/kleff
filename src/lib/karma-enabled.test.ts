import { describe, expect, it } from "vitest";
import { isKarmaEnabled } from "./karma-levels";

describe("interruptor de Karma", () => {
  it("apagado por el admin: los socios no ven Karma", () => {
    expect(isKarmaEnabled({ enabled: false })).toBe(false);
  });
  it("encendido, o sin ajustes guardados: Karma visible", () => {
    expect(isKarmaEnabled({ enabled: true })).toBe(true);
    expect(isKarmaEnabled(null)).toBe(true);
  });
});
