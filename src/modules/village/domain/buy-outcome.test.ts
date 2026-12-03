import { describe, expect, it } from "vitest";
import { buyMessage, parseBuyOutcome } from "./buy-outcome";

describe("parseBuyOutcome", () => {
  it("accepts the answers of the function", () => {
    expect(parseBuyOutcome({ outcome: "bought", balance: 5 })).toEqual({ outcome: "bought", balance: 5 });
    expect(parseBuyOutcome({ outcome: "insufficient", balance: 10, price: 90 })?.price).toBe(90);
  });
  it("refuses anything else", () => {
    expect(parseBuyOutcome({ outcome: "free", balance: 1 })).toBeNull();
    expect(parseBuyOutcome(null)).toBeNull();
    expect(parseBuyOutcome({ outcome: "bought" })).toBeNull();
  });
});

describe("buyMessage", () => {
  it("says what is missing, kindly", () => {
    expect(buyMessage({ outcome: "insufficient", balance: 40, price: 90 }, "La cabane")).toContain("50 XP");
  });
  it("covers every outcome", () => {
    for (const outcome of ["bought", "already", "owned", "insufficient", "unknown"] as const) {
      expect(buyMessage({ outcome, balance: 0 }, "La cabane").length).toBeGreaterThan(0);
    }
  });
});
