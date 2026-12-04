import { describe, expect, it } from "vitest";
import { xpAdjustSchema, xpOutcomeMessage } from "./xp-adjust";

const base = {
  userId: "3f2b1c9e-1234-4abc-9def-0123456789ab",
  requestId: "3f2b1c9e-1234-4abc-9def-0123456789ac",
  note: "",
};
const valid = (mode: "add" | "set", value: number) =>
  xpAdjustSchema.safeParse({ ...base, mode, value }).success;

describe("xpAdjustSchema", () => {
  it("accepts adding, removing and setting", () => {
    expect(valid("add", 50)).toBe(true);
    expect(valid("add", -50)).toBe(true);
    expect(valid("set", 0)).toBe(true);
    expect(valid("set", 25_000)).toBe(true);
  });

  it("refuses empty, oversized, negative totals and decimals", () => {
    expect(valid("add", 0)).toBe(false);
    expect(valid("add", 10_001)).toBe(false);
    expect(valid("set", -1)).toBe(false);
    expect(valid("add", 1.5)).toBe(false);
  });
});

describe("xpOutcomeMessage", () => {
  it("tells success from refusal", () => {
    expect(xpOutcomeMessage("adjusted", 120).ok).toBe(true);
    expect(xpOutcomeMessage("negative", 10).ok).toBe(false);
    expect(xpOutcomeMessage("too_large", 10).ok).toBe(false);
  });
});
