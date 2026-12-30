import type { Metadata } from "next";
import Link from "next/link";
import { getPublicEnv } from "@/lib/env";
import { isPasswordResetEnabled } from "@/modules/profile/domain/password-reset";
import { AuthShell } from "@/modules/landing/components/auth-shell";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "Connexion" };

export default async function ConnexionPage({ searchParams }: PageProps<"/connexion">) {
  const params = await searchParams;
  const next = typeof params.suite === "string" ? params.suite : undefined;
  const configured = getPublicEnv() !== null;

  return (
    <AuthShell>
      {configured ? (
        <AuthForm
          next={next}
          initialMode={params.mode === "inscription" ? "signup" : "signin"}
          resetEnabled={isPasswordResetEnabled(process.env.PASSWORD_RESET_ENABLED)}
        />
      ) : (
        <p
          role="alert"
          className="max-w-sm rounded-2xl bg-white/85 p-4 text-center text-sm text-revio-text-readable dark:bg-white/10 dark:text-[#bfe3d7]"
        >
          Supabase n&apos;est pas encore configuré sur cet environnement. Voir README, section « Configurer
          Supabase ». En attendant, la{" "}
          <Link href="/demo" className="underline underline-offset-4">
            démo avec des données d&apos;exemple
          </Link>{" "}
          montre les écrans.
        </p>
      )}
      {params.compte === "supprime" && (
        <p
          role="status"
          className="max-w-sm rounded-2xl bg-[#efffc4] px-4 py-2 text-center text-sm font-semibold text-[#3f5a00]"
        >
          Ton compte et toutes tes données ont été supprimés.
        </p>
      )}
      {params.motdepasse === "modifie" && (
        <p
          role="status"
          className="max-w-sm rounded-2xl bg-[#efffc4] px-4 py-2 text-center text-sm font-semibold text-[#3f5a00]"
        >
          Mot de passe modifié. Connecte-toi avec le nouveau.
        </p>
      )}
      {params.erreur === "lien" && (
        <p role="alert" className="rounded-2xl bg-[#e3f2ed] px-4 py-2 text-sm font-semibold text-[#0b4c46]">
          Lien de confirmation invalide ou expiré.
        </p>
      )}
    </AuthShell>
  );
}
