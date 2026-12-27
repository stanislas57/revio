"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { HOME_PATH, safeNextPath } from "@/lib/routes";
import { credentialsSchema, signUpSchema } from "../schemas";

export type AuthFormState = { error?: string; info?: string } | undefined;

function fields(formData: FormData) {
  return { email: formData.get("email"), password: formData.get("password") };
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = credentialsSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Wrong credentials (or unconfirmed e-mail): generic message, never reveal whether an account exists.
    if (error.status === 400 && error.code !== "validation_failed") {
      return { error: "E-mail ou mot de passe incorrect, ou e-mail non confirmé." };
    }
    // Anything else is a service/configuration problem: surface a non-sensitive code so it can be diagnosed.
    console.error("signIn failed", { status: error.status, code: error.code });
    return {
      error: `Connexion indisponible pour le moment (code ${error.status ?? "réseau"}/${error.code ?? "inconnu"}).`,
    };
  }

  redirect(safeNextPath(formData.get("suite")?.toString()));
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) {
    // Supabase's own password policy (dashboard setting) may be stricter than ours.
    if (error.code === "weak_password") {
      return { error: "Mot de passe trop faible. Choisis-en un plus long et plus varié." };
    }
    return { error: "Inscription impossible pour le moment. Réessaie plus tard." };
  }

  // Email confirmation disabled (local dev): the user is signed in directly.
  if (data.session) redirect(HOME_PATH);
  return {
    info: "Compte créé. Ouvre le lien reçu par e-mail pour confirmer ton adresse, puis connecte-toi.",
  };
}
