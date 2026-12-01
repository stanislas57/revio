"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordField } from "@/modules/profile/components/password-field";
import { passwordIssues } from "@/modules/profile/domain/password-policy";
import { FORGOT_PASSWORD_PATH } from "@/modules/profile/domain/password-reset";
import { signIn, signUp } from "@/modules/profile/server/auth-actions";

export function AuthForm({
  next,
  initialMode = "signin",
  resetEnabled,
}: {
  next?: string;
  initialMode?: "signin" | "signup";
  resetEnabled: boolean;
}) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signInState, signInAction, signInPending] = useActionState(signIn, undefined);
  const [signUpState, signUpAction, signUpPending] = useActionState(signUp, undefined);
  const isSignIn = mode === "signin";
  const state = isSignIn ? signInState : signUpState;
  const pending = isSignIn ? signInPending : signUpPending;
  const signUpBlocked = !isSignIn && passwordIssues(password, email).length > 0;

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{isSignIn ? "Connexion" : "Créer un compte"}</CardTitle>
        <CardDescription>Avec ton adresse e-mail et un mot de passe.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={isSignIn ? signInAction : signUpAction} className="space-y-4">
          <input type="hidden" name="suite" value={next ?? ""} />
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <PasswordField
            id="password"
            label="Mot de passe"
            autoComplete={isSignIn ? "current-password" : "new-password"}
            value={password}
            onChange={setPassword}
            rulesFor={isSignIn ? undefined : { email }}
          />
          {isSignIn && resetEnabled && (
            <p className="text-right text-sm">
              <Link
                href={FORGOT_PASSWORD_PATH}
                className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                Mot de passe oublié ?
              </Link>
            </p>
          )}
          {state?.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          {state?.info && (
            <p role="status" className="text-sm">
              {state.info}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending || signUpBlocked}>
            {pending ? "Patiente…" : isSignIn ? "Se connecter" : "Créer mon compte"}
          </Button>
        </form>
        <button
          type="button"
          onClick={() => setMode(isSignIn ? "signup" : "signin")}
          className="mt-4 w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {isSignIn ? "Pas encore de compte ? Inscris-toi" : "Déjà un compte ? Connecte-toi"}
        </button>
      </CardContent>
    </Card>
  );
}
