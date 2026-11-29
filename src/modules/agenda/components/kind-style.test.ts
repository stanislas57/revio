import { describe, expect, it } from "vitest";
import { cardClass, colorOf } from "./kind-style";

describe("cardClass with a chosen subject colour", () => {
  it("paints a class with the colour the person chose for the subject", () => {
    expect(cardClass("class", 0, "#FDE4F2")).toContain("bg-revio-blush");
    expect(cardClass("class", 1, "#e4d4ff")).toContain("bg-revio-lilac");
    expect(cardClass("class", 0, "#C9B0F8")).toContain("#c9b0f8");
    expect(cardClass("class", 0, "#FFFFFF")).toContain("bg-card");
  });
  it("falls back to lilac and blush by turns without a (known) colour", () => {
    expect(cardClass("class", 0)).toContain("bg-revio-lilac");
    expect(cardClass("class", 1, null)).toContain("bg-revio-blush");
    expect(cardClass("class", 1, "#123456")).toContain("bg-revio-blush");
  });
  it("never recolours revisions, tests or breaks", () => {
    expect(cardClass("study", 0, "#FDE4F2")).toContain("bg-revio-deep");
    expect(cardClass("exam", 0, "#FDE4F2")).toContain("exam-gradient");
  });
});

describe("colorOf", () => {
  it("reads the colour of the subject", () => {
    expect(colorOf("a", [{ id: "a", color: "#FDE4F2" }])).toBe("#FDE4F2");
    expect(colorOf(null, [{ id: "a", color: "#FDE4F2" }])).toBeNull();
    expect(colorOf("zzz", [{ id: "a" }])).toBeNull();
  });
});
