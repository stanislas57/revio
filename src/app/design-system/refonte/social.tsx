"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarClock, Flame, Play, Send, Trophy, UserPlus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEMO_BUDDY, DEMO_FRIENDS, DEMO_GROUP } from "./data";
import { Avatar, GhostButton, Panel, PrimaryButton } from "./kit";
import type { Variant } from "./variants";

const CHEERS = ["💪", "🔥", "👏", "🌱"] as const;
const DAYS = ["L", "M", "M", "J", "V", "S", "D"];
const PRIVACY = "Ton binôme voit que tu révises et ta série à deux. Jamais tes notes ni tes matières.";

export function SocialDemo({ variant }: { variant: Variant }) {
  const [empty, setEmpty] = useState(false);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="État du compte">
        <GhostButton pressed={!empty} onClick={() => setEmpty(false)}>
          Avec un binôme et des amis
        </GhostButton>
        <GhostButton pressed={empty} onClick={() => setEmpty(true)}>
          Compte neuf (états vides)
        </GhostButton>
      </div>
      {variant === "A" && <SocialCompass empty={empty} />}
      {variant === "B" && <SocialPlayground empty={empty} />}
      {variant === "C" && <SocialThread empty={empty} />}
    </div>
  );
}

/* ---------- Shared pieces ---------- */

function Cheer({ dark = false }: { dark?: boolean }) {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label={`Encourager ${DEMO_BUDDY.name}`}
      >
        {CHEERS.map((c) => (
          <motion.button
            key={c}
            type="button"
            whileTap={{ scale: 1.35, rotate: -10 }}
            onClick={() => setSent(c)}
            aria-label={`Envoyer ${c} à ${DEMO_BUDDY.name}`}
            className={cn(
              "flex size-12 items-center justify-center rounded-full text-2xl outline-none focus-visible:ring-4",
              dark
                ? "bg-white/15 focus-visible:ring-white/60"
                : "bg-[var(--rf-surface-tint)] focus-visible:ring-[#7b2ff7]/40",
            )}
          >
            {c}
          </motion.button>
        ))}
      </div>
      <p
        aria-live="polite"
        className={cn("min-h-5 text-sm", dark ? "text-[#e6e0ff]" : "text-[var(--rf-muted)]")}
      >
        {sent
          ? `Envoyé ! ${DEMO_BUDDY.name} verra ton ${sent}. Rien n'est public, aucun compteur.`
          : "Un geste pour l'encourager."}
      </p>
    </div>
  );
}

function WeekDots({ dark = false }: { dark?: boolean }) {
  return (
    <ol className="flex gap-1.5" aria-label="Jours révisés à deux cette semaine">
      {DEMO_BUDDY.week.map((on, i) => (
        <li key={i} className="flex flex-col items-center gap-1">
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: i * 0.06, type: "spring" }}
            className={cn(
              "flex size-7 items-center justify-center rounded-full text-xs",
              on ? "bg-[#f59e0b] text-[#1a1030]" : dark ? "bg-white/15" : "bg-[var(--rf-line)]",
            )}
          >
            {on ? "🔥" : ""}
          </motion.span>
          <span className={cn("text-[11px]", dark ? "text-[#e6e0ff]" : "text-[var(--rf-muted)]")}>
            {DAYS[i]}
          </span>
          <span className="sr-only">{on ? "révisé" : "pas révisé"}</span>
        </li>
      ))}
    </ol>
  );
}

