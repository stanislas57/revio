import Link from "next/link";
import { EyeOff, Flame, Lock, Sparkles, Timer, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMinutes } from "@/modules/focus/domain/format";
import { levelProgress } from "@/modules/gamification/domain/levels";
import type { SocialProfile } from "../../contracts";
import { userLabel } from "../../domain/names";
import { profileVisibility, relationLabel, type SharedSession } from "../../domain/profile-view";
import { UserAvatar } from "../user-avatar";
import { SharedSessions } from "./shared-sessions";

const nf = new Intl.NumberFormat("fr-FR");

const TONES = {
  lilac: "bg-revio-lilac text-foreground",
  lime: "bg-revio-lime text-revio-midnight",
  blush: "bg-revio-blush text-foreground",
  deep: "bg-revio-deep text-white",
  outline: "border-[1.5px] border-revio-lilac-line bg-card text-foreground",
} as const;

const TILE_RADII = [
  "26px 34px 28px 32px / 32px 26px 34px 28px",
  "34px 26px 32px 28px / 28px 34px 26px 32px",
  "30px 30px 36px 24px / 26px 32px 30px 34px",
  "28px 34px 26px 32px / 34px 28px 32px 26px",
  "32px 28px 30px 34px / 28px 32px 34px 26px",
];

function Stat({
  icon,
  label,
  value,
  hint,
  tone,
  n,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone: keyof typeof TONES;
  n: number;
}) {
  return (
    <div
      style={{ borderRadius: TILE_RADII[n % TILE_RADII.length] }}
      className={`flex flex-col gap-1 p-5 ${TONES[tone]}`}
    >
      <dt className="flex items-center gap-1.5 text-sm font-semibold">
        {icon} {label}
      </dt>
      <dd className="font-heading text-3xl leading-tight font-extrabold tabular-nums">{value}</dd>
      {hint && <dd className="text-sm opacity-85">{hint}</dd>}
    </div>
  );
}

/**
 * A user's social profile. What it shows depends on who looks (my own profile as friends see it,
 * a friend's, or a limited one for someone who is not a friend). Identity and game data only:
 * never a grade, an average or a subject. `action` is an optional slot for the relation button
 * (add, accept...), wired by the server layer.
 */
export function SocialProfileView({
  profile,
  sessions,
  action,
}: {
  profile: SocialProfile;
  sessions: readonly SharedSession[];
  action?: React.ReactNode;
}) {
  const visibility = profileVisibility(profile.relation);
  const name = userLabel(profile);
  const level = levelProgress(profile.totalXp);

  return (
    <div className="space-y-6">
      <header className="relative flex flex-wrap items-center gap-5 overflow-hidden [border-radius:44px_34px_48px_38px/38px_46px_34px_44px] bg-[image:var(--revio-exam-gradient)] p-6 text-white sm:p-8">
        <span aria-hidden className="absolute -top-10 -right-10 size-40 rounded-full bg-white/15" />
        <UserAvatar
          user={profile}
          className="size-24 text-3xl [&>span]:bg-background [&>span]:text-foreground [&>span]:ring-4 [&>span]:ring-revio-lime"
        />
        <div className="relative min-w-0 flex-1">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight break-words sm:text-4xl">
            {name}
          </h1>
          {profile.username && <p className="text-sm text-white/90">@{profile.username}</p>}
          <p className="mt-2 inline-flex rounded-full bg-white px-3 py-1 text-sm font-bold text-revio-midnight">
            {relationLabel(profile.relation)}
          </p>
        </div>
        <div className="relative">{action}</div>
      </header>

      {visibility === "self" && (
        <section
          aria-labelledby="self-note"
          className="space-y-2 rounded-xl border border-brand/50 bg-brand-soft p-4 text-brand-soft-foreground"
        >
          <h2 id="self-note" className="flex items-center gap-2 text-sm font-semibold">
            <EyeOff className="size-4" aria-hidden /> Ton profil tel que tes amis le voient
          </h2>
          <p className="text-sm">
            Restent privés : tes notes, tes moyennes, tes matières, tes objectifs scolaires et tes
            disponibilités.
          </p>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/profil">Gérer mon profil et mes réglages</Link>
          </Button>
        </section>
      )}

      {visibility === "limited" ? (
        <section
          aria-labelledby="limited-note"
          className="space-y-2 rounded-xl border border-dashed p-6 text-center"
        >
          <Lock className="mx-auto size-6 text-muted-foreground" aria-hidden />
          <h2 id="limited-note" className="font-semibold">
            Profil limité
          </h2>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Le niveau, les XP, la série et les séances de {name} ne sont visibles que par ses amis.
          </p>
        </section>
      ) : (
        <>
          <section aria-labelledby="stats-title" className="space-y-3">
            <h2 id="stats-title" className="font-heading text-2xl font-extrabold">
              Progression
            </h2>
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <Stat
                n={0}
                tone="lilac"
                icon={<Sparkles className="size-4" aria-hidden />}
                label="Niveau"
                value={`${profile.level.number} · ${profile.level.name}`}
              />
              <Stat
                n={1}
                tone="lime"
                icon={<Sparkles className="size-4" aria-hidden />}
                label="XP"
                value={`${nf.format(profile.totalXp)} XP`}
                hint={
                  level.next && level.xpUntilNextLevel !== null
                    ? `${nf.format(level.xpUntilNextLevel)} avant ${level.next.name}`
                    : "Niveau max"
                }
              />
              <Stat
                n={2}
                tone="blush"
                icon={<Flame className="size-4" aria-hidden />}
                label="Série"
                value={`${profile.streak.currentDays} jour${profile.streak.currentDays > 1 ? "s" : ""}`}
                hint={`Record : ${profile.streak.recordDays} jour${profile.streak.recordDays > 1 ? "s" : ""}`}
              />
              <Stat
                n={3}
                tone="deep"
                icon={<Timer className="size-4" aria-hidden />}
                label="Temps révisé"
                value={formatMinutes(profile.totalStudyMinutes)}
              />
              <Stat
                n={4}
                tone="outline"
                icon={<Users className="size-4" aria-hidden />}
                label="Amis"
                value={String(profile.friendsCount)}
              />
            </dl>
            {level.next && (
              <div
                role="progressbar"
                aria-label={`Progression vers ${level.next.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.floor(level.progress * 100)}
                className="h-4 overflow-hidden rounded-full bg-revio-lilac"
              >
                <div
                  className="h-full rounded-full bg-revio-deep"
                  style={{ width: `${Math.floor(level.progress * 100)}%` }}
                />
              </div>
            )}
          </section>

          <section aria-labelledby="sessions-title" className="space-y-3">
            <h2 id="sessions-title" className="font-heading text-2xl font-extrabold">
              Dernières séances partagées
            </h2>
            <SharedSessions
              sessions={sessions}
              emptyText={
                visibility === "self"
                  ? "Tu n'as pas encore partagé de séance."
                  : `${name} n'a pas encore partagé de séance.`
              }
            />
            {visibility === "friend" && (
              <p className="text-sm text-muted-foreground">
                Vous êtes amis : tu vois son niveau, ses XP, sa série et ses séances partagées. Ses notes, ses
                moyennes et ses matières ne sont jamais visibles.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
