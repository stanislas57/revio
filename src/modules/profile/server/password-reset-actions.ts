"use server";

import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { LOGIN_PATH } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";
import {
  isPasswordResetEnabled,
  RECOVERY_CALLBACK_PATH,
  RESET_REQUESTED_MESSAGE,
} from "../domain/password-reset";
import { newPasswordSchema, resetRequestSchema } from "../schemas";
import type { AuthFormState } from "./auth-actions";
import {
  clearRecoveryMarker,
  hasRecoveryMarker,
  markResetRequested,
  wasResetJustRequested,
} from "./recovery-cookies";

const LINK_EXPIRED = "Ce lien n'est plus valable. Demande un nouveau lien.";

/** Sends the reset e-mail. Never reveals whether an account exists. */
export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isPasswordResetEnabled(process.env.PASSWORD_RESET_ENABLED)) {
    return { error: "La réinitialisation par e-mail n'est pas encore disponible." };
  }
  const parsed = resetRequestSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { email } = parsed.data;
  const cookieStore = await cookies();
  const fingerprint = createHash("sha256").update(email.toLowerCase()).digest("hex");
  // A second request for the same address within Supabase's one-minute cooldown would be refused, and
  // supabase-js would then drop the secret that the first e-mail's link needs. So it is not sent.
  if (wasResetJustRequested(cookieStore, fingerprint)) return { info: RESET_REQUESTED_MESSAGE };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // Supabase only follows URLs from its allow list.
    redirectTo: `${origin}${RECOVERY_CALLBACK_PATH}`,
  });
  // Same answer on error: rate limits only apply to some addresses. Logged without the address.
  if (error) console.error("resetPasswordForEmail failed", { status: error.status, code: error.code });
  markResetRequested(cookieStore, fingerprint);
  return { info: RESET_REQUESTED_MESSAGE };
}

/** Saves the new password, for a session opened by a reset link, then signs every device out. */
export async function updatePassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const supabase = await createClient();
  const { data, error: userError } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  if (userError || !data.user || !hasRecoveryMarker(cookieStore, data.user.id))
    return { error: LINK_EXPIRED };

  const parsed = newPasswordSchema(data.user.email).safeParse({
    password: formData.get("password"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { error: "Choisis un mot de passe différent de l'ancien." };
    if (error.code === "weak_password") {
      return { error: "Mot de passe trop faible. Choisis-en un plus long et plus varié." };
    }
    console.error("updatePassword failed", { status: error.status, code: error.code });
    return { error: "Modification impossible pour le moment. Réessaie ou demande un nouveau lien." };
  }

  clearRecoveryMarker(cookieStore);
  // Global scope (default): a session opened by someone who knew the old password cannot be refreshed any more.
  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError) console.error("signOut after password change failed", { code: signOutError.code });
  redirect(`${LOGIN_PATH}?motdepasse=modifie`);
}
