"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * One line of small text that scrolls slowly from start to end and back when it is longer than its box (« Ma soirée
 * organisée », the advice under each subject): nothing is cut any more. Short text does not move. With reduced motion
 * (system or « Réduire les animations ») the text wraps on several lines instead (`.revio-marquee` in globals.css).
 */
export function ScrollingLine({ text, className }: { text: string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const outer = box.current;
    const inner = track.current;
    if (!outer || !inner) return;
    const measure = () => setShift(Math.max(0, inner.scrollWidth - outer.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    return () => observer.disconnect();
  }, [text]);

  const style =
    shift > 0
      ? ({
          "--marquee-shift": `-${shift}px`,
          // About 30 px per second, never shorter than 6 s for the whole way there and back.
          "--marquee-duration": `${Math.max(6, (shift / 30) * 2 + 3)}s`,
        } as CSSProperties)
      : undefined;

  return (
    <span ref={box} className={cn("revio-marquee block overflow-hidden", className)}>
      <span
        ref={track}
        style={style}
        className={cn("revio-marquee-track inline-block whitespace-nowrap", shift > 0 && "is-scrolling")}
      >
        {text}
      </span>
    </span>
  );
}
