"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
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
    <Card className="relative w-full max-w-md overflow-hidden rounded-[28px] border-2 border-revio-lilac-line bg-white/90 shadow-[0_30px_60px_-34px_rgb(51_42_143/0.7)] backdrop-blur-xl dark:border-white/15 dark:bg-[#1a1530]/90">
      {/* The app's gradient on the edge of the card. */}
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#7b2ff7,#c0157a,#2f5bd8,#c6f432)]"
      />
      <CardHeader className="pt-2">
        <span
          aria-hidden
          key={mode}
          className="landing-grow mb-1 grid size-14 place-items-center rounded-2xl bg-[linear-gradient(160deg,#7b2ff7,#5b1bc4)] text-3xl shadow-[0_10px_20px_-10px_rgb(123_47_247/0.9)]"
        >
          {isSignIn ? "👋" : "🌱"}
        </span>
        <h1 className="font-heading text-3xl leading-tight font-black">
          {isSignIn ? "Connexion" : "Créer un compte"}
        </h1>
        <CardDescription className="text-revio-text-readable dark:text-[#cfc6e6]">
          {isSignIn
            ? "Content de te revoir ! Avec ton adresse e-mail et un mot de passe."
            : "Avec ton adresse e-mail et un mot de passe. Ta forêt t'attend."}
        </CardDescription>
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
              className="h-12 rounded-xl border-2 border-revio-lilac-line bg-white text-base focus-visible:border-revio-primary dark:border-white/15 dark:bg-white/5"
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
          <Button
            type="submit"
            className="landing-shine relative h-13 w-full overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#7b2ff7,#a322d0_55%,#c0157a)] font-heading text-base font-bold text-white shadow-[0_14px_30px_-14px_rgb(123_47_247/0.9)] transition-transform hover:-translate-y-0.5 hover:bg-[linear-gradient(135deg,#7b2ff7,#a322d0_55%,#c0157a)] active:scale-[0.98] motion-reduce:transition-none"
            disabled={pending || signUpBlocked}
          >
            {pending ? "Patiente…" : isSignIn ? "Se connecter" : "Créer mon compte"}
          </Button>
        </form>
        <button
          type="button"
          onClick={() => setMode(isSignIn ? "signup" : "signin")}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-revio-primary-light px-3 text-center text-sm font-semibold text-revio-primary-hover transition-colors outline-none hover:bg-[#ede4ff] focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
        >
          {isSignIn ? "Pas encore de compte ? Inscris-toi" : "Déjà un compte ? Connecte-toi"}
        </button>
      </CardContent>
    </Card>
  );
}
