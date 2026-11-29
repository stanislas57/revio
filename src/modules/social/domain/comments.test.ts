import { describe, expect, it } from "vitest";
import { COMMENT_MAX_LENGTH, commentBodySchema, hasLink } from "./comments";

describe("commentBodySchema", () => {
  it("trims and accepts an ordinary comment", () => {
    expect(commentBodySchema.parse("  Bien joué !  ")).toBe("Bien joué !");
  });

  it("rejects an empty or a too long comment", () => {
    expect(commentBodySchema.safeParse("   ").success).toBe(false);
    expect(commentBodySchema.safeParse("a".repeat(COMMENT_MAX_LENGTH)).success).toBe(true);
    expect(commentBodySchema.safeParse("a".repeat(COMMENT_MAX_LENGTH + 1)).success).toBe(false);
  });

  it("refuses links, with or without a protocol", () => {
    for (const text of ["va sur https://x.test", "www.exemple.test", "discord.gg/abc", "Regarde site.FR !"]) {
      expect(hasLink(text), text).toBe(true);
    }
  });

  it("does not take ordinary sentences for links", () => {
    for (const text of ["Fini.Comme prévu", "2.5 h de maths", "super.coool", "à 18.30 ?"]) {
      expect(hasLink(text), text).toBe(false);
    }
  });
});
