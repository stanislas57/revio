"use client";

import { useState, useTransition } from "react";
import { Plus, Users } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult, PublicUser } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { formatMinutes } from "@/modules/focus/domain/format";
import type { ChallengeInvitation, StudyGroup } from "../contracts";
import { GROUP_NAME_MAX, GROUP_SIZE_MAX, type GroupEmoji } from "../domain/groups";
import { userLabel } from "../domain/names";
import {
  createGroup,
  deleteGroup,
  inviteToGroup,
  leaveGroup,
  removeGroupMember,
  respondGroupInvite,
  setGroupEmoji,
} from "../server/group-actions";
import { GroupCard } from "./group-card";
import { ChallengeInvitations, GroupChallengePanel } from "./group-challenge";
import { GroupChat } from "./group-chat";
import { GroupBadge, GroupEmojiPicker } from "./group-emoji-picker";

function useRun() {
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<ActionResult<null>>, done?: () => void) =>
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error.message);
      else done?.();
    });
  return { pending, run };
}

function Invitation({ group }: { group: StudyGroup }) {
  const { pending, run } = useRun();
  return (
    <li className="animate-in space-y-2 rounded-3xl border-[1.5px] border-revio-social/40 bg-card p-4 duration-500 fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
      <p className="text-sm">
        {group.invitedBy ? userLabel(group.invitedBy) : "Quelqu'un"} t&apos;invite dans{" "}
        <strong>{group.name}</strong>. Les membres verront ton pseudo et tes minutes publiées dans la semaine.
      </p>
      <div className="flex gap-2">
        <Button
          className="min-h-11"
          disabled={pending}
          onClick={() => run(() => respondGroupInvite(group.id, true))}
        >
          Rejoindre le groupe
        </Button>
        <Button
          className="min-h-11"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => respondGroupInvite(group.id, false))}
        >
          Refuser
        </Button>
      </div>
    </li>
  );
}

function EmojiChange({ group }: { group: StudyGroup }) {
  const { pending, run } = useRun();
  const [emoji, setEmoji] = useState<GroupEmoji | null>(group.emoji);
  return (
    <form
      className="space-y-2 border-t pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setGroupEmoji(group.id, emoji));
      }}
    >
      <GroupEmojiPicker name={`emoji-${group.id}`} value={emoji} onChange={setEmoji} />
      <Button
        type="submit"
        variant="outline"
        className="min-h-11"
        disabled={pending || emoji === group.emoji}
      >
        Changer l&apos;emoji
      </Button>
    </form>
  );
}

