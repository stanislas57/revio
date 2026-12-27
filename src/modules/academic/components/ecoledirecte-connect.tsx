"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { answerEcoleDirecte, connectEcoleDirecte } from "../server/ecoledirecte-actions";

type Question = { question: string; choices: { label: string; value: string }[]; pending: string };

const done = (created: number | undefined) =>
  toast.success(
    created === undefined
      ? "École Directe est connecté. La lecture des notes a échoué, réessaie avec « Synchroniser »."
      : created > 0
        ? `École Directe est connecté : ${created} note${created > 1 ? "s" : ""} récupérée${created > 1 ? "s" : ""}.`
        : "École Directe est connecté.",
  );

/**
 * Links one's École Directe account (D-111): identifier and password, then École Directe's security question if it
 * asks one. The password is sent once to the Revio server, which keeps it encrypted to read the grades again.
 */
export function EcoleDirecteConnect() {
  const [identifiant, setIdentifiant] = useState("");
  const [motdepasse, setMotdepasse] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const idId = useId();
  const pwId = useId();
  const qId = useId();

  const connect = () =>
    startTransition(async () => {
      const res = await connectEcoleDirecte({ identifiant, motdepasse });
      if (!res.ok) return void toast.error(res.error.message);
      if (res.data.state === "question") {
        setQuestion(res.data);
        setChoice(null);
        return;
      }
      done(res.data.sync?.created);
    });
  const answer = () =>
    startTransition(async () => {
      if (!question || !choice) return;
      const res = await answerEcoleDirecte({ identifiant, motdepasse, pending: question.pending, choice });
      if (!res.ok) {
        toast.error(res.error.message);
        if (/expiré|refusée/.test(res.error.message)) setQuestion(null);
        return;
      }
      if (res.data.state === "connected") done(res.data.sync?.created);
    });

  return (
    <section
      aria-labelledby="ed-connect-title"
      className="space-y-5 [border-radius:32px_26px_36px_28px] border-2 border-[#d9ceff] bg-card p-5 sm:p-6 dark:border-white/15"
    >
      <h2 id="ed-connect-title" className="font-heading text-2xl font-black">
        Connecter École Directe
      </h2>

      {!question ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            connect();
          }}
        >
          <div className="space-y-1.5">
            <label htmlFor={idId} className="block font-heading font-bold">
              Identifiant École Directe
            </label>
            <Input
              id={idId}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={100}
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
              className="h-12"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={pwId} className="block font-heading font-bold">
              Mot de passe
            </label>
            <Input
              id={pwId}
              type="password"
              autoComplete="current-password"
              maxLength={200}
              value={motdepasse}
              onChange={(e) => setMotdepasse(e.target.value)}
              className="h-12"
            />
            <p className="text-sm text-revio-text-readable">
              Ce sont tes identifiants d&apos;élève. Revio garde ton mot de passe chiffré pour relire tes
              notes, et l&apos;efface dès que tu déconnectes.
            </p>
          </div>
          <Button
            type="submit"
            className="min-h-12 w-full rounded-full bg-revio-lime font-heading text-base font-bold text-revio-midnight hover:bg-revio-lime/90"
            disabled={!identifiant.trim() || !motdepasse || pending}
          >
            {pending ? "Connexion à École Directe…" : "Connecter École Directe"}
          </Button>
        </form>
      ) : (
        <fieldset className="space-y-3" aria-describedby={qId}>
          <legend className="font-heading text-base font-bold">
            Question de sécurité d&apos;École Directe
          </legend>
          <p id={qId} className="text-sm">
            {question.question}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {question.choices.map((c) => (
              <Button
                key={c.value}
                type="button"
                variant="outline"
                aria-pressed={choice === c.value}
                onClick={() => setChoice(c.value)}
                className="aria-pressed:border-revio-violet min-h-12 rounded-2xl border-2 font-semibold aria-pressed:bg-[#efe9ff] aria-pressed:text-[#3b1291] dark:aria-pressed:bg-white/15 dark:aria-pressed:text-white"
              >
                {c.label}
              </Button>
            ))}
          </div>
          <Button
            type="button"
            onClick={answer}
            disabled={!choice || pending}
            className="min-h-12 w-full rounded-full bg-revio-lime font-heading text-base font-bold text-revio-midnight hover:bg-revio-lime/90"
          >
            {pending ? "Vérification…" : "Valider ma réponse"}
          </Button>
          <p className="text-sm text-revio-text-readable">
            École Directe la pose une seule fois : Revio garde ta réponse (chiffrée) pour ne plus te la
            demander.
          </p>
        </fieldset>
      )}
    </section>
  );
}
