"use client";

import { useTransition } from "react";
import { Ellipsis } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deletePostPhoto, reportPostPhoto } from "../server/photo-actions";

/** The ⋯ of a post's photo: its author deletes it, a friend reports it (it disappears for them at once). */
export function PostPhotoMenu({
  postId,
  isMine,
  authorName,
}: {
  postId: string;
  isMine: boolean;
  authorName: string;
}) {
  const [pending, startTransition] = useTransition();
  const run = (fn: () => ReturnType<typeof deletePostPhoto>, message: string) =>
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error.message);
      else toast.success(message);
    });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          aria-label={isMine ? "Options de ta photo" : `Options de la photo de ${authorName}`}
          className="size-10 rounded-full bg-black/45 p-0 text-white backdrop-blur hover:bg-black/60 hover:text-white"
        >
          <Ellipsis aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {isMine ? (
          <DropdownMenuItem
            className="min-h-11"
            onSelect={() => run(() => deletePostPhoto(postId), "Photo supprimée.")}
          >
            Supprimer la photo
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            className="min-h-11"
            onSelect={() => run(() => reportPostPhoto(postId), "Signalée : tu ne verras plus cette photo.")}
          >
            Signaler la photo
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
