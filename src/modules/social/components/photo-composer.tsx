"use client";

import { useId, useState, useTransition } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PHOTO_CAPTION_MAX, PHOTO_MAX_BASE64, PHOTO_MAX_SIDE } from "../domain/photos";
import { addPostPhoto } from "../server/photo-actions";

/**
 * Redraws the picture at most PHOTO_MAX_SIDE wide or high and re-encodes it as JPEG: the browser drops the metadata of
 * the original file (location, phone) on the way, and the size fits the database's bound.
 */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  for (const [side, quality] of [
    [PHOTO_MAX_SIDE, 0.8],
    [PHOTO_MAX_SIDE, 0.6],
    [800, 0.6],
    [640, 0.5],
  ] as const) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= PHOTO_MAX_BASE64) {
      bitmap.close();
      return url;
    }
  }
  bitmap.close();
  throw new Error("too big");
}

/**
 * Adds a photo taken now to one's own session post (D-109): the camera opens on a phone, the photo is shown before it
 * is published, with an optional caption. Friends see it for 24 hours.
 */
export function PhotoComposer({
  postId,
  className,
  compact = false,
}: {
  postId: string;
  className?: string;
  /** A small outlined button and a one-line note, for one's own post in the feed (D-139). */
  compact?: boolean;
}) {
  const [picture, setPicture] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [reading, setReading] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const inputId = useId();
  const captionId = useId();

  if (done) return null;

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    try {
      setPicture(await shrink(file));
    } catch {
      toast.error("Cette photo n'est pas lisible. Essaie une autre photo.");
    } finally {
      setReading(false);
    }
  };

  const publish = () =>
    startTransition(async () => {
      if (!picture) return;
      const res = await addPostPhoto({ postId, dataUrl: picture, caption });
      if (!res.ok) toast.error(res.error.message);
      else {
        setDone(true);
        toast.success("Photo publiée pour tes amis, pendant 24 h.");
      }
    });

  return (
    <section
      aria-label="Ajouter une photo à ta séance"
      className={cn(
        compact && !picture
          ? "space-y-3"
          : "space-y-3 rounded-[28px] bg-card p-4 ring-1 ring-revio-lilac-line dark:ring-white/10",
        className,
      )}
    >
      {!picture && compact ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <label
            htmlFor={inputId}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-revio-lilac-line bg-card px-4 font-heading text-sm font-bold outline-none has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/40"
          >
            <Camera aria-hidden className="size-4" />
            {reading ? "Préparation…" : "Ajouter une photo"}
            <span className="sr-only"> de ta séance</span>
            <input
              id={inputId}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              disabled={reading}
              onChange={(e) => void onFile(e.target.files?.[0])}
            />
          </label>
          <span className="text-xs text-revio-text-readable">Amis seulement, 24 h. Évite ton visage.</span>
        </div>
      ) : !picture ? (
        <>
          <label
            htmlFor={inputId}
            className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#137c58,#14806b_55%,#0d6150)] px-6 font-heading font-bold text-white outline-none has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/40"
          >
            <Camera aria-hidden className="size-5" />
            {reading ? "Préparation…" : "Ajouter une photo de ta séance"}
            <input
              id={inputId}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              disabled={reading}
              onChange={(e) => void onFile(e.target.files?.[0])}
            />
          </label>
          <p className="text-center text-xs text-revio-text-readable">
            Ton bureau, tes fiches… Visible par tes amis seulement, effacée après 24 h. Évite ton visage et
            toute info perso.
          </p>
        </>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- a local preview (data URL), not an optimisable asset */}
          <img
            src={picture}
            alt="Aperçu de ta photo"
            className="aspect-[4/3] w-full rounded-2xl object-cover"
          />
          <div className="space-y-1">
            <label htmlFor={captionId} className="text-sm font-semibold">
              Légende (facultatif)
            </label>
            <Input
              id={captionId}
              value={caption}
              maxLength={PHOTO_CAPTION_MAX}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Ex. : chapitre 4 bouclé"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              className="min-h-12 grow rounded-full bg-revio-lime font-heading font-bold text-revio-midnight hover:bg-revio-lime/90"
              disabled={pending}
              onClick={publish}
            >
              Publier pour mes amis
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-12 rounded-full"
              disabled={pending}
              onClick={() => {
                setPicture(null);
                setCaption("");
              }}
            >
              Reprendre
            </Button>
          </div>
          <p className="text-center text-xs text-revio-text-readable">
            Visible par tes amis pendant 24 h, puis effacée. Tu peux la supprimer avant.
          </p>
        </>
      )}
    </section>
  );
}
