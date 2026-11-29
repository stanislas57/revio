import type { ReactNode } from "react";
import { Flame, MessageCircle, Heart, Zap, ArrowRight } from "lucide-react";
import { MockBadge } from "@/components/states/not-implemented";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The blocks of the Social design that have no table or server yet (shared sheets, duel, group, buddy, league). They are
 * shown as in the design with SAMPLE content, each marked « Données d'exemple », and every control is off: nothing here
 * reads or writes anything. Stan wires them to real data (docs/SOCIAL-BACKEND.md); the markup is meant to stay.
 */
function Frame({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={`${label} (exemple, pas encore disponible)`}
      className={cn("flex flex-col gap-3 text-left", className)}
    >
      <div>
        {/* A plain background behind the badge: its colour must read on the tinted cards too. */}
        <span className="inline-block rounded-full bg-background">
          <MockBadge />
        </span>
      </div>
      {children}
    </div>
  );
}

const off = "pointer-events-none";

/** A shared revision sheet: « Réviser la fiche », +40 XP if revised, reactions and comments. */
export function SharedSheetMock() {
  return (
    <Frame
      label="Fiche partagée"
      className="[border-radius:34px_26px_32px_30px/28px_34px_26px_32px] border bg-card p-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] bg-primary text-sm font-bold text-primary-foreground"
        >
          CM
        </span>
        <div className="min-w-0 grow">
          <p className="text-[15px] font-bold">Camille a partagé une fiche</p>
          <p className="text-[13px] text-revio-text-readable">il y a 2 h · Terminale B</p>
        </div>
        <span className="shrink-0 rounded-full bg-revio-lime px-2.5 py-1 text-xs font-bold text-revio-midnight">
          +40 XP si révisée
        </span>
      </div>
      <div className="flex flex-col gap-1.5 [border-radius:28px_20px_26px_22px/22px_28px_20px_26px] bg-brand-soft [background-image:radial-gradient(circle,var(--revio-dots)_1.2px,transparent_1.6px)] [background-size:14px_14px] px-[22px] py-5">
        <strong className="font-heading text-2xl font-bold">Les fonctions dérivées</strong>
        <span className="text-sm text-revio-text-readable">
          Maths · 18 cartes · environ 9 min · révisée par 7 amis
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {[
          { Icon: Flame, label: "Réagir : en feu", grad: true },
          { Icon: Zap, label: "Réagir : éclair" },
          { Icon: Heart, label: "Réagir : cœur" },
          { Icon: MessageCircle, label: "Commenter" },
        ].map(({ Icon, label, grad }) => (
          <Button
            key={label}
            type="button"
            disabled
            aria-label={`${label} (bientôt)`}
            className={cn(
              "size-11 rounded-full p-0",
              off,
              grad ? "bg-[image:var(--revio-cta-gradient)] text-white" : "border bg-card text-foreground",
            )}
            variant={grad ? "default" : "outline"}
          >
            <Icon aria-hidden />
          </Button>
        ))}
        <Button type="button" disabled className={cn("ml-auto min-h-11 px-5", off)}>
          Réviser la fiche
        </Button>
      </div>
    </Frame>
  );
}

/** A friend who beat you at a quick duel. */
export function DuelMock() {
  return (
    <Frame
      label="Duel express"
      className="[border-radius:36px_28px_34px_30px/30px_36px_28px_34px] bg-revio-blush p-5"
    >
      <div>
        <p className="text-[15px] font-bold text-foreground">Duel express · Histoire</p>
        <p className="text-[13px] text-revio-text-readable">Nour t&apos;a battu·e il y a 1 h</p>
      </div>
      <div className="flex items-center justify-center gap-[18px] text-foreground">
        {[
          { i: "NK", s: "5/5" },
          { i: "IN", s: "4/5" },
        ].map((p, k) => (
          <span key={p.i} className="flex items-center gap-[18px]">
            {k === 1 && <span className="text-[13px] text-revio-text-readable">contre</span>}
            <span className="flex flex-col items-center gap-1">
              <span
                aria-hidden
                className={cn(
                  "grid size-12 place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] text-sm font-bold",
                  k ? "bg-revio-lilac" : "bg-background",
                )}
              >
                {p.i}
              </span>
              <strong className="font-heading text-[22px]">{p.s}</strong>
            </span>
          </span>
        ))}
      </div>
      <Button type="button" disabled className={cn("min-h-11 self-start bg-revio-deep px-5 text-white", off)}>
        Prendre ma revanche
      </Button>
    </Frame>
  );
}

