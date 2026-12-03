import type { Metadata } from "next";
import Link from "next/link";
import { getPublicEnv } from "@/lib/env";
import { LegalLinks } from "@/modules/legal/components/legal-links";
import { isPasswordResetEnabled } from "@/modules/profile/domain/password-reset";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "Connexion" };

export default async function ConnexionPage({ searchParams }: PageProps<"/connexion">) {
  const params = await searchParams;
  const next = typeof params.suite === "string" ? params.suite : undefined;
  const configured = getPublicEnv() !== null;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4">
      <Link href="/" className="text-2xl font-bold tracking-tight">
        Revio
      </Link>
      <p className="max-w-sm text-center text-sm text-pretty text-muted-foreground">
        Calcule ta moyenne et sache quelle note viser au prochain contrôle.
      </p>
      {configured ? (
        <AuthForm
          next={next}
          initialMode={params.mode === "inscription" ? "signup" : "signin"}
          resetEnabled={isPasswordResetEnabled(process.env.PASSWORD_RESET_ENABLED)}
        />
      ) : (
        <p role="alert" className="max-w-sm text-center text-sm text-muted-foreground">
          Supabase n&apos;est pas encore configuré sur cet environnement. Voir README, section « Configurer
          Supabase ». En attendant, la{" "}
          <Link href="/demo" className="underline underline-offset-4">
            démo avec des données d&apos;exemple
          </Link>{" "}
          montre les écrans.
        </p>
      )}
      {params.compte === "supprime" && (
        <p role="status" className="max-w-sm text-center text-sm">
          Ton compte et toutes tes données ont été supprimés.
        </p>
      )}
      {params.motdepasse === "modifie" && (
        <p role="status" className="max-w-sm text-center text-sm">
          Mot de passe modifié. Connecte-toi avec le nouveau.
        </p>
      )}
      {params.erreur === "lien" && (
        <p role="alert" className="text-sm text-destructive">
          Lien de confirmation invalide ou expiré.
        </p>
      )}
      <LegalLinks className="justify-center" />
    </main>
  );
}
