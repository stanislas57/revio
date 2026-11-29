import { describe, expect, it } from "vitest";
import { findSubject, SUBJECT_COUNT, subjectKey } from "./subject-catalog";

describe("subject repertoire", () => {
  it("is broad: secondary, BUT and higher education", () => {
    expect(SUBJECT_COUNT).toBeGreaterThan(4000);
    for (const name of [
      "Mathématiques",
      "Sciences économiques et sociales",
      "Prévention-santé-environnement",
      "Contrôle de gestion",
      "Droit des obligations",
      "Biologie cellulaire",
      "Processus traumatiques",
      "Sciences industrielles de l'ingénieur",
      "Japonais",
    ]) {
      expect(findSubject(name)?.name, name).toBe(name);
    }
  });

  it("ignores accents, case, punctuation and little words", () => {
    expect(subjectKey("Management des activités")).toBe(subjectKey("MANAGEMENT D'ACTIVITES"));
    expect(findSubject("MATHEMATIQUES")).toEqual({ name: "Mathématiques", renamed: false });
    expect(findSubject("physique chimie")).toEqual({ name: "Physique-chimie", renamed: false });
  });

  it("expands the abbreviations printed on report cards", () => {
    expect(findSubject("HIST-GEO")).toEqual({ name: "Histoire-géographie", renamed: true });
    expect(findSubject("ED.PHYSIQUE & SPORT.")?.name).toBe("Éducation physique et sportive");
    expect(findSubject("EPS")?.name).toBe("Éducation physique et sportive");
    expect(findSubject("SVT")?.name).toBe("Sciences de la vie et de la Terre");
    expect(findSubject("Maths")?.name).toBe("Mathématiques");
  });

  it("keeps the level and the kind of course the document gives", () => {
    expect(findSubject("ANGLAIS LV1")?.name).toBe("Anglais LV1");
    expect(findSubject("Probabilités 2")?.name).toBe("Probabilités 2");
    expect(findSubject("Spécialité NSI")?.name).toBe("Spécialité Numérique et sciences informatiques");
  });

  it("does not replace the document's words by other words", () => {
    expect(findSubject("Management des activités")).toEqual({
      name: "Management des activités",
      renamed: false,
    });
  });

  it("knows what it does not know", () => {
    expect(findSubject("Malus absentéisme")).toBeNull();
    expect(findSubject("Lorem ipsum")).toBeNull();
  });
});
