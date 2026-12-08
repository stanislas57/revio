"use client";

import { useId, useState, useTransition } from "react";
import { Swords } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult, PublicUser } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { formatMinutes } from "@/modules/focus/domain/format";
import type { ChallengeGroup, ChallengeInvitation, StudyGroup } from "../contracts";
import {
  CHALLENGE_ANSWER_HOURS,
  CHALLENGE_DAYS,
  challengeBars,
  challengeOutcome,
  outcomeText,
} from "../domain/group-challenges";
import { userLabel } from "../domain/names";
import { challengeGroup, respondGroupChallenge, stopGroupChallenge } from "../server/group-actions";

function useRun() {
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<ActionResult<null>>, done?: () => void, message?: string) =>
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error.message);
      else {
        done?.();
        if (message) toast.success(message);
      }
    });
  return { pending, run };
}

const RULES = `${CHALLENGE_DAYS} jours, moyenne des minutes publiées dans le fil par membre (convention Revio), sans XP.`;

function groupLabel(g: ChallengeGroup) {
  return `${g.emoji ? `${g.emoji} ` : ""}${g.name}`;
}

/** A group that can take a new challenge: the caller owns it and nothing is waiting or running. */
export function isFreeForChallenge(g: StudyGroup): boolean {
  return g.status === "member" && g.isOwner && (g.challenge === null || g.challenge.status === "finished");
}