function FlameCount({ days, size = "lg" }: { days: number; size?: "lg" | "xl" }) {
  return (
    <div className="flex items-center gap-2">
      <motion.span
        aria-hidden
        animate={{ scale: [1, 1.15, 1], rotate: [0, -4, 4, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        className={size === "xl" ? "text-6xl" : "text-4xl"}
      >
        🔥
      </motion.span>
      <span>
        <span
          className={cn(
            "block font-heading font-black tabular-nums",
            size === "xl" ? "text-5xl" : "text-3xl",
          )}
        >
          {days} jours
        </span>
        <span className="block text-sm">de série à deux</span>
      </span>
    </div>
  );
}

function BuddyInvite() {
  return (
    <Panel className="flex flex-col items-center gap-4 text-center">
      <div className="relative flex items-center" aria-hidden>
        <Avatar initials="TOI" tone={0} size={64} />
        <motion.span
          className="mx-2 h-1 w-14 rounded-full bg-[linear-gradient(90deg,#7b2ff7,#c0157a)]"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        />
        <span className="flex size-16 items-center justify-center rounded-full border-2 border-dashed border-[#7b2ff7] text-2xl">
          ?
        </span>
      </div>
      <div className="space-y-1">
        <p className="font-heading text-xl font-bold text-[var(--rf-text)]">Choisis un binôme</p>
        <p className="max-w-sm text-sm text-[var(--rf-muted)]">
          Un ami avec qui réviser : vous voyez quand l&apos;autre révise, vous gardez une série à deux et vous
          vous encouragez. Jamais de notes partagées.
        </p>
      </div>
      <PrimaryButton>
        <UserPlus className="size-4" aria-hidden /> Inviter un ami comme binôme
      </PrimaryButton>
    </Panel>
  );
}

function FriendsEmpty() {
  return (
    <Panel tint className="flex flex-col items-center gap-3 text-center">
      <div className="flex -space-x-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            animate={{ y: [0, -6, 0] }}
            transition={{ delay: i * 0.2, duration: 1.8, repeat: Infinity }}
          >
            <span className="flex size-12 items-center justify-center rounded-full border-2 border-dashed border-[var(--rf-line)] bg-[var(--rf-surface)] text-xl">
              {["🙂", "😎", "🤓"][i]}
            </span>
          </motion.span>
        ))}
      </div>
      <p className="font-semibold text-[var(--rf-text)]">Tes amis apparaîtront ici</p>
      <p className="text-sm text-[var(--rf-muted)]">Envoie ton lien : ils te rejoignent en un clic.</p>
      <GhostButton>
        <Send className="size-4" aria-hidden /> Partager mon lien
      </GhostButton>
    </Panel>
  );
}

function FriendsLive() {
  return (
    <Panel className="space-y-3">
      <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">Mes amis</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DEMO_FRIENDS.map((f, i) => (
          <motion.li
            key={f.id}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: i * 0.07 }}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-[var(--rf-surface-tint)] p-3 text-center"
          >
            <Avatar initials={f.initials} tone={f.tone} live={Boolean(f.live)} size={52} />
            <span className="font-semibold text-[var(--rf-text)]">{f.name}</span>
            <span className="text-xs text-[var(--rf-muted)]">
              {f.live ? `révise · ${f.live} min` : `niveau ${f.level}`}
            </span>
          </motion.li>
        ))}
      </ul>
    </Panel>
  );
}

function GroupMini() {
  const pct = (DEMO_GROUP.progress / DEMO_GROUP.goal) * 100;
  return (
    <Panel className="flex items-center gap-4">
      <span
        className="flex size-12 items-center justify-center rounded-2xl bg-[#ede4ff] text-2xl"
        aria-hidden
      >
        {DEMO_GROUP.emoji}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="font-semibold text-[var(--rf-text)]">
          {DEMO_GROUP.name} · {DEMO_GROUP.members} membres
        </p>
        <div className="h-2.5 overflow-hidden rounded-full bg-[var(--rf-line)]">
          <motion.div
            className="h-full rounded-full bg-[#7b2ff7]"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-[var(--rf-muted)]">
          {DEMO_GROUP.progress} h sur {DEMO_GROUP.goal} h cette semaine, ensemble
        </p>
      </div>
    </Panel>
  );
}

function MoreLinks() {
  return (
    <details className="rounded-[24px] border border-dashed border-[var(--rf-line)] p-4">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-[var(--rf-violet-text)]">
        Plus : classement, duels, fiches
      </summary>
      <ul className="mt-2 grid gap-2 text-sm text-[var(--rf-muted)] sm:grid-cols-3">
        <li className="flex items-center gap-2">
          <Trophy className="size-4" aria-hidden /> Classement entre amis
        </li>
        <li className="flex items-center gap-2">
          <Users className="size-4" aria-hidden /> Duels sur une fiche
        </li>
        <li className="flex items-center gap-2">
          <Send className="size-4" aria-hidden /> Fiches partagées
        </li>
      </ul>
    </details>
  );
}

