import { describe, expect, it } from "vitest";
import { normalizeSignupUsername, validateMemberSignup } from "./member-signup";

const valid = { username: "prueba_socia", fullName: "Socia Prueba", dateOfBirth: "1990-01-01", gender: "female", idDocument: "12345678A", password: "prueba123" };
describe("validación del alta de socios", () => {
  it("acepta los datos completos", () => expect(validateMemberSignup(valid)).toEqual({}));
  it("convierte espacios en guiones bajos sin modificar el resto", () => expect(normalizeSignupUsername("Beatriz Blasco")).toBe("Beatriz_Blasco"));
  it("rechaza tildes y usuarios fuera de 3–30 caracteres", () => {
    for (const username of ["Beatríz", "ab", "a".repeat(31)]) expect(validateMemberSignup({ ...valid, username }).username).toBe("usernameError");
    expect(validateMemberSignup({ ...valid, username: "a".repeat(30) }).username).toBeUndefined();
  });
  it("exige contraseña de 8–72 caracteres", () => {
    for (const length of [7, 73]) expect(validateMemberSignup({ ...valid, password: "a".repeat(length) }).password).toBe("passwordError");
    for (const length of [8, 72]) expect(validateMemberSignup({ ...valid, password: "a".repeat(length) }).password).toBeUndefined();
  });
  it("detecta nombre incompleto", () => expect(validateMemberSignup({ ...valid, fullName: " " }).fullName).toBe("fullNameError"));
  it("detecta fecha vacía o imposible", () => {
    for (const dateOfBirth of ["", "1990-02-31"]) expect(validateMemberSignup({ ...valid, dateOfBirth }).dateOfBirth).toBe("birthDateError");
  });
  it("requiere elegir género", () => expect(validateMemberSignup({ ...valid, gender: "" }).gender).toBe("selectGenderError"));
  it("detecta documento incompleto", () => expect(validateMemberSignup({ ...valid, idDocument: "123" }).idDocument).toBe("documentError"));
});