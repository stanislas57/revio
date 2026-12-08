"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Ellipsis, MessagesSquare } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { StudyGroup } from "../contracts";
import { REPORT_REASONS } from "../domain/comments";
import { GROUP_MESSAGE_MAX_LENGTH, GROUP_MESSAGES_SHOWN } from "../domain/group-messages";
import { userLabel } from "../domain/names";
import { blockUser } from "../server/comment-actions";
import { deleteGroupMessage, postGroupMessage, reportGroupMessage } from "../server/group-actions";

/**
 * The discussion of a group (D-88): members only, the last messages, no link, with delete, report and block. No
 * notification and no unread counter: it is read when the group is opened.
 */
export function GroupChat({ group }: { group: StudyGroup }) {
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const list = useRef<HTMLDivElement>(null);
  const count = group.messages.length;

  // The newest message is at the bottom: show it first.
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  const run = (fn: () => Promise<ActionResult<null>>, done?: () => void, message?: string) =>
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error.message);
      else {
        done?.();
        if (message) toast.success(message);
      }
    });

  return (
    <details className="group/chat rounded-2xl bg-card px-3.5">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
        <MessagesSquare aria-hidden className="size-4 text-brand-text" />
        Discussion ({count})
      </summary>
      <div className="space-y-3 pb-3">
        {count === 0 ? (
          <p className="rounded-2xl bg-brand-soft px-3.5 py-3 text-sm">
            Pas encore de message. Lance la discussion : un objectif, une heure pour réviser ensemble…
          </p>
        ) : (
          <div
            ref={list}
            role="region"
            aria-label={`Messages du groupe ${group.name}`}
            tabIndex={0}
            className="max-h-96 overflow-y-auto rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <ol className="space-y-2 py-1">
              {group.messages.map((m) => {
                const name = m.isMine ? "Toi" : userLabel(m.author);
                return (
                  <li key={m.id} className={cn("flex items-start gap-1", m.isMine && "flex-row-reverse")}>
                    <div
                      className={cn(
                        "max-w-[85%] min-w-0 px-3.5 py-2 text-sm break-words",
                        m.isMine
                          ? "[border-radius:20px_6px_20px_20px] bg-revio-deep text-white"
                          : "[border-radius:6px_20px_20px_20px] bg-brand-soft",
                      )}
                    >
                      <p className="flex flex-wrap items-baseline gap-x-2 text-xs">
                        <span className="font-bold">{name}</span>
                        <span className={m.isMine ? "text-white/85" : "text-revio-text-readable"}>
                          {m.ago}
                        </span>
                      </p>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                      {m.hidden && (
                        <p className="mt-1 text-xs text-white/85">
                          Masqué après des signalements : toi seul·e le vois.
                        </p>
                      )}
                    </div>
                    {(m.canDelete || !m.isMine) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            className="size-11 shrink-0 rounded-full p-0"
                            disabled={pending}
                            aria-label={`Options du message de ${name}`}
                          >
                            <Ellipsis aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align={m.isMine ? "start" : "end"}>
                          {m.canDelete && (
                            <DropdownMenuItem
                              className="min-h-11"
                              onSelect={() =>
                                run(() => deleteGroupMessage(m.id), undefined, "Message supprimé")
                              }
                            >
                              Supprimer
                            </DropdownMenuItem>
                          )}
                          {!m.isMine && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel>Signaler</DropdownMenuLabel>
                              {REPORT_REASONS.map((r) => (
                                <DropdownMenuItem
                                  key={r.value}
                                  className="min-h-11"
                                  onSelect={() =>
                                    run(
                                      () => reportGroupMessage(m.id, r.value),
                                      undefined,
                                      "Signalé : tu ne verras plus ce message.",
                                    )
                                  }
                                >
                                  {r.label}
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="min-h-11"
                                onSelect={() => {
                                  if (
                                    window.confirm(
                                      `Bloquer ${name} ? Vous ne serez plus amis et ne verrez plus vos messages.`,
                                    )
                                  )
                                    run(() => blockUser(m.author.id), undefined, `${name} est bloqué·e.`);
                                }}
                              >
                                Bloquer {name}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => postGroupMessage(group.id, text),
              () => setText(""),
            );
          }}
        >
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={GROUP_MESSAGE_MAX_LENGTH}
            aria-label={`Écrire au groupe ${group.name}`}
            placeholder="Ton message…"
            className="min-h-11"
          />
          <Button type="submit" className="min-h-11 px-4" disabled={pending || text.trim() === ""}>
            Envoyer
          </Button>
        </form>
        <p className="text-xs text-revio-text-readable">
          Lu par les membres seulement, les {GROUP_MESSAGES_SHOWN} derniers messages. Pas de lien. Un message
          signalé disparaît pour toi.
        </p>
      </div>
    </details>
  );
}
