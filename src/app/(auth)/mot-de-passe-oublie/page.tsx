import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { NotImplemented } from "@/components/states/not-implemented";
import { getPublicEnv } from "@/lib/env";
import { LOGIN_PATH } from "@/lib/routes";
import { isPasswordResetEnabled } from "@/modules/profile/domain/password-reset";
import { ResetRequestForm } from "./reset-request-form";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/mot-de-passe-oublie">) {
  const params = await searchParams;
  await connection(); // PASSWORD_RESET_ENABLED is read at request time
  const enabled = getPublicEnv() !== null && isPasswordResetEnabled(process.env.PASSWORD_RESET_ENABLED);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4">
      <Link href="/" className="text-2xl font-bold tracking-tight">
        Revio
      </Link>
      {params.erreur === "lien" && (
        <p role="alert" className="max-w-sm text-center text-sm text-destructive">
          Lien de réinitialisation invalide, expiré ou déjà utilisé. Il doit aussi être ouvert dans le
          navigateur qui l&apos;a demandé.
        </p>
      )}
      {enabled ? (
        <ResetRequestForm />
      ) : (
        <div className="max-w-sm">
          <NotImplemented feature="La réinitialisation du mot de passe par e-mail n'est pas encore activée." />
        </div>
      )}
      <Link href={LOGIN_PATH} className="text-sm text-muted-foreground underline underline-offset-4">
        Retour à la connexion
      </Link>
    </main>
  );
}
