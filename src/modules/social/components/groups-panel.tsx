"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult, PublicUser } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatMinutes } from "@/modules/focus/domain/format";
import type { StudyGroup } from "../contracts";
import { GROUP_NAME_MAX, GROUP_SIZE_MAX } from "../domain/groups";
import { userLabel } from "../domain/names";
import {
  createGroup,
  deleteGroup,
  inviteToGroup,
  leaveGroup,
  removeGroupMember,
  respondGroupInvite,
} from "../server/group-actions";
import { GroupCard } from "./group-card";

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
    <li className="space-y-2 rounded-3xl border bg-card p-4">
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

function CreateGroupForm() {
  const { pending, run } = useRun();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("10");
  return (
    <form
      aria-labelledby="create-group-title"
      className="space-y-3 rounded-3xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => createGroup({ name, goalHours: goal.trim() === "" ? Number.NaN : Number(goal) }),
          () => setName(""),
        );
      }}
    >
      <h2 id="create-group-title" className="font-heading text-lg font-bold">
        Créer un groupe
      </h2>
      <div className="space-y-1">
        <Label htmlFor="group-name">Nom du groupe</Label>
        <Input
          id="group-name"
          value={name}
          maxLength={GROUP_NAME_MAX}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. Prépa bac SES"
          className="min-h-11"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="group-goal">Objectif commun par semaine (heures)</Label>
        <Input
          id="group-goal"
          type="number"
          inputMode="numeric"
          min={1}
          max={100}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          className="min-h-11 w-32"
        />
      </div>
      <Button type="submit" className="min-h-11" disabled={pending || name.trim().length < 3}>
        Créer le groupe
      </Button>
    </form>
  );
}

/** The « Groupes » tab: invitations, my groups and their members, and the form to create one. */
export function GroupsPanel({ groups, friends }: { groups: StudyGroup[]; friends: PublicUser[] }) {
  const invitations = groups.filter((g) => g.status === "invited");
  const mine = groups.filter((g) => g.status === "member");
  return (
    <div className="mx-auto max-w-xl space-y-5">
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
      {mine.map((g) => (
        <GroupCard key={g.id} group={g}>
          <Manage group={g} friends={friends} />
        </GroupCard>
      ))}
      {mine.length === 0 && invitations.length === 0 && (
        <p className="text-center text-sm text-revio-text-readable">
          Pas encore de groupe. Crée-en un et invite tes amis : vos séances publiées dans la semaine
          s&apos;additionnent.
        </p>
      )}
      <CreateGroupForm />
      <p className="text-xs text-revio-text-readable">
        Seules les séances publiées dans le fil comptent. Jamais une note ni une séance privée. Au plus{" "}
        {GROUP_SIZE_MAX} personnes par groupe et 5 groupes par personne.
      </p>
    </div>
  );
}