/* ---------- A. Boussole: a big buddy card at the top ---------- */

function SocialCompass({ empty }: { empty: boolean }) {
  if (empty)
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <BuddyInvite />
        <FriendsEmpty />
      </div>
    );
  return (
    <div className="space-y-5">
      <section
        aria-label={`Mon binôme : ${DEMO_BUDDY.name}`}
        className="grid gap-5 rounded-[32px] bg-[#332a8f] p-6 text-white shadow-[0_20px_40px_-20px_rgba(51,42,143,0.8)] lg:grid-cols-3"
      >
        <div className="space-y-4">
          <p className="text-sm font-semibold text-[#e6e0ff]">Mon binôme</p>
          <div className="flex items-center gap-3">
            <Avatar initials="TOI" tone={0} size={56} />
            <motion.span
              aria-hidden
              className="h-1 w-10 rounded-full bg-[#c6f432]"
              animate={{ scaleX: [0.6, 1, 0.6] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            />
            <Avatar initials={DEMO_BUDDY.initials} tone={1} size={56} live />
          </div>
          <FlameCount days={DEMO_BUDDY.streak} />
          <WeekDots dark />
        </div>
        <div className="space-y-3 rounded-3xl bg-white/10 p-4">
          <p className="flex items-center gap-2 font-semibold">
            <span className="size-2.5 rounded-full bg-[#22c55e]" aria-hidden /> {DEMO_BUDDY.name} révise en ce
            moment
          </p>
          <p className="text-sm text-[#e6e0ff]">
            Depuis {DEMO_BUDDY.liveMinutes} min. Rejoins-la : vous gagnez chacun un arbre.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            animate={{ boxShadow: ["0 0 0 0 rgba(198,244,50,0.6)", "0 0 0 12px rgba(198,244,50,0)"] }}
            transition={{ duration: 1.8, repeat: Infinity }}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#c6f432] px-5 font-bold text-[#1a1030] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
          >
            <Play className="size-4" aria-hidden /> Rejoindre sa séance
          </motion.button>
          <p className="flex items-center gap-2 pt-2 text-sm">
            <CalendarClock className="size-4" aria-hidden /> Prochain rendez-vous :{" "}
            <strong>{DEMO_BUDDY.nextMeeting}</strong>
          </p>
        </div>
        <div className="space-y-3">
          <p className="font-semibold">Encourager {DEMO_BUDDY.name}</p>
          <Cheer dark />
          <p className="text-xs text-[#e6e0ff]">{PRIVACY}</p>
        </div>
      </section>
      <FriendsLive />
      <GroupMini />
      <MoreLinks />
    </div>
  );
}

/* ---------- B. Terrain de jeu: the duo, a daily duo challenge, colourful bubbles ---------- */

export function SocialPlayground({ empty }: { empty: boolean }) {
  const [mine, setMine] = useState(15);
  if (empty)
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <BuddyInvite />
        <FriendsEmpty />
      </div>
    );
  return (
    <div className="space-y-5">
      <section
        aria-label={`Duo avec ${DEMO_BUDDY.name}`}
        className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#7b2ff7_0%,#a322d0_55%,#c0157a_100%)] p-6 text-white"
      >
        <motion.span
          aria-hidden
          className="absolute -bottom-16 -left-10 size-48 rounded-full bg-white/10"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 6, repeat: Infinity }}
        />
        <div className="relative grid gap-6 lg:grid-cols-[auto_1fr_auto] lg:items-center">
          <div className="flex items-center justify-center gap-2">
            <motion.span animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity }}>
              <Avatar initials="TOI" tone={0} size={72} />
            </motion.span>
            <span className="text-3xl" aria-hidden>
              🤝
            </span>
            <motion.span
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
            >
              <Avatar initials={DEMO_BUDDY.initials} tone={1} size={72} live />
            </motion.span>
          </div>
          <div className="space-y-3">
            <FlameCount days={DEMO_BUDDY.streak} size="xl" />
            <div className="space-y-1.5">
              <p className="text-sm font-semibold">Défi du jour à deux : 25 min chacun</p>
              <DuoBar label="Toi" value={mine} />
              <DuoBar label={DEMO_BUDDY.name} value={DEMO_BUDDY.liveMinutes} />
              <button
                type="button"
                onClick={() => setMine((m) => Math.min(25, m + 5))}
                className="text-xs underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                (aperçu : simuler +5 min pour toi)
              </button>
            </div>
          </div>
          <div className="space-y-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 1.6, repeat: Infinity }}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#c6f432] px-5 font-bold text-[#1a1030] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
            >
              <Play className="size-4" aria-hidden /> {DEMO_BUDDY.name} révise : la rejoindre
            </motion.button>
            <p className="text-center text-sm">📅 {DEMO_BUDDY.nextMeeting}</p>
            <Cheer dark />
          </div>
        </div>
        <p className="relative mt-4 text-xs">{PRIVACY}</p>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <FriendsLive />
        <div className="space-y-5">
          <GroupMini />
          <MoreLinks />
        </div>
      </div>
    </div>
  );
}

