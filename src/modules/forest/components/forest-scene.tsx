"use client";

import {
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Check, Move, RotateCcw, X } from "lucide-react";
import { formatMinutes } from "@/modules/focus/domain/format";
import type { Tree } from "../domain/forest";
import { describeForest } from "../domain/looks";
import { clampSpot, HORIZON, placeTrees, SCENE_WIDTH as W, sceneHeight, seeded } from "../domain/scene";
import { moveTree, resetTree } from "../server/actions";
import { skyPhase, type SkyPhase } from "../domain/sky";
import { dayName } from "./dates";
import { TreeArt, treeLabel } from "./tree-art";
import { TreeShape } from "./tree-shape";

/**
 * The sky follows the time of the device (D-80): dawn, day, dusk or night (`skyPhase`). Until the page knows the time
 * (first render on the server), light mode shows the day and dark mode the night, as before. Each phase only changes
 * colour variables; stars appear at dusk and night, fireflies and the moon at night. The movement is gentle and stops
 * with `prefers-reduced-motion` and with `html[data-motion="reduce"]`. While the owner arranges the forest (D-116), the
 * trees hold still.
 */
const CSS = `
.fs-root{--fs-sky-a:#9fd8ff;--fs-sky-b:#eaf7ff;--fs-ground-a:#a8d977;--fs-ground-b:#5ea450;--fs-hill1:#b9e0a8;--fs-hill2:#93cc84;--fs-sun:#ffd86b;--fs-sun-y:0px;--fs-cloud:.9;--fs-tuft:#4f9446;--fs-stars:0;--fs-fireflies:none}
.fs-root[data-sky="dawn"]{--fs-sky-a:#ffb8a3;--fs-sky-b:#ffeac9;--fs-ground-a:#b3d982;--fs-ground-b:#68a557;--fs-hill1:#d3d6a6;--fs-hill2:#a3c987;--fs-sun:#ffb36b;--fs-sun-y:26px;--fs-cloud:.85}
.fs-root[data-sky="dusk"]{--fs-sky-a:#4e3f94;--fs-sky-b:#f59e8b;--fs-ground-a:#76a866;--fs-ground-b:#3a7049;--fs-hill1:#7a6aa6;--fs-hill2:#4f7d6a;--fs-sun:#ff8a5b;--fs-sun-y:34px;--fs-cloud:.35;--fs-tuft:#457f4e;--fs-stars:.5}
.dark .fs-root:not([data-sky]),.fs-root[data-sky="night"]{--fs-sky-a:#141a45;--fs-sky-b:#3a3d7c;--fs-ground-a:#35684a;--fs-ground-b:#1b3d31;--fs-hill1:#2b4a5c;--fs-hill2:#2c5750;--fs-sun:#f2efd9;--fs-cloud:.12;--fs-tuft:#4d8a63;--fs-stars:.85;--fs-fireflies:inline}
.fs-sky-a{stop-color:var(--fs-sky-a)}.fs-sky-b{stop-color:var(--fs-sky-b)}
.fs-ground-a{stop-color:var(--fs-ground-a)}.fs-ground-b{stop-color:var(--fs-ground-b)}
.fs-hill1{fill:var(--fs-hill1)}.fs-hill2{fill:var(--fs-hill2)}
.fs-sun{fill:var(--fs-sun);transform:translateY(var(--fs-sun-y))}
.fs-cloud{fill:#fff;opacity:var(--fs-cloud)}
.fs-stars{opacity:var(--fs-stars)}.fs-fireflies,.fs-moon-shade{display:var(--fs-fireflies)}.fs-moon-shade{fill:var(--fs-sky-a)}
.fs-tuft{stroke:var(--fs-tuft);opacity:.7}
@keyframes fs-sway{0%,100%{transform:rotate(-1.4deg)}50%{transform:rotate(1.4deg)}}
@keyframes fs-drift{from{transform:translateX(-14px)}to{transform:translateX(14px)}}
@keyframes fs-glow{0%,100%{opacity:.15}50%{opacity:1}}
@keyframes fs-plant{from{transform:scale(0)}70%{transform:scale(1.08)}to{transform:scale(1)}}
.fs-sway{animation:fs-sway 6s ease-in-out infinite}
.fs-drift{animation:fs-drift 14s ease-in-out infinite alternate}
.fs-glow{animation:fs-glow 3.2s ease-in-out infinite}
.fs-plant{animation:fs-plant .7s ease-out both}
@media (prefers-reduced-motion:reduce){.fs-anim{animation:none!important}}
html[data-motion="reduce"] .fs-anim{animation:none!important}
[data-arranging] .fs-sway{animation:none}
`;

/** The phase of the sky from the device clock, checked every minute; null on the server (the time is not known). */
function subscribeMinute(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}
function useSkyPhase(): SkyPhase | null {
  return useSyncExternalStore(
    subscribeMinute,
    () => skyPhase(new Date().getHours()),
    () => null,
  );
}

