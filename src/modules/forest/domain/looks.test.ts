import { describe, expect, it } from "vitest";
import { describeForest, ORDINARY_KINDS, ordinaryKind } from "./looks";

const keys = Array.from({ length: 200 }, (_, i) => `session-${i}`);
const keyOf = (kind: string) => keys.find((k) => ordinaryKind(k) === kind)!;

describe("ordinaryKind", () => {
  it("always gives the same drawing to the same session", () => {
    expect(ordinaryKind("abc")).toBe(ordinaryKind("abc"));
  });

  it("uses every drawing", () => {
    expect(new Set(keys.map(ordinaryKind))).toEqual(new Set(ORDINARY_KINDS));
  });
});

describe("describeForest", () => {
  it("says an empty forest has no tree", () => {
    expect(describeForest([])).toBe("Ta forêt : 0 arbre");
  });

  it("counts each kind, rare trees and sprouts", () => {
    const birch = keyOf("birch");
    expect(
      describeForest([
        { sessionId: birch, size: "tree", species: "oak" },
        { sessionId: birch, size: "big", species: "oak" },
        { sessionId: keyOf("fir"), size: "tree", species: "oak" },
        { sessionId: "rare", size: "sprout", species: "cherry" },
        { sessionId: "young", size: "sprout", species: "oak" },
      ]),
    ).toBe("Ta forêt : 5 arbres (1 sapin, 2 bouleaux, 1 cerisier, 1 pousse)");
  });
});
