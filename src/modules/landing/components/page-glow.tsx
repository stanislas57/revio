import type { CSSProperties } from "react";

/**
 * Halos of violet light that drift slowly behind the whole page (D-114). Decorative, CSS only, pale enough never to
 * lower the text's contrast; still with reduced motion, and stopped by the pause button.
 */
const HALOS = [
  { top: "8%", left: "-10%", size: "34rem", color: "#d3efe6", d: "46s", delay: "0s" },
  { top: "30%", left: "70%", size: "30rem", color: "#e3f2ed", d: "52s", delay: "-14s" },
  { top: "55%", left: "5%", size: "28rem", color: "#dcf1ea", d: "58s", delay: "-27s" },
  { top: "78%", left: "60%", size: "32rem", color: "#d3efe6", d: "50s", delay: "-8s" },
] as const;

export function PageGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {HALOS.map((h) => (
        <span
          key={h.top}
          className="landing-drift landing-halo absolute rounded-full opacity-60 blur-3xl"
          style={
            {
              top: h.top,
              left: h.left,
              width: h.size,
              height: h.size,
              background: h.color,
              "--d": h.d,
              "--delay": h.delay,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
