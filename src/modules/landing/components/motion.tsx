"use client";

import { Pause, Play } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { MockBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";

/**
 * The moving parts of the public pages (D-106). All decorative (aria-hidden) except the pause button. Nothing here
 * runs with `prefers-reduced-motion: reduce` (CSS in landing.css, and the pointer listeners are not attached).
 */

const MOTION_KEY = "revio-landing-motion";
const MOTION_EVENT = "revio-landing-motion";

function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * « Mettre les animations en pause » / « Relancer les animations » (WCAG 2.2.2: what moves for more than five seconds
 * can be paused). Sets `data-motion` on the closest `.landing-root`; the choice is remembered on this device.
 */
function subscribeMotion(callback: () => void): () => void {
  window.addEventListener(MOTION_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(MOTION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
const motionPaused = () => window.localStorage.getItem(MOTION_KEY) === "paused";

export function MotionToggle({ className }: { className?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const paused = useSyncExternalStore(subscribeMotion, motionPaused, () => false);

  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>(".landing-root");
    if (root) root.dataset.motion = paused ? "paused" : "running";
  }, [paused]);

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={paused}
      onClick={() => {
        window.localStorage.setItem(MOTION_KEY, paused ? "running" : "paused");
        window.dispatchEvent(new Event(MOTION_EVENT));
      }}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-revio-lilac-line bg-white/80 text-revio-primary-hover outline-none hover:bg-white focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20",
        className,
      )}
    >
      {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
      <span className="sr-only">{paused ? "Relancer les animations" : "Mettre les animations en pause"}</span>
    </button>
  );
}

/** The stickers that float in the sky: emoji of subjects, XP, a tree, a flame… */
const STICKERS = [
  { e: "📐", top: "14%", left: "6%", d: "7s", r: "-8deg", depth: "26px", size: "text-3xl" },
  { e: "🌳", top: "62%", left: "4%", d: "8s", r: "6deg", depth: "18px", size: "text-4xl" },
  { e: "✨", top: "8%", left: "48%", d: "5.5s", r: "10deg", depth: "34px", size: "text-2xl" },
  { e: "📖", top: "22%", left: "90%", d: "6.5s", r: "8deg", depth: "22px", size: "text-3xl" },
  { e: "🔥", top: "72%", left: "92%", d: "7.5s", r: "-6deg", depth: "30px", size: "text-3xl" },
  { e: "🧪", top: "44%", left: "95%", d: "9s", r: "-10deg", depth: "16px", size: "text-2xl" },
  { e: "🌍", top: "86%", left: "40%", d: "8.5s", r: "5deg", depth: "20px", size: "text-2xl" },
] as const;

/**
 * The background of a public page: four coloured blobs that drift slowly and stickers that float, both following the
 * pointer a little. Decorative, behind everything, never under the text's contrast (the blobs are pale).
 */
export function LandingSky({ stickers = true, className }: { stickers?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || reducedMotion()) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node.style.setProperty("--px", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        node.style.setProperty("--py", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div className="absolute inset-0 opacity-70 dark:opacity-40">
        <span className="landing-aurora absolute -top-24 -left-24 size-[26rem] rounded-full bg-[#d9c4ff] blur-3xl" />
        <span className="landing-aurora absolute top-10 -right-28 size-[24rem] rounded-full bg-[#ffd0ea] blur-3xl" />
        <span className="landing-aurora absolute top-[45%] left-[30%] size-[22rem] rounded-full bg-[#cfe0ff] blur-3xl" />
        <span className="landing-aurora absolute -bottom-24 left-[8%] size-[18rem] rounded-full bg-[#e6ffa8] blur-3xl" />
      </div>
      {stickers &&
        STICKERS.map((s) => (
          <span
            key={s.e}
            className="landing-parallax absolute hidden sm:block"
            style={{ top: s.top, left: s.left, "--depth": s.depth } as CSSProperties}
          >
            <span
              className={cn("landing-float block drop-shadow-[0_8px_12px_rgb(51_42_143/0.25)]", s.size)}
              style={{ "--d": s.d, "--r": s.r } as CSSProperties}
            >
              {s.e}
            </span>
          </span>
        ))}
    </div>
  );
}

/** A gradient bar at the very top that fills as the page is read. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let frame = 0;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      node.style.setProperty("--progress", max > 0 ? String(Math.min(1, window.scrollY / max)) : "0");
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden
      className="landing-progress fixed inset-x-0 top-0 z-50 h-1 bg-[linear-gradient(90deg,#7b2ff7,#c0157a,#2f5bd8,#c6f432)]"
    />
  );
}

/**
 * A card that leans towards the mouse, with a soft light where the pointer is. Only with a mouse and without
 * reduced motion; a finger or a keyboard sees a flat card.
 */
export function Tilt({
  children,
  className,
  max = 7,
}: {
  children: ReactNode;
  className?: string;
  /** The largest angle, in degrees. */
  max?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const node = ref.current;
    if (!node || e.pointerType !== "mouse" || reducedMotion()) return;
    const box = node.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    node.style.setProperty("--ry", `${((x - 0.5) * 2 * max).toFixed(2)}deg`);
    node.style.setProperty("--rx", `${((0.5 - y) * 2 * max).toFixed(2)}deg`);
    node.style.setProperty("--gx", `${(x * 100).toFixed(0)}%`);
    node.style.setProperty("--gy", `${(y * 100).toFixed(0)}%`);
    node.style.setProperty("--glare", "1");
    node.style.setProperty("--lift", "-4px");
  };
  const onLeave = () => {
    const node = ref.current;
    if (!node) return;
    for (const p of ["--rx", "--ry", "--glare", "--lift"]) node.style.removeProperty(p);
  };
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("landing-tilt relative", className)}
    >
      {children}
      <span aria-hidden className="landing-glare pointer-events-none absolute inset-0 rounded-[inherit]" />
    </div>
  );
}

