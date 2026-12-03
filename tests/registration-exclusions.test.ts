import { describe, expect, test } from "bun:test";
import { parseExcludedEmails } from "../src/lib/registration-exclusions";

describe("exclusion entry", () => {
  test("accepts individual emails", () => {
    expect(parseExcludedEmails(" Person@Example.com ")).toEqual({ emails: ["person@example.com"], invalid: [] });
  });
  test("accepts pasted lists and deduplicates emails regardless of case", () => {
    expect(parseExcludedEmails("A@x.com, b@x.com\na@x.com; c@x.com")).toEqual({ emails: ["a@x.com", "b@x.com", "c@x.com"], invalid: [] });
  });
  test("reports invalid entries so no partial list is silently saved", () => {
    expect(parseExcludedEmails("ok@x.com, incorrecto").invalid).toEqual(["incorrecto"]);
  });
});