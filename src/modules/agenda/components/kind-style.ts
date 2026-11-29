import type { AgendaItem } from "../domain/types";

type Kind = AgendaItem["kind"];

/**
 * Colours of the timetable cards, by kind, as in the design: courses alternate between lilac and blush (by subject),
 * a revision is Deep Violet, a test is the violet-to-magenta gradient, "other" is a white card with a lilac outline.
 * The text colours are chosen for contrast on each background, light and dark.
 */
export function cardClass(kind: Kind, tint = 0): string {
  switch (kind) {
    case "class":
      return tint % 2 === 0 ? "bg-revio-lilac text-foreground" : "bg-revio-blush text-foreground";
    case "study":
      return "bg-revio-deep text-white";
    case "exam":
      return "bg-[image:var(--revio-exam-gradient)] text-white";
    case "unavailable":
      return "border border-dashed border-revio-lilac-line bg-muted text-foreground";
    case "other":
      return "border-[1.5px] border-revio-lilac-line bg-card text-foreground";
  }
}

/** The colour of the small lines (time, place) on a card of that kind. */
export function subTextClass(kind: Kind): string {
  return kind === "study"
    ? "text-revio-deep-text"
    : kind === "exam"
      ? "text-white/90"
      : "text-revio-text-readable";
}

/** The tint index of a subject: its position in the (sorted) list, so the colours do not change between visits. */
export function tintOf(subjectId: string | null, subjects: { id: string }[]): number {
  return subjectId === null
    ? 0
    : Math.max(
        0,
        subjects.findIndex((s) => s.id === subjectId),
      );
}
