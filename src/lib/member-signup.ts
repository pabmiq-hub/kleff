export type SignupField = "username" | "fullName" | "dateOfBirth" | "gender" | "idDocument" | "password";
export type SignupError = "usernameError" | "fullNameError" | "birthDateError" | "selectGenderError" | "documentError" | "passwordError";
export type SignupValues = Record<SignupField, string>;

export function normalizeSignupUsername(value: string) {
  return value.replace(/\s/g, "_");
}

export function validateMemberSignup(values: SignupValues): Partial<Record<SignupField, SignupError>> {
  const errors: Partial<Record<SignupField, SignupError>> = {};
  const username = values.username.trim();
  if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) errors.username = "usernameError";
  const name = values.fullName.trim();
  if (name.length < 2 || name.length > 120) errors.fullName = "fullNameError";
  const date = values.dateOfBirth;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) errors.dateOfBirth = "birthDateError";
  if (!["female", "male", "non_binary", "other", "prefer_not_to_say"].includes(values.gender)) errors.gender = "selectGenderError";
  const document = values.idDocument.trim();
  if (document.length < 5 || document.length > 40 || !/^[A-Za-z0-9 ./-]+$/.test(document)) errors.idDocument = "documentError";
  if (values.password.length < 8 || values.password.length > 72) errors.password = "passwordError";
  return errors;
}