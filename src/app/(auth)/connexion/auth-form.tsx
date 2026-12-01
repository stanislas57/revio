"use client";

import { Check, Eye, EyeOff, X } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_RULES, passwordIssues } from "@/modules/profile/domain/password-policy";
import { signIn, signUp } from "@/modules/profile/server/auth-actions";

export function AuthForm({
  next,
  initialMode = "signin",
}: {
  next?: string;
  initialMode?: "signin" | "signup";
}) {
  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signInState, signInAction, signInPending] = useActionState(signIn, undefined);
  const [signUpState, signUpAction, signUpPending] = useActionState(signUp, undefined);
  const isSignIn = mode === "signin";
  const state = isSignIn ? signInState : signUpState;
  const pending = isSignIn ? signInPending : signUpPending;
  const ruleLabels = new Set(PASSWORD_RULES.map((r) => r.label));
  // Extra issues (common password, e-mail inside…) only once the basic rules pass, to keep the list calm.
  const extraIssues = passwordIssues(password, email).filter((issue) => !ruleLabels.has(issue));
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
          <div className="space-y-2">
            <Label htmlFor="password">Mot de passe</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignIn ? "current-password" : "new-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby={isSignIn ? undefined : "password-rules"}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Masquer la saisie" : "Afficher la saisie"}
                aria-controls="password"
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden />
                ) : (
                  <Eye className="size-4" aria-hidden />
                )}
              </button>
            </div>
            {!isSignIn && (
              <ul id="password-rules" className="space-y-1 text-xs">
                {PASSWORD_RULES.map((rule) => {
                  const met = rule.test(password);
                  return (
                    <li
                      key={rule.id}
                      className={`flex items-center gap-1.5 ${met ? "text-foreground" : "text-muted-foreground"}`}
                    >
                      {met ? (
                        <Check className="size-3.5 text-green-600" aria-hidden />
                      ) : (
                        <X className="size-3.5" aria-hidden />
                      )}
                      {rule.label}
                      <span className="sr-only">{met ? " : respecté" : " : manquant"}</span>
                    </li>
                  );
                })}
                {password.length > 0 &&
                  extraIssues.map((issue) => (
                    <li key={issue} className="flex items-center gap-1.5 text-destructive">
                      <X className="size-3.5" aria-hidden />
                      {issue}
                    </li>
                  ))}
              </ul>
            )}
          </div>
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
