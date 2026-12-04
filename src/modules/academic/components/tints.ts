/**
 * Colours of the simulator and scenarios (D-81): each subject keeps its own colour (or one of the palette, by its place),
 * each scenario one of the palette, and the A/B comparison uses violet (A) and pink (B). Decorative only: every value
 * is also written.
 */

export const PALETTE = ["#7b2ff7", "#2563eb", "#e0457b", "#0f9d58", "#e08a00", "#0891b2"] as const;

export const SIDE_COLORS = { a: "#7b2ff7", b: "#e0457b" } as const;

export function subjectTint(subject: { color: string | null }, index: number): string {
  return subject.color ?? PALETTE[index % PALETTE.length]!;
}

export function scenarioTint(index: number): string {
  return PALETTE[index % PALETTE.length]!;
}

/** A light background made of a colour, readable with the normal text colour in both themes. */
export const softBg = (color: string) => `color-mix(in oklab, ${color} 14%, var(--card))`;
