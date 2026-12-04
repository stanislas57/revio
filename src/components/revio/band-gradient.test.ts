import { describe, expect, it } from "vitest";
import { BAND_FROM, BAND_TO, bandGradient, mixHex } from "./band-gradient";

describe("mixHex", () => {
  it("gives both ends and the middle", () => {
    expect(mixHex(BAND_FROM, BAND_TO, 0)).toBe(BAND_FROM);
    expect(mixHex(BAND_FROM, BAND_TO, 1)).toBe(BAND_TO);
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
  });

  it("stays between the two colours", () => {
    expect(mixHex(BAND_FROM, BAND_TO, -1)).toBe(BAND_FROM);
    expect(mixHex(BAND_FROM, BAND_TO, 2)).toBe(BAND_TO);
  });
});

describe("bandGradient", () => {
  it("starts violet on the first square and ends blue on the last, each square continuing the previous one", () => {
    const first = bandGradient(0, 4);
    const second = bandGradient(1, 4);
    const last = bandGradient(3, 4);
    expect(first.startsWith(`linear-gradient(90deg, ${BAND_FROM} 0%`)).toBe(true);
    expect(last.endsWith(`${BAND_TO} 100%)`)).toBe(true);
    // The end of a square is the start of the next one.
    const endOfFirst = first.match(/, (#[0-9a-f]{6}) 100%\)$/)![1];
    expect(second).toContain(`(90deg, ${endOfFirst} 0%`);
  });

  it("wraps around for any index and survives a zero count", () => {
    expect(bandGradient(4, 4)).toBe(bandGradient(0, 4));
    expect(bandGradient(-1, 4)).toBe(bandGradient(3, 4));
    expect(bandGradient(0, 0)).toBe(`linear-gradient(90deg, ${BAND_FROM} 0%, ${BAND_TO} 100%)`);
  });
});
