import { beforeEach, describe, expect, it, vi } from "vitest";

// The cookie notice: "Rechazar" must tell the visit statistics to stop recording clicks.
describe("cookie consent choice", () => {
  const sent: unknown[][] = [];
  beforeEach(() => {
    sent.length = 0;
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("window", { gtag: (...args: unknown[]) => void sent.push(args), dispatchEvent: () => true });
  });

  it("rejecting denies analytics and keeps it denied", async () => {
    const { readChoice, saveChoices, canTrack } = await import("./consent");
    saveChoices({ analytics: "denied" });
    expect(sent).toContainEqual(["consent", "update", { analytics_storage: "denied" }]);
    expect(readChoice("analytics")).toBe("denied");
    expect(await canTrack("analytics")).toBe(false);
  });

  it("accepting grants analytics", async () => {
    const { readChoice, saveChoices } = await import("./consent");
    saveChoices({ analytics: "granted" });
    expect(sent).toContainEqual(["consent", "update", { analytics_storage: "granted" }]);
    expect(readChoice("analytics")).toBe("granted");
  });

  it("a browser privacy signal counts as reject even after accepting", async () => {
    vi.stubGlobal("navigator", { globalPrivacyControl: true });
    const { readChoice, saveChoices } = await import("./consent");
    saveChoices({ analytics: "granted" });
    expect(readChoice("analytics")).toBe("denied");
    expect(sent).toContainEqual(["consent", "update", { analytics_storage: "denied" }]);
  });
});
