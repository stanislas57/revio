"use client";

import { useId, useState, useTransition } from "react";
import { Ellipsis, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { cn } from "@/lib/utils";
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
import type { PostComment } from "../contracts";
import { COMMENT_MAX_LENGTH, REPORT_REASONS } from "../domain/comments";
import { userLabel } from "../domain/names";
import { addComment, blockUser, deleteComment, reportComment } from "../server/comment-actions";

/** The comment button of a post and, once opened, its comments and the field to write one. */
export function CommentThread({
  postId,
  comments,
  quiet = false,
}: {
  postId: string;
  comments: PostComment[];
  /** The dark feed (D-147): a borderless icon. */
  quiet?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const panel = useId();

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
    <>
      <Button
        type="button"
        variant="outline"
        aria-expanded={open}
        aria-controls={panel}
        aria-label={`Commentaires (${comments.length})`}
        className={cn(
          "h-11 min-w-11 gap-1 rounded-full border bg-card px-3 text-foreground",
          quiet &&
            "border-0 bg-transparent px-2 text-current shadow-none hover:bg-white/10 dark:bg-transparent",
        )}
        onClick={() => setOpen((v) => !v)}
      >
        <MessageCircle aria-hidden />
        {comments.length > 0 && <span className="tabular-nums">{comments.length}</span>}
      </Button>
      <div id={panel} hidden={!open} className="order-last basis-full space-y-2">
        {comments.length > 0 && (
          <ul className="space-y-1.5" aria-label="Commentaires">
            {comments.map((c) => {
              const name = c.isMine ? "Toi" : userLabel(c.author);
              return (
                <li key={c.id} className="flex items-start gap-1 rounded-2xl bg-brand-soft py-1 pr-1 pl-3.5">
                  <p className="min-w-0 grow py-1.5 text-sm break-words">
                    <span className="font-bold">{name}</span> {c.body}
                    {c.hidden && (
                      <span className="block text-xs text-revio-text-readable">
                        Masqué après des signalements : toi seul·e le vois.
                      </span>
                    )}
                  </p>
                  {(c.canDelete || !c.isMine) && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          className="size-11 shrink-0 rounded-full p-0"
                          disabled={pending}
                          aria-label={`Options du commentaire de ${name}`}
                        >
                          <Ellipsis aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {c.canDelete && (
                          <DropdownMenuItem
                            className="min-h-11"
                            onSelect={() => run(() => deleteComment(c.id), undefined, "Commentaire supprimé")}
                          >
                            Supprimer
                          </DropdownMenuItem>
                        )}
                        {!c.isMine && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Signaler</DropdownMenuLabel>
                            {REPORT_REASONS.map((r) => (
                              <DropdownMenuItem
                                key={r.value}
                                className="min-h-11"
                                onSelect={() =>
                                  run(
                                    () => reportComment(c.id, r.value),
                                    undefined,
                                    "Signalé : tu ne verras plus ce commentaire.",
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
                                    `Bloquer ${name} ? Vous ne serez plus amis et ne verrez plus vos commentaires.`,
                                  )
                                )
                                  run(() => blockUser(c.author.id), undefined, `${name} est bloqué·e.`);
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
          </ul>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => addComment(postId, text),
              () => setText(""),
            );
          }}
        >
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={COMMENT_MAX_LENGTH}
            aria-label="Écrire un commentaire"
            placeholder="Un mot d'encouragement…"
            className="min-h-11"
          />
          <Button type="submit" className="min-h-11 px-4" disabled={pending || text.trim() === ""}>
            Envoyer
          </Button>
        </form>
      </div>
    </>
  );
}
