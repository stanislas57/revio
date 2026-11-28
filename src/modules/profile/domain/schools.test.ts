import { describe, expect, it } from "vitest";
import { describeSchool, mySchoolSchema, normalizeSearch, schoolSearchSchema } from "./schools";

describe("normalizeSearch", () => {
  it("removes accents, capitals and punctuation", () => {
    expect(normalizeSearch("  Lycée Saint-Exupéry, Valserhône ")).toBe("lycee saint exupery valserhone");
    expect(normalizeSearch("Université Paris-Saclay")).toBe("universite paris saclay");
  });
});

describe("schoolSearchSchema", () => {
  it("normalises the query and defaults to every kind", () => {
    const parsed = schoolSearchSchema.parse({ query: "  Éco  " });
    expect(parsed).toEqual({ query: "eco", kind: null });
  });
  it("rejects a query that is too short once normalised", () => {
    expect(schoolSearchSchema.safeParse({ query: " é " }).success).toBe(false);
    expect(schoolSearchSchema.safeParse({ query: "x".repeat(81) }).success).toBe(false);
  });
  it("rejects an unknown kind", () => {
    expect(schoolSearchSchema.safeParse({ query: "paris", kind: "collège" }).success).toBe(false);
  });
});

describe("mySchoolSchema", () => {
  it("accepts a UAI code or null, nothing else", () => {
    expect(mySchoolSchema.safeParse({ schoolId: "0920894X" }).success).toBe(true);
    expect(mySchoolSchema.safeParse({ schoolId: null }).success).toBe(true);
    expect(mySchoolSchema.safeParse({ schoolId: "x'; drop" }).success).toBe(false);
  });
});

describe("describeSchool", () => {
  it("joins place and status", () => {
    expect(describeSchool({ city: "Bagneux", department: "Hauts-de-Seine", isPublic: false })).toBe(
      "Bagneux, Hauts-de-Seine · privé",
    );
    expect(describeSchool({ city: null, department: null, isPublic: null })).toBe("");
  });
});

describe("typed school name", () => {
  const parse = (customSchoolName: string | null, schoolId: string | null = null) =>
    mySchoolSchema.safeParse({ schoolId, customSchoolName });

  it("is trimmed and single-spaced", () => {
    expect(parse("  École   du   Web ").data?.customSchoolName).toBe("École du Web");
  });
  it("must have 2 to 120 characters once cleaned", () => {
    expect(parse(" a ").success).toBe(false);
    expect(parse("x".repeat(121)).success).toBe(false);
    expect(parse("42").success).toBe(true);
  });
  it("cannot come with a listed school", () => {
    expect(parse("HETIC", "0920894X").success).toBe(false);
  });
});