/** How high the touchable area of a tree goes, a little under the top of its drawing. */
const TAP_HEIGHT: Record<Tree["size"], number> = { sprout: 36, tree: 48, big: 64 };

/** Grass tufts, flowers and stones: fixed places that fill the ground, empty or not. */
function Decor({ height }: { height: number }) {
  const count = Math.round((height - HORIZON) / 7);
  return (
    <g aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const x = 8 + seeded(`d${i}`, 1) * (W - 16);
        const y = HORIZON + 14 + seeded(`d${i}`, 2) * (height - HORIZON - 22);
        const kind = seeded(`d${i}`, 3);
        if (kind < 0.16)
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle r="2.4" fill={kind < 0.08 ? "#fff" : "#ffd1e6"} />
              <circle r="0.9" fill="#f4b400" />
            </g>
          );
        if (kind < 0.2) return <ellipse key={i} cx={x} cy={y} rx="5" ry="3" fill="#b8bfb4" opacity="0.8" />;
        return (
          <path
            key={i}
            className="fs-tuft"
            d={`M${x - 3} ${y}l1-4M${x} ${y}v-6M${x + 3} ${y}l-1-4`}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
    </g>
  );
}

type Place = { x: number; y: number };
type Places = Record<string, Place>;

/** How far (in scene units) the pointer must travel before a press becomes a drag, and an arrow key's step. */
const DRAG_START = 3;
const KEY_STEP = 8;

/**
 * The whole forest in one picture: every tree stands in the same clearing, the oldest at the back. Touching a tree says
 * when it was planted. The picture is a shortcut for the eye and the finger; the list under it holds the same
 * information for the keyboard and screen readers.
 *
 * With `editable` (D-116), « Déplacer mes arbres » lets the owner arrange the forest: drag a tree, or touch a tree then
 * the place where it should go (no dragging needed), or move a focused tree with the arrow keys. Each place is saved
 * at once; « Remettre à sa place » gives a tree its automatic place back.
 */
