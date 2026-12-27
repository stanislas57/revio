import { describe, expect, it } from "vitest";
import {
  isPronoteUrl,
  isSyncStale,
  parsePronoteQr,
  planPronoteSync,
  pronotePinSchema,
  pronoteSubjectName,
  type PronoteGradeInput,
} from "./pronote";

const grade = (over: Partial<PronoteGradeInput> = {}): PronoteGradeInput => ({
  id: "g1",
  subject: { id: "s1", name: "MATHEMATIQUES" },
  value: { kind: 0, points: 14.5 },
  outOf: { kind: 0, points: 20 },
  coefficient: 2,
  date: "2026-11-12",
  comment: "Contrôle chapitre 3",
  ...over,
});

describe("the Pronote server and QR code", () => {
  it("accepts only an https server of index-education.net", () => {
    expect(isPronoteUrl("https://0123456a.index-education.net/pronote/mobile.eleve.html")).toBe(true);
    expect(isPronoteUrl("http://0123456a.index-education.net/pronote/")).toBe(false);
    expect(isPronoteUrl("https://index-education.net.evil.fr/pronote/")).toBe(false);
    expect(isPronoteUrl("https://user:pw@0123456a.index-education.net/")).toBe(false);
    expect(isPronoteUrl("https://0123456a.index-education.net:8443/")).toBe(false);
    expect(isPronoteUrl("pas une adresse")).toBe(false);
  });
  it("reads a Pronote QR code and refuses anything else", () => {
    const qr = {
      jeton: "abc",
      login: "def",
      url: "https://0123456a.index-education.net/pronote/mobile.eleve.html",
    };
    expect(parsePronoteQr(JSON.stringify(qr))).toEqual(qr);
    expect(parsePronoteQr(JSON.stringify({ ...qr, url: "https://exemple.fr/" }))).toBeNull();
    expect(parsePronoteQr("https://exemple.fr")).toBeNull();
    expect(parsePronoteQr(JSON.stringify({ jeton: "abc" }))).toBeNull();
  });
  it("wants a 4-digit code", () => {
    expect(pronotePinSchema.safeParse("0420").success).toBe(true);
    expect(pronotePinSchema.safeParse("42").success).toBe(false);
    expect(pronotePinSchema.safeParse("abcd").success).toBe(false);
  });
});

describe("pronoteSubjectName", () => {
  it("uses the repertoire's spelling when it knows the subject", () => {
    expect(pronoteSubjectName("MATHEMATIQUES")).toBe("Mathématiques");
  });
  it("writes an unknown all-caps name in lower case", () => {
    expect(pronoteSubjectName("ZZZ ATELIER XYZ")).toBe("Zzz atelier xyz");
    expect(pronoteSubjectName("Atelier Xyz")).toBe("Atelier Xyz");
  });
});

describe("planPronoteSync", () => {
  it("links a Revio subject of the same name instead of creating a duplicate", () => {
    const plan = planPronoteSync({
      subjects: [{ id: "r1", name: "Mathématiques", externalId: null, archived: false }],
      grades: [],
      pronote: [grade()],
      complete: true,
    });
    expect(plan.link).toEqual([{ subjectId: "r1", externalId: "pronote:subject:s1" }]);
    expect(plan.create).toEqual([]);
    expect(plan.upsert).toEqual([
      {
        externalId: "pronote:grade:g1",
        subjectExternalId: "pronote:subject:s1",
        value: 14.5,
        maxValue: 20,
        coefficient: 2,
        gradedOn: "2026-11-12",
        label: "Contrôle chapitre 3",
      },
    ]);
  });
  it("creates a subject once for several grades, and a grade listed twice (two periods) once", () => {
    const plan = planPronoteSync({
      subjects: [],
      grades: [],
      pronote: [grade(), grade({ id: "g2" }), grade()],
      complete: true,
    });
    expect(plan.create).toEqual([{ externalId: "pronote:subject:s1", name: "Mathématiques" }]);
    expect(plan.upsert.map((g) => g.externalId)).toEqual(["pronote:grade:g1", "pronote:grade:g2"]);
  });
  it("does not touch a subject already linked", () => {
    const plan = planPronoteSync({
      subjects: [{ id: "r1", name: "Maths perso", externalId: "pronote:subject:s1", archived: false }],
      grades: [],
      pronote: [grade()],
      complete: true,
    });
    expect(plan.link).toEqual([]);
    expect(plan.create).toEqual([]);
  });
  it("keeps real grades and the ones counted 0, skips absent, exempted, not graded and broken values", () => {
    const plan = planPronoteSync({
      subjects: [],
      grades: [],
      pronote: [
        grade({ id: "a", value: { kind: 6, points: -1 }, comment: "" }),
        grade({ id: "b", value: { kind: 1, points: -1 } }),
        grade({ id: "c", value: { kind: 2, points: -1 } }),
        grade({ id: "d", value: { kind: 0, points: 25 } }),
        grade({ id: "e", outOf: { kind: 0, points: 0 } }),
        grade({ id: "f", date: "12/11/2026" }),
      ],
      complete: true,
    });
    expect(plan.upsert.map((g) => [g.externalId, g.value, g.label])).toEqual([
      ["pronote:grade:a", 0, "compté 0"],
    ]);
    expect(plan.skipped).toBe(5);
  });
  it("removes grades Pronote no longer lists, only when everything was read", () => {
    const input = {
      subjects: [],
      grades: [
        { id: "old", externalId: "pronote:grade:gone" },
        { id: "kept", externalId: "pronote:grade:g1" },
      ],
      pronote: [grade()],
    };
    expect(planPronoteSync({ ...input, complete: true }).remove).toEqual(["old"]);
    expect(planPronoteSync({ ...input, complete: false }).remove).toEqual([]);
  });
});

describe("isSyncStale", () => {
  const now = Date.parse("2026-12-28T12:00:00Z");
  it("asks for a new sync after two hours or when never synced", () => {
    expect(isSyncStale(null, now)).toBe(true);
    expect(isSyncStale("2026-12-28T11:00:00Z", now)).toBe(false);
    expect(isSyncStale("2026-12-28T09:00:00Z", now)).toBe(true);
  });
});
