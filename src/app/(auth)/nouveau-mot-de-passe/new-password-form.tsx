"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PasswordField } from "@/modules/profile/components/password-field";
import { passwordIssues } from "@/modules/profile/domain/password-policy";
import { FORGOT_PASSWORD_PATH } from "@/modules/profile/domain/password-reset";
import { updatePassword } from "@/modules/profile/server/password-reset-actions";

export function NewPasswordForm({ email }: { email: string }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [state, action, pending] = useActionState(updatePassword, undefined);
  const blocked = passwordIssues(password, email).length > 0 || confirmation.length === 0;

  return (
    <Card className="relative w-full max-w-md overflow-hidden rounded-[28px] border-2 border-revio-lilac-line bg-white/90 shadow-[0_30px_60px_-34px_rgb(51_42_143/0.7)] backdrop-blur-xl dark:border-white/15 dark:bg-[#1a1530]/90">
      <CardHeader>
        <CardTitle className="font-heading text-2xl font-black">Nouveau mot de passe</CardTitle>
        <CardDescription>
          Pour le compte {email}. Après l&apos;enregistrement, tu te reconnectes avec le nouveau mot de passe.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <PasswordField
            id="password"
            label="Nouveau mot de passe"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            rulesFor={{ email }}
          />
          <PasswordField
            id="confirmation"
            label="Confirme-le"
            autoComplete="new-password"
            value={confirmation}
            onChange={setConfirmation}
          />
          {state?.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}{" "}
              <Link href={FORGOT_PASSWORD_PATH} className="underline underline-offset-4">
                Demander un nouveau lien
              </Link>
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending || blocked}>
            {pending ? "Un instant…" : "Enregistrer le mot de passe"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
