"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { copiesFor, drift, flickSpeed, inertia, wrapScroll } from "./auto-strip-math";

/** Slow drift, in pixels a second. */
const SPEED = 22;

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    mq.removeEventListener("change", onChange);
    mo.disconnect();
  };
}
const reducedNow = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.dataset.motion === "reduce";

/**
 * A row of tiles that slides slowly by itself, without ever stopping, and loops (D-56). You can take hold of it: a finger
 * scrolls it with the phone's own momentum, a mouse drags it and lets go with a flick that slows down, a trackpad or a wheel
 * scrolls it sideways, and the arrow keys move it when it has the focus. The drift carries on all the time: it only gives way
 * to the hand while the hand is on it, and takes over again as soon as it lets go. With « reduced motion » (the system's or the
 * setting « Réduire les animations ») it never moves by itself: that is the way out for whoever does not want movement.
 *
 * The first set of tiles is the real one (screen readers and the tab key only see it); the others are look-alikes that
 * make the loop, hidden from assistive technology and out of the tab order, yet clickable.
 */
export function AutoStrip({ label, items }: { label: string; items: { key: string; node: ReactNode }[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const firstSet = useRef<HTMLUListElement>(null);
  const [copies, setCopies] = useState(3);
  const reduced = useSyncExternalStore(subscribeMotion, reducedNow, () => true);
  const state = useRef({ reduced: true, dragging: false, touching: false, visible: true });
  const pressed = useRef(false);
  const drag = useRef({ startX: 0, startScroll: 0, moved: 0, samples: [] as [number, number][], speed: 0 });

  useEffect(() => {
    state.current.reduced = reduced;
  }, [reduced]);

  const setWidth = useCallback(() => firstSet.current?.offsetWidth ?? 0, []);

  // How many sets are needed, and the start in the second one so there is room to slide either way.
  useLayoutEffect(() => {
    const el = viewport.current;
    const set = firstSet.current;
    if (!el || !set) return;
    const measure = () => {
      const w = set.offsetWidth;
      setCopies(copiesFor(el.clientWidth, w));
      el.scrollLeft = wrapScroll(el.scrollLeft, w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(set);
    return () => ro.disconnect();
  }, [items.length]);

  // The look-alike tiles are not tab stops.
  useEffect(() => {
    viewport.current
      ?.querySelectorAll<HTMLElement>("[data-copy='true'] a, [data-copy='true'] button")
      .forEach((n) => n.setAttribute("tabindex", "-1"));
  }, [copies, items]);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let raf = 0;
    let last = performance.now();
    let rest = 0;
    const io = new IntersectionObserver(([e]) => {
      state.current.visible = e?.isIntersecting ?? true;
    });
    io.observe(el);
    // The drift gives way only while a finger is on the strip (it would fight the finger).
    const down = () => {
      state.current.touching = true;
    };
    const up = () => {
      state.current.touching = false;
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    el.addEventListener("touchcancel", up, { passive: true });
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const s = state.current;
      const w = setWidth();
      if (s.dragging) {
        // the scroll position is set by the pointer
      } else if (drag.current.speed !== 0) {
        el.scrollLeft += (drag.current.speed * dt) / 1000;
        drag.current.speed = inertia(drag.current.speed, dt);
      } else if (!s.reduced && !s.touching && s.visible && !document.hidden) {
        const { step, rest: r } = drift(rest, SPEED, dt);
        rest = r;
        if (step) el.scrollLeft += step;
      }
      if (w > 0) {
        const wrapped = wrapScroll(el.scrollLeft, w);
        if (wrapped !== el.scrollLeft) el.scrollLeft = wrapped;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
    };
  }, [setWidth]);

  // A mouse takes hold of the strip (a finger keeps the browser's own scrolling and momentum). The strip only captures the
  // pointer once it has really moved: a plain click still reaches the tile under the pointer.
  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = viewport.current!;
    drag.current = {
      startX: e.clientX,
      startScroll: el.scrollLeft,
      moved: 0,
      samples: [[performance.now(), e.clientX]],
      speed: 0,
    };
    pressed.current = true;
  }
  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!pressed.current) return;
    const el = viewport.current!;
    const dx = e.clientX - drag.current.startX;
    drag.current.moved = Math.max(drag.current.moved, Math.abs(dx));
    if (!state.current.dragging) {
      if (drag.current.moved <= 4) return;
      state.current.dragging = true;
      el.setPointerCapture(e.pointerId);
    }
    el.scrollLeft = drag.current.startScroll - dx;
    const s = drag.current.samples;
    s.push([performance.now(), e.clientX]);
    while (s.length > 2 && s[s.length - 1]![0] - s[0]![0] > 100) s.shift();
  }
  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (!pressed.current) return;
    pressed.current = false;
    if (!state.current.dragging) return;
    state.current.dragging = false;
    if (viewport.current?.hasPointerCapture(e.pointerId)) viewport.current.releasePointerCapture(e.pointerId);
    drag.current.speed = flickSpeed(drag.current.samples);
  }

  const sets = Array.from({ length: copies }, (_, i) => i);
  return (
    <div
      ref={viewport}
      role="region"
      aria-label={label}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      // A click that ends a drag must not open the tile under the pointer.
      onClickCapture={(e) => {
        if (drag.current.moved > 4) {
          e.preventDefault();
          e.stopPropagation();
          drag.current.moved = 0;
        }
      }}
      onDragStart={(e) => e.preventDefault()}
      className={cn(
        "flex cursor-grab [scrollbar-width:none] overflow-x-auto overscroll-x-contain py-3 select-none active:cursor-grabbing [&::-webkit-scrollbar]:hidden",
        "[mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
      )}
      data-testid="auto-strip"
    >
      {sets.map((i) => (
        <ul
          key={i}
          ref={i === 0 ? firstSet : undefined}
          data-copy={i === 0 ? undefined : "true"}
          aria-hidden={i === 0 ? undefined : true}
          className="flex shrink-0 gap-4 pr-4"
        >
          {items.map((it) => (
            <li key={it.key} className="shrink-0">
              {it.node}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
