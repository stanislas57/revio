"use server";

import { refresh } from "next/cache";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import type { ReportReason } from "../contracts";
import { commentBodySchema } from "../domain/comments";
import { reportReasonSchema, uuidSchema } from "../schemas";
import { USERNAME_REQUIRED, hasUsername } from "./guards";

/** Comments a post the caller can read (RLS). The database refuses links and floods too. */
export async function addComment(postId: string, body: string): Promise<ActionResult<null>> {
  const id = uuidSchema.safeParse(postId);
  const text = commentBodySchema.safeParse(body);
  if (!id.success) return fail({ code: "validation", message: "Publication invalide." });
  if (!text.success)
    return fail({ code: "validation", message: text.error.issues[0]?.message ?? "Commentaire invalide." });
  const { supabase, user } = await requireUser();
  if (!(await hasUsername(supabase, user.id))) return fail({ code: "forbidden", message: USERNAME_REQUIRED });
  const { error } = await supabase.from("post_comments").insert({ post_id: id.data, body: text.data });
  if (error)
    return fail(
      toActionError(error, {
        "42501": "Tu ne peux pas commenter cette publication.",
        RV002: "Les liens ne sont pas autorisés dans les commentaires.",
        RV003: "Tu as écrit beaucoup de commentaires. Réessaie dans quelques minutes.",
      }),
    );
  refresh();
  return succeed(null);
}

/** The author of the comment or of the post (RLS). */
export async function deleteComment(commentId: string): Promise<ActionResult<null>> {
  const id = uuidSchema.safeParse(commentId);
  if (!id.success) return fail({ code: "validation", message: "Commentaire invalide." });
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("post_comments").delete().eq("id", id.data).select("id");
  if (error) return fail(toActionError(error));
  if (!data?.length) return fail({ code: "not_found", message: "Ce commentaire n'existe plus." });
  refresh();
  return succeed(null);
}

/** The comment disappears for the caller at once; after two reporters it disappears for everybody else too. */
export async function reportComment(commentId: string, reason: ReportReason): Promise<ActionResult<null>> {
  const id = uuidSchema.safeParse(commentId);
  const why = reportReasonSchema.safeParse(reason);
  if (!id.success || !why.success) return fail({ code: "validation", message: "Signalement invalide." });
  const { supabase } = await requireUser();
  const { error } = await supabase.from("comment_reports").insert({ comment_id: id.data, reason: why.data });
  if (error && error.code !== "23505")
    return fail(toActionError(error, { "42501": "Ce commentaire ne peut pas être signalé." }));
  refresh();
  return succeed(null);
}

/** Removes the friendship, forbids new requests both ways and hides each other's comments. */
export async function blockUser(userId: string): Promise<ActionResult<null>> {
  const id = uuidSchema.safeParse(userId);
  if (!id.success) return fail({ code: "validation", message: "Utilisateur invalide." });
  const { supabase, user } = await requireUser();
  if (id.data === user.id) return fail({ code: "forbidden", message: "Tu ne peux pas te bloquer." });
  const { error } = await supabase.rpc("block_user", { p_user: id.data });
  if (error) return fail(toActionError(error, { "23503": "Utilisateur introuvable." }));
  refresh();
  return succeed(null);
}

export async function unblockUser(userId: string): Promise<ActionResult<null>> {
  const id = uuidSchema.safeParse(userId);
  if (!id.success) return fail({ code: "validation", message: "Utilisateur invalide." });
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("user_blocks")
    .delete()
    .eq("user_id", user.id)
    .eq("blocked_id", id.data);
  if (error) return fail(toActionError(error));
  refresh();
  return succeed(null);
}
