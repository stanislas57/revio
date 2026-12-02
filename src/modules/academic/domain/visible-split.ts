/** How many subjects, and how many grades of a subject, are shown before the dropdown (D-64). */
export const VISIBLE_SUBJECTS = 3;
export const VISIBLE_GRADES = 3;

/**
 * Splits a list into what is shown and what goes in the dropdown. There is NO dropdown (`rest` empty) when the list
 * has `visible` items or fewer: a dropdown for one hidden item would only be a detour.
 */
export function splitVisible<T>(items: readonly T[], visible: number): { shown: T[]; rest: T[] } {
  return { shown: items.slice(0, visible), rest: items.slice(visible) };
}
