import type { AgendaItem } from "../domain/types";

type Kind = AgendaItem["kind"];

/** The four colours « Ajouter une matière » offers, as the classes of a card (text colours checked for contrast). */
const SUBJECT_CLASS: Record<string, string> = {
  "#e4d4ff": "bg-revio-lilac text-foreground",
  "#fde4f2": "bg-revio-blush text-foreground",
  "#ffffff": "border-[1.5px] border-revio-lilac-line bg-card text-foreground",
  "#c9b0f8": "bg-[#c9b0f8] text-revio-midnight",
};

/**
 * Colours of the timetable cards, by kind, as in the design: courses alternate between lilac and blush (by subject),
 * a revision is Deep Violet, a test is the violet-to-magenta gradient, "other" is a white card with a lilac outline.
 * The text colours are chosen for contrast on each background, light and dark.
 */
export function cardClass(kind: Kind, tint = 0, color: string | null = null): string {
  switch (kind) {
    case "class":
      // The colour the person chose for the subject (one of the design's four), else lilac and blush by turns.
      if (color) {
        const chosen = SUBJECT_CLASS[color.toLowerCase()];
        if (chosen) return chosen;
      }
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

/** The colour chosen for a subject, null when none. */
export function colorOf(
  subjectId: string | null,
  subjects: { id: string; color?: string | null }[],
): string | null {
  return subjectId === null ? null : (subjects.find((s) => s.id === subjectId)?.color ?? null);
}
