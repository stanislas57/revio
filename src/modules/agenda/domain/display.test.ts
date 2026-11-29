import { describe, expect, it } from "vitest";
import { displayTitle } from "./display";

const subjects = [
  { id: "m", name: "Maths" },
  { id: "p", name: "Physique-Chimie" },
  { id: "e", name: "Éducation physique et sportive" },
];
const study = (title: string, subjectId: string | null) => ({ kind: "study", title, subjectId });

describe("displayTitle", () => {
  it("drops « Révision » / « Réviser » before the name of the linked subject", () => {
    expect(displayTitle(study("Révision Maths", "m"), subjects)).toBe("Maths");
    expect(displayTitle(study("Réviser Maths", "m"), subjects)).toBe("Maths");
    expect(displayTitle(study("Révision Physique-Chimie", "p"), subjects)).toBe("Physique-Chimie");
    expect(displayTitle(study("révision de maths", "m"), subjects)).toBe("Maths");
    expect(displayTitle(study("Revision Éducation physique et sportive", "e"), subjects)).toBe(
      "Éducation physique et sportive",
    );
    expect(displayTitle(study("Révision d'Éducation physique et sportive", "e"), subjects)).toBe(
      "Éducation physique et sportive",
    );
  });

  it("keeps a title that says more than the subject, a bare « Révision » and a title without a linked subject", () => {
    expect(displayTitle(study("Révision du chapitre 3", "m"), subjects)).toBe("Révision du chapitre 3");
    expect(displayTitle(study("Révision Maths et Physique", "m"), subjects)).toBe(
      "Révision Maths et Physique",
    );
    expect(displayTitle(study("Révision", "m"), subjects)).toBe("Révision");
    expect(displayTitle(study("Révision Chimie", null), subjects)).toBe("Révision Chimie");
    expect(displayTitle(study("Révision Maths", "zzz"), subjects)).toBe("Révision Maths");
  });

  it("keeps the subject's own spelling and never touches other kinds of events", () => {
    expect(displayTitle(study("Révision MATHS", "m"), subjects)).toBe("Maths");
    expect(displayTitle({ kind: "class", title: "Révision Maths", subjectId: "m" }, subjects)).toBe(
      "Révision Maths",
    );
    expect(displayTitle({ kind: "other", title: "Révision Maths", subjectId: "m" }, subjects)).toBe(
      "Révision Maths",
    );
  });
});
