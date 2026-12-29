"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Prototype only: small shared pieces of /design-system/refonte (colours come from the --rf-* variables). */

export const TONES = [
  { bg: "#ede4ff", fg: "#4a17a8", ring: "#7b2ff7" },
  { bg: "#ffe3f2", fg: "#9c0f62", ring: "#e11d8f" },
  { bg: "#e3eeff", fg: "#1d4ed8", ring: "#2563eb" },
  { bg: "#efffc4", fg: "#3f5a00", ring: "#86b300" },
] as const;

export const HUES = {
  violet: { fill: "#7b2ff7", soft: "#ede4ff", text: "#4a17a8" },
  magenta: { fill: "#c0157a", soft: "#ffe3f2", text: "#9c0f62" },
  blue: { fill: "#2563eb", soft: "#e3eeff", text: "#1d4ed8" },
  lime: { fill: "#86b300", soft: "#efffc4", text: "#3f5a00" },
  deep: { fill: "#332a8f", soft: "#e6e3ff", text: "#332a8f" },
} as const;

export function Panel({
  children,
  className,
  tint = false,
  as: Tag = "div",
  label,
}: {
  children: ReactNode;
  className?: string;
  tint?: boolean;
  as?: "div" | "section" | "article";
  label?: string;
}) {
  return (
    <Tag
      aria-label={label}
      className={cn(
        "rounded-[28px] border border-[var(--rf-line)] p-5 shadow-[0_10px_30px_-18px_rgba(51,42,143,0.35)]",
        tint ? "bg-[var(--rf-surface-tint)]" : "bg-[var(--rf-surface)]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function Avatar({
  initials,
  tone,
  size = 44,
  live = false,
}: {
  initials: string;
  tone: number;
  size?: number;
  live?: boolean;
}) {
  const t = TONES[tone % TONES.length];
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }} aria-hidden>
      {live && (
        <motion.span
          className="absolute -inset-1 rounded-full border-2"
          style={{ borderColor: t.ring }}
          animate={{ scale: [1, 1.12, 1], opacity: [0.9, 0.4, 0.9] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <span
        className="flex size-full items-center justify-center rounded-full text-sm font-bold"
        style={{ background: t.bg, color: t.fg }}
      >
        {initials}
      </span>
      {live && (
        <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-[var(--rf-surface)] bg-[#22c55e]" />
      )}
    </span>
  );
}

/** A progress ring that fills on mount. `marker` draws the goal on the ring. */
export function Ring({
  value,
  max = 20,
  marker,
  size = 168,
  stroke = 14,
  children,
  label,
}: {
  value: number;
  max?: number;
  marker?: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  label: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / max));
  const angle = marker !== undefined ? (marker / max) * 2 * Math.PI - Math.PI / 2 : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id="rf-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7b2ff7" />
            <stop offset="60%" stopColor="#a322d0" />
            <stop offset="100%" stopColor="#c0157a" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--rf-line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#rf-ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 1.1, ease: "easeOut" }}
        />
      </svg>
      {marker !== undefined && (
        <span
          aria-hidden
          className="absolute size-4 rounded-full border-[3px] border-[var(--rf-surface)] bg-[#c6f432] shadow"
          style={{
            left: size / 2 + r * Math.cos(angle) - 8,
            top: size / 2 + r * Math.sin(angle) - 8,
          }}
        />
      )}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** A small line chart that draws itself (decorative unless a label is given). */
export function Spark({
  values,
  width = 120,
  height = 40,
  color = "#7b2ff7",
  label,
  min = 0,
  max = 20,
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  label?: string;
  min?: number;
  max?: number;
}) {
  if (values.length < 2) return null;
  const pts = values.map((v, i) => {
    const x = 4 + (i / (values.length - 1)) * (width - 8);
    const y = height - 4 - ((v - min) / (max - min)) * (height - 8);
    return [x, y] as const;
  });
  const d = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="max-w-full overflow-visible"
    >
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
      />
      <circle cx={last[0]} cy={last[1]} r={4.5} fill={color} />
    </svg>
  );
}

export function SectionTitle({ kicker, title, hint }: { kicker: string; title: string; hint?: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-bold tracking-[0.14em] text-[var(--rf-violet-text)] uppercase">{kicker}</p>
      <h2 className="font-heading text-2xl font-black tracking-[-0.03em] text-[var(--rf-text)] sm:text-3xl">
        {title}
      </h2>
      {hint && <p className="max-w-2xl text-sm text-[var(--rf-muted)]">{hint}</p>}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  className,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
}) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.96 }}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#7b2ff7_0%,#a322d0_55%,#c0157a_100%)] px-6 text-base font-bold text-white shadow-[0_10px_24px_-10px_rgba(123,47,247,0.7)] outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40",
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

export function GhostButton({
  children,
  onClick,
  className,
  pressed,
  label,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  pressed?: boolean;
  label?: string;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.95 }}
      aria-pressed={pressed}
      aria-label={label}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-[var(--rf-line)] bg-[var(--rf-surface)] px-4 text-sm font-semibold text-[var(--rf-text)] outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40",
        pressed && "border-[#7b2ff7] bg-[var(--rf-surface-tint)] text-[var(--rf-violet-text)]",
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

/* ---------- Deletion: a clear confirmation, then a few seconds to undo ---------- */

export type PendingDeletion = {
  title: string;
  /** Exactly what is erased, line by line. */
  erased: string[];
  /** What stays, so nobody fears losing more than that. */
  kept: string[];
  confirmLabel: string;
  done: string;
  run: () => void;
  undo: () => void;
};

const UNDO_SECONDS = 6;

export function useDeletion() {
  const [pending, setPending] = useState<PendingDeletion | null>(null);
  const [undoable, setUndoable] = useState<{ text: string; undo: () => void; id: number } | null>(null);
  const confirm = () => {
    if (!pending) return;
    pending.run();
    setUndoable({ text: pending.done, undo: pending.undo, id: Date.now() });
    setPending(null);
  };
  return { pending, ask: setPending, cancel: () => setPending(null), confirm, undoable, setUndoable };
}

export function DeletionLayer({ deletion }: { deletion: ReturnType<typeof useDeletion> }) {
  const { pending, cancel, confirm, undoable, setUndoable } = deletion;
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (pending) confirmRef.current?.focus();
  }, [pending]);

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, cancel]);

  useEffect(() => {
    if (!undoable) return;
    const end = window.setTimeout(() => setUndoable(null), UNDO_SECONDS * 1000);
    return () => window.clearTimeout(end);
  }, [undoable, setUndoable]);

  return (
    <>
      <AnimatePresence>
        {pending && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#1a1030]/45 p-3 sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={cancel}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="rf-del-title"
              className="w-full max-w-md space-y-4 rounded-[30px] border border-[var(--rf-line)] bg-[var(--rf-surface)] p-6 text-[var(--rf-text)] shadow-2xl"
              initial={{ y: 40, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 id="rf-del-title" className="font-heading text-xl font-bold">
                {pending.title}
              </h3>
              <div className="space-y-1">
                <p className="text-sm font-semibold">Ce qui sera effacé</p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--rf-muted)]">
                  {pending.erased.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
              {pending.kept.length > 0 && (
                <div className="space-y-1">
                  <p className="text-sm font-semibold">Ce qui reste</p>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--rf-muted)]">
                    {pending.kept.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-xs text-[var(--rf-muted)]">Tu auras {UNDO_SECONDS} secondes pour annuler.</p>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <GhostButton onClick={cancel}>Garder</GhostButton>
                <button
                  ref={confirmRef}
                  type="button"
                  onClick={confirm}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#b91c1c] px-5 text-sm font-bold text-white outline-none focus-visible:ring-4 focus-visible:ring-[#b91c1c]/40"
                >
                  {pending.confirmLabel}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-3"
      >
        <AnimatePresence>
          {undoable && (
            <motion.div
              key={undoable.id}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              className="pointer-events-auto relative flex w-full max-w-md items-center gap-3 overflow-hidden rounded-full bg-[#1a1030] py-2 pr-2 pl-5 text-sm text-white shadow-xl"
            >
              <span className="flex-1">{undoable.text}</span>
              <Countdown />
              <button
                type="button"
                onClick={() => {
                  undoable.undo();
                  setUndoable(null);
                }}
                className="min-h-10 rounded-full bg-[#c6f432] px-4 font-bold text-[#1a1030] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                Annuler
              </button>
              <motion.span
                aria-hidden
                className="absolute bottom-0 left-0 h-1 bg-[#c6f432]"
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: UNDO_SECONDS, ease: "linear" }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

/** Seconds left to undo; remounted (key) for each deletion, so it starts again from the top. */
function Countdown() {
  const [left, setLeft] = useState(UNDO_SECONDS);
  useEffect(() => {
    const tick = window.setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => window.clearInterval(tick);
  }, []);
  return <span className="text-xs text-[#cfc6e6] tabular-nums">{left} s</span>;
}
