"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/modules/profile/server/password-reset-actions";

export function ResetRequestForm() {
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);

  return (
    <Card className="relative w-full max-w-md overflow-hidden rounded-[28px] border-2 border-revio-lilac-line bg-white/90 shadow-[0_30px_60px_-34px_rgb(51_42_143/0.7)] backdrop-blur-xl dark:border-white/15 dark:bg-[#1a1530]/90">
      <CardHeader>
        <CardTitle className="font-heading text-2xl font-black">Mot de passe oublié</CardTitle>
        <CardDescription>Saisis ton adresse e-mail pour recevoir un lien.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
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
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Envoi…" : "Recevoir le lien"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