const SEGMENTS = [
  { w: 22, c: "bg-primary" },
  { w: 14, c: "bg-[#a77bfa]" },
  { w: 14, c: "bg-[#c9b0f8]" },
  { w: 8, c: "bg-revio-social-text" },
  { w: 42, c: "bg-brand-soft" },
] as const;

/** A study group with a shared weekly goal. */
export function GroupMock() {
  return (
    <Frame
      label="Groupe"
      className="[border-radius:34px_26px_36px_28px/28px_34px_26px_36px] bg-brand-soft p-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-heading text-lg font-bold">Prépa bac SES</h3>
        <span className="text-[13px] text-revio-text-readable tabular-nums">6 h 20 / 10 h</span>
      </div>
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-background/60">
        {SEGMENTS.map((s) => (
          <span key={s.c} className={cn("h-full", s.c)} style={{ width: `${s.w}%` }} />
        ))}
      </div>
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex -space-x-2">
          {["NK", "SA", "LB", "IN"].map((i, k) => (
            <span
              key={i}
              className={cn(
                "grid size-8 place-items-center rounded-full border-2 border-brand-soft text-[10px] font-bold",
                k === 3 ? "bg-primary text-primary-foreground" : "bg-background",
              )}
            >
              {i}
            </span>
          ))}
        </span>
        <span className="text-[13px] text-revio-text-readable">Objectif commun de la semaine</span>
      </div>
    </Frame>
  );
}

/** Your study buddy: a streak for two. */
export function BuddyMock() {
  return (
    <Frame
      label="Binôme"
      className="[border-radius:34px_26px_32px_30px/28px_34px_26px_32px] border bg-card p-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-heading text-lg font-bold">Ton binôme</h3>
        <span className="text-[13px] font-semibold text-revio-social-text">Série à deux · 9 j</span>
      </div>
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] border-[3px] border-primary bg-revio-lilac text-sm font-bold text-foreground"
        >
          IN
        </span>
        <svg aria-hidden viewBox="0 0 120 20" className="h-5 grow">
          <path
            d="M0 10 C 20 0, 30 20, 50 10 S 90 0, 120 10"
            fill="none"
            stroke="var(--revio-social)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center [border-radius:45%_55%_48%_52%/54%_46%_54%_46%] border-[3px] border-revio-social bg-revio-blush text-sm font-bold text-foreground"
        >
          SA
        </span>
      </div>
      <p className="text-[13px] text-revio-text-readable">
        Sarah révise en ce moment. Rendez-vous à 17:30 en Chimie.
      </p>
    </Frame>
  );
}

const LEAGUE = [
  { r: 1, n: "Nour", p: "2 140" },
  { r: 2, n: "Léo", p: "1 980" },
  { r: 3, n: "Toi", p: "1 920", up: 2 },
  { r: 4, n: "Sarah", p: "1 860" },
] as const;

/** The weekly league (Bronze), with the days left and the places gained. */
export function LeagueMock() {
  return (
    <Frame
      label="Ligue"
      className="[border-radius:34px_26px_36px_28px/28px_34px_26px_36px] border bg-card p-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-heading text-lg font-bold">Ligue Bronze</h3>
        <span className="text-[13px] text-revio-text-readable">Fin dans 2 j</span>
      </div>
      <ol className="flex flex-col gap-1.5">
        {LEAGUE.map((l) => (
          <li
            key={l.r}
            className={cn(
              "flex min-h-10 items-center gap-3 [border-radius:16px_14px_18px_14px] px-3.5 text-sm",
              l.n === "Toi" ? "bg-primary font-semibold text-primary-foreground" : "bg-brand-soft",
            )}
          >
            <span className="w-4 text-center font-bold tabular-nums">{l.r}</span>
            <span className="min-w-0 grow truncate">
              {l.n}
              {"up" in l && (
                <span className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-revio-lime px-1.5 py-0.5 text-[11px] font-bold text-revio-midnight">
                  ▲{l.up}
                </span>
              )}
            </span>
            <span className="font-bold tabular-nums">{l.p}</span>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

/** The arrow of a friend in a session (« Rejoindre »), off until sessions can be joined. */
export function JoinButtonMock({ name }: { name: string }) {
  return (
    <Button
      type="button"
      disabled
      aria-label={`Rejoindre ${name} (bientôt)`}
      className={cn("size-11 shrink-0 rounded-full bg-revio-deep p-0 text-white", off)}
    >
      <ArrowRight aria-hidden />
    </Button>
  );
}