function Bar({
  label,
  minutes,
  width,
  lead,
}: {
  label: string;
  minutes: number;
  width: number;
  lead: boolean;
}) {
  return (
    <div className="space-y-1">
      <p className="flex items-baseline justify-between gap-2 text-sm">
        <span className="min-w-0 truncate font-semibold">{label}</span>
        <span className="shrink-0 tabular-nums">{formatMinutes(minutes)} par membre</span>
      </p>
      <div aria-hidden className="h-3 overflow-hidden rounded-full bg-muted">
        <span
          className={cn(
            "group-fill block h-full rounded-full",
            lead ? "bg-[linear-gradient(90deg,#7b2ff7,#e0457b)]" : "bg-revio-lilac-line",
          )}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

/**
 * The challenge of a group against another one (D-89): waiting for the friend's answer, running (the two averages per
 * member and who leads), or over (the result, shown 7 days). The owner launches, cancels or stops it.
 */
export function GroupChallengePanel({ group, friends }: { group: StudyGroup; friends: PublicUser[] }) {
  const { pending, run } = useRun();
  const [friend, setFriend] = useState("");
  const selectId = useId();
  const titleId = useId();
  const c = group.challenge;
  const canLaunch = isFreeForChallenge(group);

  return (
    <section
      aria-labelledby={titleId}
      className="space-y-3 [border-radius:22px_18px_24px_20px] border-[1.5px] border-dashed border-revio-lilac-line px-3.5 py-3"
    >
      <h4 id={titleId} className="flex items-center gap-2 text-sm font-bold">
        <Swords aria-hidden className="size-4 text-revio-social-text" />
        Défi entre groupes
      </h4>

      {c?.status === "pending" && (
        <div className="space-y-2 text-sm">
          <p>Défi envoyé : ton ami a {CHALLENGE_ANSWER_HOURS} h pour répondre avec un de ses groupes.</p>
          {group.isOwner && (
            <Button
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() => run(() => stopGroupChallenge(c.id), undefined, "Défi annulé")}
            >
              Annuler le défi
            </Button>
          )}
        </div>
      )}

      {(c?.status === "active" || c?.status === "finished") && c.other && (
        <div className="space-y-2.5">
          <p className="text-sm">
            Contre <strong>{groupLabel(c.other)}</strong> · {c.other.members} membre
            {c.other.members > 1 ? "s" : ""}
            {c.endsIn ? ` · ${c.endsIn}` : " · terminé"}
          </p>
          {(() => {
            const mine = c.myScore ?? 0;
            const theirs = c.otherScore ?? 0;
            const [w1, w2] = challengeBars(mine, theirs);
            const outcome = challengeOutcome(mine, theirs);
            return (
              <>
                <Bar label="Votre groupe" minutes={mine} width={w1} lead={outcome === "win"} />
                <Bar label={c.other.name} minutes={theirs} width={w2} lead={outcome === "lose"} />
                <p className="font-heading font-bold" role="status">
                  {outcomeText(outcome, c.status === "finished")}
                </p>
              </>
            );
          })()}
          {c.status === "active" && group.isOwner && (
            <Button
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() => {
                if (
                  window.confirm(
                    `Arrêter le défi contre « ${c.other?.name} » ? Il s'arrête pour les deux groupes.`,
                  )
                )
                  run(() => stopGroupChallenge(c.id), undefined, "Défi arrêté");
              }}
            >
              Arrêter le défi
            </Button>
          )}
        </div>
      )}

      {canLaunch ? (
        friends.length > 0 ? (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (friend)
                run(
                  () => challengeGroup(group.id, friend),
                  () => setFriend(""),
                  "Défi envoyé",
                );
            }}
          >
            <p className="text-sm text-revio-text-readable">
              Défie le groupe d&apos;un ami : il répond avec un groupe qui lui appartient. {RULES}
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-0 grow space-y-1">
                <Label htmlFor={selectId}>Défier le groupe d&apos;un ami</Label>
                <NativeSelect
                  id={selectId}
                  value={friend}
                  onChange={(e) => setFriend(e.target.value)}
                  className="h-11 w-full"
                >
                  <NativeSelectOption value="">Choisis un ami</NativeSelectOption>
                  {friends.map((f) => (
                    <NativeSelectOption key={f.id} value={f.id}>
                      {userLabel(f)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <Button type="submit" className="min-h-11" disabled={pending || !friend}>
                Lancer le défi
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-revio-text-readable">Ajoute un ami pour défier son groupe. {RULES}</p>
        )
      ) : (
        !c && (
          <p className="text-sm text-revio-text-readable">
            La personne qui possède le groupe peut défier le groupe d&apos;un ami. {RULES}
          </p>
        )
      )}
      <p className="text-xs text-revio-text-readable">
        L&apos;autre groupe voit le nom, l&apos;emoji, le nombre de membres et la moyenne : jamais un nom de
        membre.
      </p>
    </section>
  );
}

function Invitation({ invitation, groups }: { invitation: ChallengeInvitation; groups: StudyGroup[] }) {
  const { pending, run } = useRun();
  const free = groups.filter(isFreeForChallenge);
  const [choice, setChoice] = useState(free[0]?.id ?? "");
  const selectId = useId();
  const from = invitation.from ? userLabel(invitation.from) : "Un ami";
  return (
    <li className="animate-in space-y-3 rounded-3xl border-[1.5px] border-revio-social/40 bg-card p-4 duration-500 fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
      <p className="text-sm">
        <Swords aria-hidden className="mr-1 inline size-4 text-revio-social-text" />
        {from} défie un de tes groupes avec <strong>{groupLabel(invitation.group)}</strong> (
        {invitation.group.members} membre{invitation.group.members > 1 ? "s" : ""}). {RULES}
      </p>
      <p className="text-xs text-revio-text-readable">
        Le groupe adverse verra le nom, l&apos;emoji, le nombre de membres et la moyenne du groupe choisi :
        jamais un nom de membre.
      </p>
      {free.length > 0 ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (choice)
              run(
                () => respondGroupChallenge(invitation.id, choice),
                undefined,
                "Défi accepté : c'est parti !",
              );
          }}
        >
          <div className="min-w-0 grow space-y-1">
            <Label htmlFor={selectId}>Répondre avec</Label>
            <NativeSelect
              id={selectId}
              value={choice}
              onChange={(e) => setChoice(e.target.value)}
              className="h-11 w-full"
            >
              {free.map((g) => (
                <NativeSelectOption key={g.id} value={g.id}>
                  {g.emoji ? `${g.emoji} ` : ""}
                  {g.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <Button type="submit" className="min-h-11" disabled={pending || !choice}>
            Accepter le défi
          </Button>
        </form>
      ) : (
        <p className="text-sm text-revio-text-readable">
          Pour accepter, il te faut un groupe à toi sans défi en cours : crée-en un d&apos;abord.
        </p>
      )}
      <Button
        variant="outline"
        className="min-h-11"
        disabled={pending}
        onClick={() => run(() => respondGroupChallenge(invitation.id, null), undefined, "Défi refusé")}
      >
        Refuser
      </Button>
    </li>
  );
}

/** Challenges sent to the caller, waiting for an answer (at the top of the « Groupes » tab). */
export function ChallengeInvitations({
  invitations,
  groups,
}: {
  invitations: ChallengeInvitation[];
  groups: StudyGroup[];
}) {
  if (invitations.length === 0) return null;
  return (
    <section aria-labelledby="challenge-invites-title" className="space-y-2">
      <h2 id="challenge-invites-title" className="font-heading text-xl font-bold">
        Défis reçus ({invitations.length})
      </h2>
      <ul className="space-y-2">
        {invitations.map((i) => (
          <Invitation key={i.id} invitation={i} groups={groups} />
        ))}
      </ul>
    </section>
  );
}
