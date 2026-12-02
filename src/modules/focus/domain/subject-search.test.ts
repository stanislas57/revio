import { describe, expect, it } from "vitest";
import { filterSubjects, normalizeSearch, withChosen } from "./subject-search";

const SUBJECTS = [
  { id: "1", name: "Mathématiques" },
  { id: "2", name: "Physique-Chimie" },
  { id: "3", name: "Économie" },
  { id: "4", name: "Histoire-Géo" },
  { id: "5", name: "Éducation physique" },
];

describe("normalizeSearch", () => {
  it("ignores case, accents and extra spaces", () => {
    expect(normalizeSearch("  ÉCONOMIE ")).toBe("economie");
    expect(normalizeSearch("Histoire   Géo")).toBe("histoire geo");
    expect(normalizeSearch("Français")).toBe("francais");
  });
});

describe("filterSubjects", () => {
  it("returns every subject for an empty or blank query", () => {
    expect(filterSubjects(SUBJECTS, "")).toHaveLength(5);
    expect(filterSubjects(SUBJECTS, "   ")).toHaveLength(5);
  });
  it("matches without caring about accents or case", () => {
    expect(filterSubjects(SUBJECTS, "eco").map((s) => s.id)).toEqual(["3"]);
    expect(filterSubjects(SUBJECTS, "MATHEMATIQUES").map((s) => s.id)).toEqual(["1"]);
    expect(filterSubjects(SUBJECTS, "géo").map((s) => s.id)).toEqual(["4"]);
  });
  it("matches a part of the name, anywhere in it", () => {
    expect(filterSubjects(SUBJECTS, "physique").map((s) => s.id)).toEqual(["2", "5"]);
  });
  it("needs every word of the query", () => {
    expect(filterSubjects(SUBJECTS, "education physique").map((s) => s.id)).toEqual(["5"]);
    expect(filterSubjects(SUBJECTS, "physique maths")).toEqual([]);
  });
  it("finds nothing for an unknown word", () => {
    expect(filterSubjects(SUBJECTS, "zzz")).toEqual([]);
  });
});

describe("withChosen", () => {
  const results = filterSubjects(SUBJECTS, "eco");
  it("leaves the results alone when the chosen subject is among them or nothing is chosen", () => {
    expect(withChosen(results, SUBJECTS, "3")).toEqual({ items: results, pinned: null });
    expect(withChosen(results, SUBJECTS, "")).toEqual({ items: results, pinned: null });
  });
  it("puts a filtered-out chosen subject first", () => {
    const r = withChosen(results, SUBJECTS, "1");
    expect(r.items.map((s) => s.id)).toEqual(["1", "3"]);
    expect(r.pinned?.id).toBe("1");
  });
  it("keeps the chosen subject even when nothing matches", () => {
    expect(withChosen([], SUBJECTS, "2").items.map((s) => s.id)).toEqual(["2"]);
  });
  it("ignores an unknown id", () => {
    expect(withChosen(results, SUBJECTS, "nope")).toEqual({ items: results, pinned: null });
  });
});
