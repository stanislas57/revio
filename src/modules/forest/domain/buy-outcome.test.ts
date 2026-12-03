import { describe, expect, it } from "vitest";
import { buyMessage, parseBuyOutcome } from "./buy-outcome";

describe("parseBuyOutcome", () => {
  it("accepts the answers of the function", () => {
    expect(parseBuyOutcome({ outcome: "bought", balance: 5 })).toEqual({ outcome: "bought", balance: 5 });
    expect(parseBuyOutcome({ outcome: "insufficient", balance: 10, price: 90 })?.price).toBe(90);
    expect(parseBuyOutcome({ outcome: "full", balance: 10 })?.outcome).toBe("full");
  });
  it("refuses anything else", () => {
    expect(parseBuyOutcome({ outcome: "free", balance: 1 })).toBeNull();
    expect(parseBuyOutcome({ outcome: "owned", balance: 1 })).toBeNull();
    expect(parseBuyOutcome(null)).toBeNull();
    expect(parseBuyOutcome({ outcome: "bought" })).toBeNull();
  });
});

describe("buyMessage", () => {
  it("says what is missing, kindly", () => {
    expect(buyMessage({ outcome: "insufficient", balance: 40, price: 90 }, "Chêne")).toContain("50 XP");
  });
  it("is cheerful when a tree is planted, and kind when the clearing is full", () => {
    expect(buyMessage({ outcome: "bought", balance: 0 }, "Chêne")).toBe(
      "Bravo ! Chêne planté dans ta forêt.",
    );
    expect(buyMessage({ outcome: "full", balance: 0 }, "Chêne")).toContain("25 arbres");
  });
  it("covers every outcome", () => {
    for (const outcome of ["bought", "already", "insufficient", "full", "unknown"] as const) {
      expect(buyMessage({ outcome, balance: 0 }, "Chêne").length).toBeGreaterThan(0);
    }
  });
});