type Piece = { id: number; x: number; y: number; dx: string; dy: string; rot: string; char: string };

const CONFETTI = ["✦", "★", "●", "▲", "✿"];
const CONFETTI_COLOURS = ["#7b2ff7", "#c0157a", "#2f5bd8", "#9bd10f", "#f59e0b"];

/**
 * Confetti from a point, once per call. `fire(event)` shoots from the clicked element (or the pointer). Returns the
 * layer to render inside a `relative` box. Nothing is shot with reduced motion (the layer is hidden by CSS).
 */
export function useBurst(): [
  ReactNode,
  (e: React.MouseEvent<HTMLElement>, chars?: readonly string[]) => void,
] {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const box = useRef<HTMLSpanElement>(null);
  const seq = useRef(0);
  const fire = useCallback((e: React.MouseEvent<HTMLElement>, chars: readonly string[] = CONFETTI) => {
    if (reducedMotion()) return;
    const host = box.current?.getBoundingClientRect();
    if (!host) return;
    const target = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX || target.left + target.width / 2) - host.left;
    const y = (e.clientY || target.top + target.height / 2) - host.top;
    const batch: Piece[] = Array.from({ length: 14 }, (_, i) => {
      const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 50 + Math.random() * 60;
      return {
        id: ++seq.current,
        x,
        y,
        dx: `${(Math.cos(angle) * dist).toFixed(0)}px`,
        dy: `${(Math.sin(angle) * dist - 20).toFixed(0)}px`,
        rot: `${Math.round(Math.random() * 360)}deg`,
        char: chars[i % chars.length],
      };
    });
    setPieces((p) => [...p, ...batch]);
    window.setTimeout(() => setPieces((p) => p.filter((q) => !batch.includes(q))), 1000);
  }, []);
  const layer = (
    <span
      ref={box}
      aria-hidden
      className="landing-burst pointer-events-none absolute inset-0 z-20 overflow-visible"
    >
      {pieces.map((p, i) => (
        <span
          key={p.id}
          className="landing-burst-piece absolute text-base font-black"
          style={
            {
              left: p.x,
              top: p.y,
              color: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
              "--dx": p.dx,
              "--dy": p.dy,
              "--rot": p.rot,
            } as CSSProperties
          }
        >
          {p.char}
        </span>
      ))}
    </span>
  );
  return [layer, fire];
}

/** « Données d'exemple » readable on a coloured card: the badge on its own light (or dark) pill. */
export function MockChip() {
  return (
    <span className="inline-flex rounded-full bg-white dark:bg-[#1a1030]">
      <MockBadge />
    </span>
  );
}
