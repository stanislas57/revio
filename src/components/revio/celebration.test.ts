import { describe, expect, it } from "vitest";
import {
  CELEBRATION_KINDS,
  CELEBRATION_PRESETS,
  celebrationAllowed,
  sessionCelebrationKind,
} from "./celebration";

const base = { systemReducedMotion: false, revioReducedMotion: false, storedSetting: null };

describe("celebrationAllowed", () => {
  it("plays by default", () => {
    expect(celebrationAllowed(base)).toBe(true);
  });

  it("respects the system reduced-motion preference", () => {
    expect(celebrationAllowed({ ...base, systemReducedMotion: true })).toBe(false);
  });

  it("respects Revio's own « Réduire les animations »", () => {
    expect(celebrationAllowed({ ...base, revioReducedMotion: true })).toBe(false);
  });

  it("stops when the user turned celebrations off on this device", () => {
    expect(celebrationAllowed({ ...base, storedSetting: "off" })).toBe(false);
    expect(celebrationAllowed({ ...base, storedSetting: "on" })).toBe(true);
  });
});

describe("CELEBRATION_PRESETS", () => {
  it("has a light preset for every kind", () => {
    for (const kind of CELEBRATION_KINDS) {
      const preset = CELEBRATION_PRESETS[kind];
      expect(preset.particleCount).toBeGreaterThan(0);
      expect(preset.particleCount).toBeLessThanOrEqual(120);
    }
  });

  it("celebrates rare milestones more than everyday steps", () => {
    expect(CELEBRATION_PRESETS.level.particleCount).toBeGreaterThan(
      CELEBRATION_PRESETS.session.particleCount,
    );
    expect(CELEBRATION_PRESETS.session.particleCount).toBeGreaterThan(
      CELEBRATION_PRESETS.grade.particleCount,
    );
    expect(CELEBRATION_PRESETS.grade.sideBursts).toBe(false);
    expect(CELEBRATION_PRESETS.level.sideBursts).toBe(true);
  });
});

describe("sessionCelebrationKind", () => {
  it("celebrates a finished session", () => {
    expect(sessionCelebrationKind({ belowMinimum: false, leveledUp: false })).toBe("session");
  });

  it("celebrates a level up more", () => {
    expect(sessionCelebrationKind({ belowMinimum: false, leveledUp: true })).toBe("level");
  });

  it("does not celebrate a session below the minimum", () => {
    expect(sessionCelebrationKind({ belowMinimum: true, leveledUp: true })).toBeNull();
  });
});
