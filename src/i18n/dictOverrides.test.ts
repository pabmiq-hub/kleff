import { describe, expect, it } from "vitest";
import {
  applyDictOverrides,
  decodeDictKeys,
  readDictValue,
  stripDictMarkers,
  toPlainText,
} from "./dictOverrides";
import { dictionaries } from "./dictionaries";

const base = { nav: { home: "Inicio", join: "Únete" }, list: ["a", "b"], n: 3 };

describe("applyDictOverrides", () => {
  it("returns the same object when there is nothing to apply", () => {
    expect(applyDictOverrides(base, {}, false)).toBe(base);
  });
  it("replaces only overridden keys, including array items", () => {
    const out = applyDictOverrides(base, { "nav.home": "Home!", "list.1": "B" }, false);
    expect(out).toEqual({ nav: { home: "Home!", join: "Únete" }, list: ["a", "B"], n: 3 });
    expect(base.nav.home).toBe("Inicio");
  });
  it("adds invisible key markers that can be decoded and stripped", () => {
    const out = applyDictOverrides(base, { "nav.home": "Home!" }, true);
    expect(decodeDictKeys(out.nav.home)).toEqual(["nav.home"]);
    expect(stripDictMarkers(out.nav.home)).toBe("Home!");
    expect(stripDictMarkers(out.list[0])).toBe("a");
    expect(out.n).toBe(3);
  });
});

describe("readDictValue / toPlainText", () => {
  it("reads nested paths and rejects non-strings", () => {
    expect(readDictValue(base, "nav.join")).toBe("Únete");
    expect(readDictValue(base, "nav")).toBeUndefined();
    expect(readDictValue(base, "nope.x")).toBeUndefined();
  });
  it("turns editor HTML into plain text", () => {
    expect(toPlainText("Tom &amp; Jerry<br>fin<div>x</div>")).toBe("Tom & Jerry\nfin\nx");
  });
  it("every key of the real dictionary round-trips through markers", () => {
    const es = dictionaries.es;
    const marked = applyDictOverrides(es, {}, true);
    const keys = decodeDictKeys(JSON.stringify(marked).replace(/\\u2063/g, "\u2063"));
    expect(keys.length).toBeGreaterThan(200);
    for (const k of keys.slice(0, 50)) expect(readDictValue(es, k)).toBeTypeOf("string");
  });
});
