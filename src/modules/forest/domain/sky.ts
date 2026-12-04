/**
 * The sky of « Ma forêt » follows the time of the device (D-79): dawn, day, dusk or night. Read-only decoration: it
 * changes nothing in the forest. Pure, so it can be tested without a clock.
 */

export type SkyPhase = "dawn" | "day" | "dusk" | "night";

/** Local hours (0-23) at which each phase starts, in order through the day. */
export const SKY_PHASES: readonly { phase: SkyPhase; from: number }[] = [
  { phase: "night", from: 0 },
  { phase: "dawn", from: 6 },
  { phase: "day", from: 8 },
  { phase: "dusk", from: 19 },
  { phase: "night", from: 21 },
];

/** The phase for a local hour (0 to 23; minutes ignored). */
export function skyPhase(hour: number): SkyPhase {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  let current: SkyPhase = "night";
  for (const p of SKY_PHASES) if (h >= p.from) current = p.phase;
  return current;
}

/** What the scene shows in each phase: stars and fireflies only when it is dark enough. */
export function skyFeatures(phase: SkyPhase): { stars: boolean; fireflies: boolean; moon: boolean } {
  return {
    stars: phase === "night" || phase === "dusk",
    fireflies: phase === "night",
    moon: phase === "night",
  };
}

export const SKY_PHASE_NAMES: Record<SkyPhase, string> = {
  dawn: "aube",
  day: "jour",
  dusk: "crépuscule",
  night: "nuit",
};