export function ForestScene({
  trees,
  spots = {},
  editable = false,
}: {
  trees: Tree[];
  spots?: Places;
  editable?: boolean;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [arranging, setArranging] = useState(false);
  const [places, setPlaces] = useState<Places>(spots);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{
    id: string;
    dx: number;
    dy: number;
    from: Place;
    before: Place | undefined;
    moved: boolean;
  } | null>(null);
  const keyTimer = useRef<number | undefined>(undefined);

  const height = sceneHeight(trees.length);
  // `trees` comes newest first: the oldest takes the first spot.
  const placed = placeTrees([...trees].reverse(), places, height);
  const selected = trees.find((t) => t.sessionId === chosen) ?? null;
  const newest = trees[0]?.sessionId;
  const sky = useSkyPhase();
  const spotOf = (id: string) => placed.find((p) => p.tree.sessionId === id)?.spot;
  const nameOf = (id: string) => {
    const t = trees.find((x) => x.sessionId === id);
    return t ? treeLabel(t.size, t.species) : "Arbre";
  };

  /** The pointer, in scene units. */
  const toScene = (clientX: number, clientY: number): Place | null => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const setPlace = (id: string, place: Place | undefined) =>
    setPlaces((prev) => {
      const next = { ...prev };
      if (place) next[id] = place;
      else delete next[id];
      return next;
    });

  const save = (id: string, place: Place, before: Place | undefined) => {
    setMessage("Enregistrement…");
    startTransition(async () => {
      const r = await moveTree({ sessionId: id, ...place });
      if (r.ok) setMessage(`${nameOf(id)} déplacé. C'est enregistré.`);
      else {
        setPlace(id, before);
        setMessage(r.error.message);
      }
    });
  };

  const moveTo = (id: string, target: Place) => {
    const before = places[id];
    const place = clampSpot(target.x, target.y, height);
    setPlace(id, place);
    save(id, place, before);
  };

  const onTreeDown = (e: PointerEvent<SVGGElement>, id: string) => {
    if (!arranging) return;
    const p = toScene(e.clientX, e.clientY);
    const spot = spotOf(id);
    if (!p || !spot) return;
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    drag.current = { id, dx: p.x - spot.x, dy: p.y - spot.y, from: p, before: places[id], moved: false };
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = toScene(e.clientX, e.clientY);
    if (!p) return;
    if (!d.moved && Math.hypot(p.x - d.from.x, p.y - d.from.y) < DRAG_START) return;
    d.moved = true;
    setPlace(d.id, clampSpot(p.x - d.dx, p.y - d.dy, height));
  };

  const onUp = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (svgRef.current?.hasPointerCapture(e.pointerId)) svgRef.current.releasePointerCapture(e.pointerId);
    if (d.moved) {
      const p = toScene(e.clientX, e.clientY);
      const place = p ? clampSpot(p.x - d.dx, p.y - d.dy, height) : places[d.id];
      if (place) {
        setPlace(d.id, place);
        save(d.id, place, d.before);
      }
      setPicked(null);
    } else {
      // A press without moving picks the tree; touching the meadow next puts it there.
      setPicked((cur) => (cur === d.id ? null : d.id));
      setMessage(picked === d.id ? null : `${nameOf(d.id)} choisi : touche l'endroit où le planter.`);
    }
  };

  const onMeadow = (e: PointerEvent<SVGRectElement>) => {
    if (!arranging || !picked) return;
    const p = toScene(e.clientX, e.clientY);
    if (!p) return;
    moveTo(picked, p);
    setPicked(null);
  };

  const onTreeKey = (e: KeyboardEvent<SVGGElement>, id: string) => {
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    const delta = step[e.key];
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setPicked((cur) => (cur === id ? null : id));
      return;
    }
    if (!delta) return;
    e.preventDefault();
    const spot = spotOf(id);
    if (!spot) return;
    const before = places[id];
    const place = clampSpot(spot.x + delta[0], spot.y + delta[1], height);
    setPlace(id, place);
    // One save when the keys stop, not one per press.
    window.clearTimeout(keyTimer.current);
    keyTimer.current = window.setTimeout(() => save(id, place, before), 450);
  };

  const putBack = (id: string) => {
    const before = places[id];
    setPlace(id, undefined);
    setPicked(null);
    setMessage("Enregistrement…");
    startTransition(async () => {
      const r = await resetTree(id);
      if (r.ok) setMessage(`${nameOf(id)} est revenu à sa place.`);
      else {
        setPlace(id, before);
        setMessage(r.error.message);
      }
    });
  };

  const toggleArranging = () => {
    setArranging((a) => !a);
    setChosen(null);
    setPicked(null);
    setMessage(null);
  };

  return (
    <div className="fs-root relative space-y-3" data-sky={sky ?? undefined}>
      <style>{CSS}</style>
      {editable && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-revio-text-readable">
            {arranging
              ? "Glisse un arbre, ou touche-le puis touche sa nouvelle place. Au clavier : flèches."
              : "Ta forêt, rangée comme tu veux."}
          </p>
          <div className="flex flex-wrap gap-2">
            {arranging && picked && places[picked] && (
              <button
                type="button"
                onClick={() => putBack(picked)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-revio-lilac-line px-4 font-heading text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
                <RotateCcw className="size-4" aria-hidden /> Remettre à sa place
              </button>
            )}
            <button
              type="button"
              onClick={toggleArranging}
              aria-pressed={arranging}
              className={
                arranging
                  ? "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-revio-lime px-4 font-heading text-sm font-bold text-revio-midnight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
                  : "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-revio-primary px-4 font-heading text-sm font-bold text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
              }
            >
              {arranging ? (
                <>
                  <Check className="size-4" aria-hidden /> Terminé
                </>
              ) : (
                <>
                  <Move className="size-4" aria-hidden /> Déplacer mes arbres
                </>
              )}
            </button>
          </div>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${height}`}
        className={`mx-auto block w-full max-w-2xl [border-radius:30px_26px_32px_28px/26px_32px_28px_30px] ${arranging ? "ring-4 ring-revio-lime/70" : ""}`}
        role={arranging ? "group" : "img"}
        aria-label={arranging ? "Ma forêt, en mode déplacement" : describeForest(trees)}
        data-testid="forest-scene"
        data-arranging={arranging || undefined}
        onPointerMove={arranging ? onMove : undefined}
        onPointerUp={arranging ? onUp : undefined}
        onPointerCancel={arranging ? onUp : undefined}
      >
        <defs>
          <linearGradient id="fs-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="fs-sky-a" />
            <stop offset="1" className="fs-sky-b" />
          </linearGradient>
          <linearGradient id="fs-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="fs-ground-a" />
            <stop offset="1" className="fs-ground-b" />
          </linearGradient>
        </defs>
        <rect width={W} height={height} fill="url(#fs-sky)" />
        <g className="fs-stars" fill="#fff" aria-hidden>
          {Array.from({ length: 22 }, (_, i) => (
            <circle key={i} cx={seeded(`s${i}`, 1) * W} cy={seeded(`s${i}`, 2) * 80} r="0.9" opacity="0.8" />
          ))}
        </g>
        <circle cx="304" cy="40" r="20" className="fs-sun" />
        {/* At night the second disc, in the colour of the sky, turns the pale sun into a crescent moon. */}
        <circle cx="313" cy="33" r="17" className="fs-moon-shade" />
        <g className="fs-anim fs-drift fs-cloud">
          <path d="M42 46a12 12 0 0 1 22-6 10 10 0 0 1 17 6 9 9 0 0 1 1 17H46a9 9 0 0 1-4-17Z" />
          <path d="M190 30a9 9 0 0 1 17-4 8 8 0 0 1 13 5 7 7 0 0 1 0 13h-27a7 7 0 0 1-3-14Z" />
        </g>
        <path d={`M0 112Q70 66 150 104T360 88V${height}H0Z`} className="fs-hill1" />
        <path d={`M0 126Q110 92 210 122T360 112V${height}H0Z`} className="fs-hill2" />
        <path
          d={`M0 ${HORIZON + 14}Q90 ${HORIZON} 190 ${HORIZON + 12}T360 ${HORIZON + 4}V${height}H0Z`}
          fill="url(#fs-ground)"
        />
        <Decor height={height} />
        {arranging && (
          // The meadow answers the finger once a tree is picked: the tree goes where it is touched.
          <rect
            x="0"
            y={HORIZON}
            width={W}
            height={height - HORIZON}
            fill="transparent"
            data-testid="forest-meadow"
            className={picked ? "cursor-crosshair" : undefined}
            onPointerUp={onMeadow}
          />
        )}
        {placed.map(({ tree, spot }) => {
          const isPicked = arranging && tree.sessionId === picked;
          return (
            <g
              key={tree.sessionId}
              transform={`translate(${spot.x} ${spot.y}) scale(${spot.scale})`}
              className={
                arranging ? "cursor-grab touch-none outline-none active:cursor-grabbing" : "cursor-pointer"
              }
              data-tree={tree.size}
              data-species={tree.species}
              data-session={tree.sessionId}
              data-moved={places[tree.sessionId] ? "" : undefined}
              role={arranging ? "button" : undefined}
              tabIndex={arranging ? 0 : undefined}
              aria-pressed={arranging ? isPicked : undefined}
              aria-label={
                arranging
                  ? `Déplacer : ${treeLabel(tree.size, tree.species)}, ${dayName(tree.day)}`
                  : undefined
              }
              onPointerDown={arranging ? (e) => onTreeDown(e, tree.sessionId) : undefined}
              onKeyDown={arranging ? (e) => onTreeKey(e, tree.sessionId) : undefined}
              onClick={
                arranging ? undefined : () => setChosen(tree.sessionId === chosen ? null : tree.sessionId)
              }
            >
              {(tree.sessionId === chosen || isPicked) && (
                <ellipse cy="1" rx="26" ry="8" fill={isPicked ? "#c6f432" : "#fff"} opacity="0.85" />
              )}
              {/* The whole tree answers the finger: some drawings are empty in their middle. */}
              <rect
                x="-14"
                y={-TAP_HEIGHT[tree.size]}
                width="28"
                height={TAP_HEIGHT[tree.size]}
                fill="transparent"
              />
              <g className={tree.sessionId === newest ? "fs-anim fs-plant" : undefined}>
                <g
                  className="fs-anim fs-sway"
                  style={{ animationDelay: `-${(seeded(tree.sessionId, 6) * 6).toFixed(2)}s` }}
                >
                  <TreeShape size={tree.size} species={tree.species} seed={tree.sessionId} />
                </g>
              </g>
              {tree.species !== "oak" && (
                <path d="M17-66l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffe27a" className="fs-anim fs-glow" />
              )}
            </g>
          );
        })}
        <g className="fs-fireflies pointer-events-none" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <circle
              key={i}
              cx={seeded(`f${i}`, 1) * W}
              cy={HORIZON + seeded(`f${i}`, 2) * (height - HORIZON - 10)}
              r="1.8"
              fill="#f6ff8f"
              className="fs-anim fs-glow"
              style={{ animationDelay: `-${(i * 0.37).toFixed(2)}s` }}
            />
          ))}
        </g>
      </svg>
      {editable && (
        <p role="status" className="min-h-5 text-center text-sm font-semibold text-revio-text-readable">
          {message}
        </p>
      )}
      {selected && !arranging && (
        <div
          role="status"
          className="sticky bottom-24 z-10 mx-auto mt-3 flex max-w-sm items-center gap-3 rounded-3xl border bg-card p-3 shadow-lg md:bottom-4"
        >
          <TreeArt
            size={selected.size}
            species={selected.species}
            seed={selected.sessionId}
            className="h-16 w-auto"
          />
          <p className="min-w-0 flex-1 text-sm text-revio-text-readable">
            <span className="block font-heading text-base font-bold text-foreground">
              {treeLabel(selected.size, selected.species)}
            </span>
            {dayName(selected.day)} · {formatMinutes(selected.minutes)}
            <span className="block truncate">{selected.subjectName ?? "Révision"}</span>
          </p>
          <button
            type="button"
            onClick={() => setChosen(null)}
            aria-label="Fermer"
            className="grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
