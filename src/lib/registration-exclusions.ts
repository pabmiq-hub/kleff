import { normalizeEmail } from "./registrations-invite";

export function parseExcludedEmails(input: string) {
  const emails = new Set<string>();
  const invalid: string[] = [];
  for (const value of input.split(/[\s,;]+/).filter(Boolean)) {
    const email = normalizeEmail(value);
    if (email) emails.add(email);
    else invalid.push(value);
  }
  return { emails: [...emails], invalid };
}