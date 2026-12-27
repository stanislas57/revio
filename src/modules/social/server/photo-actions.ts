"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { PHOTO_MAX_BASE64, parsePhotoDataUrl, photoCaptionSchema } from "../domain/photos";
import { uuidSchema } from "../schemas";

const addPhotoSchema = z.object({
  postId: uuidSchema,
  dataUrl: z.string().max(PHOTO_MAX_BASE64 + 40),
  caption: photoCaptionSchema,
});

/**
 * Adds the end-of-session photo to the caller's own session post (D-109). The database checks the rest: the author,
 * the 30 minutes, one photo per post, the size, no link; it sets the 24 hours itself.
 */
export async function addPostPhoto(input: {
  postId: string;
  dataUrl: string;
  caption: string;
}): Promise<ActionResult<null>> {
  const parsed = addPhotoSchema.safeParse(input);
  if (!parsed.success)
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Photo invalide." });
  const picture = parsePhotoDataUrl(parsed.data.dataUrl);
  if (!picture) return fail({ code: "validation", message: "Cette photo n'est pas lisible. Reprends-la." });
  const { supabase } = await requireUser();
  const { error } = await supabase.from("post_photos").insert({
    post_id: parsed.data.postId,
    mime: picture.mime,
    data_base64: picture.base64,
    caption: parsed.data.caption,
  });
  if (error)
    return fail(
      toActionError(error, {
        "23505": "Cette séance a déjà sa photo.",
        "42501": "Il est trop tard pour ajouter une photo à cette séance (30 minutes après la fin).",
        RV002: "Les liens ne sont pas autorisés dans la légende.",
      }),
    );
  refresh();
  return succeed(null);
}

/** The author only (RLS). */
export async function deletePostPhoto(postId: string): Promise<ActionResult<null>> {
  const id = uuidSchema.safeParse(postId);
  if (!id.success) return fail({ code: "validation", message: "Photo invalide." });
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("post_photos")
    .delete()
    .eq("post_id", id.data)
    .select("post_id");
  if (error) return fail(toActionError(error));
  if (!data || data.length === 0) return fail({ code: "not_found", message: "Cette photo n'existe plus." });
  refresh();
  return succeed(null);
}

/** Anyone who can read the photo, never its author (RLS). It disappears for the reporter at once. */
export async function reportPostPhoto(postId: string): Promise<ActionResult<null>> {
  const id = uuidSchema.safeParse(postId);
  if (!id.success) return fail({ code: "validation", message: "Photo invalide." });
  const { supabase } = await requireUser();
  const { error } = await supabase.from("post_photo_reports").insert({ post_id: id.data });
  if (error && error.code !== "23505")
    return fail(toActionError(error, { "42501": "Tu ne peux pas signaler cette photo." }));
  refresh();
  return succeed(null);
}
