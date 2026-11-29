/**
 * What a card of the timetable writes as its title. A revision is already a Deep Violet card, labelled « Révision »
 * for screen readers and in the legend: « Révision Maths » only needs « Maths » (the name can then be read in full on
 * a narrow card). DISPLAY ONLY: the stored title is never changed, so no event is rewritten, a title typed by hand is
 * respected, and editing or deleting an event still shows its real title.
 *
 * The prefix goes only when what follows is exactly the name of the subject the event is linked to
 * (« Révision Maths » / « Réviser de Maths » for Maths), never in « Révision du chapitre 3 » or a bare « Révision ».
 */
const PREFIX = /^(?:r[ée]vision|r[ée]viser)\s+(?:de\s+|d['’]\s*|du\s+|des\s+)?/i;

const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’']/g, " ").replace(/\s+/g, " ").trim();

export function displayTitle(
  item: { kind: string; title: string; subjectId: string | null },
  subjects: readonly { id: string; name: string }[],
): string {
  if (item.kind !== "study" || item.subjectId === null) return item.title;
  const subject = subjects.find((s) => s.id === item.subjectId);
  if (!subject) return item.title;
  const rest = item.title.replace(PREFIX, "");
  if (rest === item.title || rest.trim() === "") return item.title;
  return fold(rest) === fold(subject.name) ? subject.name : item.title;
}
