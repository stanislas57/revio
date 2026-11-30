/**
 * Pure maths of the sliding strip of the home (D-56). The strip repeats its set of tiles so that it can loop: the real set
 * is the first one, the others are look-alikes. The scroll position always stays in the second set, so there is room to
 * slide either way, and it jumps by one set width (invisible, the sets are identical) when it leaves it.
 */

/** How many sets are needed to fill `viewport` px, with one extra on each side so the jump is never seen (at least three). */
export function copiesFor(viewport: number, setWidth: number): number {
  if (setWidth <= 0) return 3;
  return Math.max(3, Math.ceil(viewport / setWidth) + 2);
}

/** Brings a scroll position back into [setWidth, 2 × setWidth) by whole set widths. */
export function wrapScroll(position: number, setWidth: number): number {
  if (setWidth <= 0) return position;
  let p = position;
  while (p >= 2 * setWidth) p -= setWidth;
  while (p < setWidth) p += setWidth;
  return p;
}

/** Slow drift: whole pixels to scroll after `dtMs` at `speed` px/s, and what is left over (the browser scrolls by pixels). */
export function drift(accumulated: number, speed: number, dtMs: number): { step: number; rest: number } {
  const total = accumulated + (speed * dtMs) / 1000;
  const step = Math.trunc(total);
  return { step, rest: total - step };
}

/** Friction of a flick: the speed (px/s) after `dtMs`; it halves about every 0.25 s and stops under 12 px/s. */
export function inertia(speed: number, dtMs: number): number {
  const next = speed * Math.pow(0.5, dtMs / 250);
  return Math.abs(next) < 12 ? 0 : next;
}

/** A flick never goes faster than this (px/s): the strip must not fly past all its tiles. */
export const MAX_FLICK = 3000;

/** Speed (px/s) of a drag from its last samples [time ms, x px]: the scroll goes the other way than the pointer. */
export function flickSpeed(samples: readonly (readonly [number, number])[]): number {
  if (samples.length < 2) return 0;
  const [t0, x0] = samples[0]!;
  const [t1, x1] = samples[samples.length - 1]!;
  const dt = t1 - t0;
  if (dt <= 0) return 0;
  const speed = (-(x1 - x0) / dt) * 1000;
  return Math.max(-MAX_FLICK, Math.min(MAX_FLICK, speed));
}