function DuoBar({ label, value }: { label: string; value: number }) {
  const done = value >= 25;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-12 shrink-0">{label}</span>
      <span className="h-3 flex-1 overflow-hidden rounded-full bg-white/20">
        <motion.span
          className={cn("block h-full rounded-full", done ? "bg-[#c6f432]" : "bg-white")}
          animate={{ width: `${Math.min(100, (value / 25) * 100)}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 18 }}
        />
      </span>
      <span className="w-16 shrink-0 text-right tabular-nums">{done ? "✓ fait" : `${value}/25`}</span>
    </div>
  );
}

/* ---------- C. Fil: a pinned buddy strip, then the friends' feed ---------- */

function SocialThread({ empty }: { empty: boolean }) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {empty ? (
        <BuddyInvite />
      ) : (
        <section
          aria-label={`Mon binôme : ${DEMO_BUDDY.name}`}
          className="sticky top-2 z-10 flex flex-wrap items-center gap-4 rounded-full border-2 border-[#7b2ff7] bg-[var(--rf-surface)] py-2 pr-2 pl-3 shadow-lg"
        >
          <Avatar initials={DEMO_BUDDY.initials} tone={1} live size={44} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-[var(--rf-text)]">
              {DEMO_BUDDY.name} révise · {DEMO_BUDDY.liveMinutes} min
            </p>
            <p className="flex items-center gap-1 text-xs text-[var(--rf-muted)]">
              <Flame className="size-3.5 text-[#b45309]" aria-hidden /> {DEMO_BUDDY.streak} jours à deux ·{" "}
              {DEMO_BUDDY.nextMeeting}
            </p>
          </div>
          <PrimaryButton className="min-h-11 px-4 text-sm">
            <Play className="size-4" aria-hidden /> Rejoindre
          </PrimaryButton>
        </section>
      )}
      {!empty && (
        <Panel className="space-y-2">
          <p className="font-semibold text-[var(--rf-text)]">Encourager {DEMO_BUDDY.name}</p>
          <Cheer />
        </Panel>
      )}
      {empty ? (
        <FriendsEmpty />
      ) : (
        <Panel className="space-y-3">
          <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">Ce que font tes amis</h3>
          <ul className="space-y-3">
            <AnimatePresence>
              {DEMO_FRIENDS.map((f, i) => (
                <motion.li
                  key={f.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="flex items-center gap-3"
                >
                  <Avatar initials={f.initials} tone={f.tone} live={Boolean(f.live)} />
                  <p className="flex-1 text-sm text-[var(--rf-text)]">
                    <strong>{f.name}</strong>{" "}
                    {f.live
                      ? `révise depuis ${f.live} min`
                      : i % 2
                        ? "a planté un arbuste 🌿"
                        : "a gardé sa série 5 jours 🔥"}
                  </p>
                  <span className="text-xl" aria-hidden>
                    {f.live ? "⏱️" : "✨"}
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <p className="text-xs text-[var(--rf-muted)]">
            Seules les séances que tes amis choisissent de partager. Jamais leurs notes.
          </p>
        </Panel>
      )}
      {!empty && <GroupMini />}
      <MoreLinks />
    </div>
  );
}