function Manage({ group, friends }: { group: StudyGroup; friends: PublicUser[] }) {
  const { pending, run } = useRun();
  const [choice, setChoice] = useState("");
  const inside = new Set([...group.members.map((m) => m.user.id), ...group.invited.map((p) => p.id)]);
  const candidates = friends.filter((f) => !inside.has(f.id));
  const full = inside.size >= GROUP_SIZE_MAX;
  const selectId = `invite-${group.id}`;

  return (
    <details className="rounded-2xl bg-card px-3.5">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">
        Membres et invitations
      </summary>
      <div className="space-y-3 pb-3">
        <ul className="space-y-1">
          {group.members.map((m) => (
            <li key={m.user.id} className="flex min-h-11 items-center justify-between gap-2 text-sm">
              <span className="min-w-0 truncate">{m.isMe ? "Toi" : userLabel(m.user)}</span>
              <span className="ml-auto shrink-0 tabular-nums">{formatMinutes(m.minutes)}</span>
              {group.isOwner && !m.isMe && (
                <Button
                  variant="ghost"
                  className="min-h-11"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(`Retirer ${userLabel(m.user)} du groupe ?`))
                      run(() => removeGroupMember(group.id, m.user.id));
                  }}
                >
                  Retirer
                </Button>
              )}
            </li>
          ))}
          {group.invited.map((p) => (
            <li key={p.id} className="flex min-h-11 items-center justify-between gap-2 text-sm">
              <span className="min-w-0 truncate">{userLabel(p)}</span>
              <span className="ml-auto shrink-0 text-revio-text-readable">invitation envoyée</span>
              {group.isOwner && (
                <Button
                  variant="ghost"
                  className="min-h-11"
                  disabled={pending}
                  onClick={() => run(() => removeGroupMember(group.id, p.id))}
                >
                  Annuler
                </Button>
              )}
            </li>
          ))}
        </ul>
        {full ? (
          <p className="text-sm text-revio-text-readable">Groupe complet ({GROUP_SIZE_MAX} personnes).</p>
        ) : candidates.length > 0 ? (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (choice)
                run(
                  () => inviteToGroup(group.id, choice),
                  () => setChoice(""),
                );
            }}
          >
            <div className="min-w-0 grow space-y-1">
              <Label htmlFor={selectId}>Inviter un ami</Label>
              <NativeSelect
                id={selectId}
                value={choice}
                onChange={(e) => setChoice(e.target.value)}
                className="h-11 w-full"
              >
                <NativeSelectOption value="">Choisis un ami</NativeSelectOption>
                {candidates.map((f) => (
                  <NativeSelectOption key={f.id} value={f.id}>
                    {userLabel(f)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <Button type="submit" className="min-h-11" disabled={pending || !choice}>
              Inviter
            </Button>
          </form>
        ) : (
          <p className="text-sm text-revio-text-readable">Tous tes amis sont déjà là ou invités.</p>
        )}
        {group.isOwner && <EmojiChange group={group} />}
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button
            variant="outline"
            className="min-h-11"
            disabled={pending}
            onClick={() => {
              if (window.confirm(`Quitter le groupe « ${group.name} » ?`)) run(() => leaveGroup(group.id));
            }}
          >
            Quitter le groupe
          </Button>
          {group.isOwner && (
            <Button
              variant="outline"
              className="min-h-11 text-destructive"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Supprimer le groupe « ${group.name} » pour tout le monde ?`))
                  run(() => deleteGroup(group.id));
              }}
            >
              Supprimer le groupe
            </Button>
          )}
        </div>
      </div>
    </details>
  );
}

const NAME_IDEAS = ["Prépa bac", "Révisions maths", "Team langues", "Brevet 2027"] as const;
const GOALS = [5, 10, 15, 20] as const;

/** The empty state: three little friends around a growing tree, drawn in code (decorative). */
function GroupsIllustration() {
  return (
    <svg viewBox="0 0 220 120" aria-hidden className="mx-auto h-28 w-auto">
      <ellipse cx="110" cy="104" rx="96" ry="12" fill="var(--revio-lilac)" />
      <rect x="106" y="58" width="8" height="40" rx="3" fill="#8a5a3b" />
      <circle cx="110" cy="48" r="26" fill="#3fae5a" />
      <circle cx="96" cy="40" r="14" fill="#5cc46f" />
      <circle cx="124" cy="38" r="12" fill="#5cc46f" />
      <g className="groups-bob">
        <circle cx="44" cy="66" r="13" fill="#137c58" />
        <rect x="31" y="80" width="26" height="22" rx="11" fill="#137c58" />
      </g>
      <g className="groups-bob [animation-delay:-0.6s]">
        <circle cx="176" cy="64" r="13" fill="#e0457b" />
        <rect x="163" y="78" width="26" height="24" rx="11" fill="#e0457b" />
      </g>
      <g className="groups-bob [animation-delay:-1.2s]">
        <circle cx="150" cy="86" r="10" fill="#14806b" />
        <rect x="140" y="96" width="20" height="10" rx="5" fill="#14806b" />
      </g>
      <path d="M70 30l3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" fill="#f5c542" />
      <path d="M160 20l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z" fill="#f5c542" />
    </svg>
  );
}

function CreateGroupForm({ onCreated }: { onCreated: () => void }) {
  const { pending, run } = useRun();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("10");
  const [emoji, setEmoji] = useState<GroupEmoji | null>("📚");
  const custom = !GOALS.some((g) => String(g) === goal);
  return (
    <form
      aria-labelledby="create-group-title"
      className="space-y-4 [border-radius:34px_26px_36px_28px/28px_34px_26px_36px] border-[1.5px] border-revio-lilac-line bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => createGroup({ name, goalHours: goal.trim() === "" ? Number.NaN : Number(goal), emoji }),
          () => {
            setName("");
            onCreated();
          },
        );
      }}
    >
      <h2 id="create-group-title" className="font-heading text-lg font-bold">
        Créer un groupe
      </h2>
      <div className="space-y-2">
        <Label htmlFor="group-name">Nom du groupe</Label>
        <Input
          id="group-name"
          value={name}
          maxLength={GROUP_NAME_MAX}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. Prépa bac SES"
          className="min-h-11"
        />
        <div role="group" aria-label="Idées de nom" className="flex flex-wrap gap-2">
          {NAME_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => setName(idea)}
              className="min-h-11 rounded-full border-[1.5px] border-dashed border-primary px-3.5 text-sm font-semibold text-brand-text transition-[translate,background-color] duration-200 outline-none hover:-translate-y-0.5 hover:bg-brand-soft focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              {idea}
            </button>
          ))}
        </div>
      </div>
      <GroupEmojiPicker name="group-emoji" value={emoji} onChange={setEmoji} />
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Objectif commun par semaine</legend>
        <div className="flex flex-wrap items-center gap-2">
          {GOALS.map((g) => (
            <label key={g} className="relative">
              <input
                type="radio"
                name="group-goal-choice"
                className="peer sr-only"
                checked={goal === String(g)}
                onChange={() => setGoal(String(g))}
              />
              <span className="flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] border-revio-lilac-line bg-card px-4 font-heading text-sm font-bold transition-colors peer-checked:border-transparent peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
                {g} h
              </span>
            </label>
          ))}
          <Label htmlFor="group-goal" className="sr-only">
            Objectif commun par semaine (heures)
          </Label>
          <Input
            id="group-goal"
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            aria-describedby="group-goal-hint"
            className={cn("min-h-11 w-24", custom && "border-primary")}
          />
          <span id="group-goal-hint" className="text-sm text-revio-text-readable">
            heures
          </span>
        </div>
      </fieldset>

      {/* A live preview of the card the group will have. */}
      <div
        aria-hidden
        className="flex items-center justify-between gap-3 [border-radius:22px_18px_24px_20px] bg-brand-soft px-4 py-3"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <GroupBadge
            emoji={emoji}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#137c58,#14806b)] text-white [&>span]:text-xl"
          />
          <span className="min-w-0 truncate font-heading font-bold">{name.trim() || "Ton groupe"}</span>
        </span>
        <span className="shrink-0 text-sm text-revio-text-readable tabular-nums">
          0 min / {goal.trim() === "" ? "?" : goal} h
        </span>
      </div>

      <Button type="submit" className="min-h-11" disabled={pending || name.trim().length < 3}>
        Créer le groupe
      </Button>
    </form>
  );
}

/**
 * The « Groupes » tab (D-83): « Mes groupes » and « Créer un groupe » side by side as two big choices; the cards come
 * in one after the other, an illustration greets an empty list. What groups cannot do yet is marked as such.
 */
export function GroupsPanel({
  groups,
  friends,
  challengeInvitations = [],
}: {
  groups: StudyGroup[];
  friends: PublicUser[];
  challengeInvitations?: ChallengeInvitation[];
}) {
  const invitations = groups.filter((g) => g.status === "invited");
  const mine = groups.filter((g) => g.status === "member");
  const [view, setView] = useState<"mine" | "create">(
    mine.length > 0 || invitations.length > 0 || challengeInvitations.length > 0 ? "mine" : "create",
  );
  const choices = [
    { key: "mine" as const, label: `Mes groupes (${mine.length})`, icon: Users },
    { key: "create" as const, label: "Créer un groupe", icon: Plus },
  ];
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div role="group" aria-label="Groupes" className="grid grid-cols-2 gap-2.5">
        {choices.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-pressed={view === key}
            onClick={() => setView(key)}
            className={cn(
              "flex min-h-14 items-center justify-center gap-2 [border-radius:22px_16px_20px_18px/18px_22px_16px_20px] border-[1.5px] px-3 font-heading text-sm font-bold transition-[translate,background-color,color,box-shadow] duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.98] motion-reduce:transition-none sm:text-base",
              view === key
                ? "border-transparent bg-[linear-gradient(135deg,#137c58,#14806b)] text-white shadow-[0_10px_24px_rgba(27,159,122,0.25)]"
                : "border-revio-lilac-line bg-card hover:-translate-y-0.5",
            )}
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </button>
        ))}
      </div>

      {view === "mine" ? (
        <div className="space-y-4">
          <ChallengeInvitations invitations={challengeInvitations} groups={groups} />
          {invitations.length > 0 && (
            <section aria-labelledby="group-invites-title" className="space-y-2">
              <h2 id="group-invites-title" className="font-heading text-xl font-bold">
                Invitations ({invitations.length})
              </h2>
              <ul className="space-y-2">
                {invitations.map((g) => (
                  <Invitation key={g.id} group={g} />
                ))}
              </ul>
            </section>
          )}
          {mine.map((g, i) => (
            <GroupCard
              key={g.id}
              group={g}
              className="animate-in duration-500 fill-mode-both fade-in slide-in-from-bottom-3 motion-reduce:animate-none"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <div className="space-y-2">
                <GroupChallengePanel group={g} friends={friends} />
                <GroupChat group={g} />
                <Manage group={g} friends={friends} />
              </div>
            </GroupCard>
          ))}
          {mine.length === 0 && invitations.length === 0 && challengeInvitations.length === 0 && (
            <div className="space-y-3 [border-radius:34px_26px_36px_28px/28px_34px_26px_36px] border-[1.5px] border-dashed border-revio-lilac-line p-6 text-center">
              <GroupsIllustration />
              <p className="font-heading text-lg font-bold">Pas encore de groupe</p>
              <p className="text-sm text-revio-text-readable">
                Crée-en un et invite tes amis : vos séances publiées dans la semaine s&apos;additionnent.
              </p>
              <Button type="button" className="min-h-11" onClick={() => setView("create")}>
                <Plus aria-hidden /> Créer mon premier groupe
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="animate-in space-y-4 duration-300 fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
          <CreateGroupForm onCreated={() => setView("mine")} />
        </div>
      )}
      <p className="text-xs text-revio-text-readable">
        Seules les séances publiées dans le fil comptent. Jamais une note ni une séance privée. Au plus{" "}
        {GROUP_SIZE_MAX} personnes par groupe et 5 groupes par personne.
      </p>
    </div>
  );
}
