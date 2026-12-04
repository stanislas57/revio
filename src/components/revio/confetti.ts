// Source : canvas-confetti · Licence ISC · utilisé tel quel (dépendance), couleurs Revio

import {
  CELEBRATION_PRESETS,
  CELEBRATIONS_STORAGE_KEY,
  celebrationAllowed,
  type CelebrationKind,
} from "./celebration";

/** Revio Purple, Social Pink and Electric Lime: the celebration colours of the charter. */
const COLORS = ["#6950ee", "#ed5682", "#d6fa72"];

/** How long the pulse and glow stay on the celebrated element (matches `.celebrate-pulse` in globals.css). */
const PULSE_MS = 900;

function storedSetting(): string | null {
  try {
    return window.localStorage.getItem(CELEBRATIONS_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Whether a celebration may play on this device right now (D-77). Always false on the server. */
export function celebrationsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return celebrationAllowed({
    systemReducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    revioReducedMotion: document.documentElement.dataset.motion === "reduce",
    storedSetting: storedSetting(),
  });
}

function originOf(element: Element): { x: number; y: number } {
  const box = element.getBoundingClientRect();
  return {
    x: (box.left + box.width / 2) / window.innerWidth,
    y: (box.top + box.height / 2) / window.innerHeight,
  };
}

/** Restarts the short pulse and glow on `element`. */
function pulse(element: Element) {
  element.classList.remove("celebrate-pulse");
  // Reading the layout restarts the animation when the same element is celebrated twice in a row.
  void (element as HTMLElement).offsetWidth;
  element.classList.add("celebrate-pulse");
  window.setTimeout(() => element.classList.remove("celebrate-pulse"), PULSE_MS);
}

/**
 * Celebrates an accomplished step once: a light burst of confetti and, when `element` is given, a short pulse and
 * glow on it, the burst starting from it. Does nothing with reduced motion (system or Revio) or when the user
 * turned « Célébrations » off. The library is loaded only when a celebration happens.
 */
export async function celebrate(
  options: {
    kind?: CelebrationKind;
    element?: Element | null;
    origin?: { x: number; y: number };
    particleCount?: number;
  } = {},
) {
  if (!celebrationsEnabled()) return;
  const preset = CELEBRATION_PRESETS[options.kind ?? "quest"];
  const origin = options.origin ?? (options.element ? originOf(options.element) : { x: 0.5, y: 0.6 });
  if (options.element) pulse(options.element);
  const { default: confetti } = await import("canvas-confetti");
  const shared = { colors: COLORS, disableForReducedMotion: true, zIndex: 200, ticks: 160 };
  void confetti({
    ...shared,
    particleCount: options.particleCount ?? preset.particleCount,
    spread: preset.spread,
    startVelocity: 38,
    origin,
  });
  if (preset.sideBursts) {
    const side = Math.round(preset.particleCount / 3);
    void confetti({ ...shared, particleCount: side, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
    void confetti({ ...shared, particleCount: side, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
  }
}
