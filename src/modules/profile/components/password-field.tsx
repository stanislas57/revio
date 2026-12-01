"use client";

import { Check, Eye, EyeOff, X } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_RULES, passwordIssues } from "../domain/password-policy";

type Props = {
  /** Used as the input's id and form field name. */
  id: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  value: string;
  onChange: (value: string) => void;
  /** Shows the password policy checklist (new passwords only). */
  rulesFor?: { email: string };
};

/** Password input with a show/hide button and, for a new password, the live policy checklist. */
export function PasswordField({ id, label, autoComplete, value, onChange, rulesFor }: Props) {
  const [visible, setVisible] = useState(false);
  const rulesId = `${id}-rules`;
  const ruleLabels = new Set(PASSWORD_RULES.map((r) => r.label));
  // Extra issues (common password, e-mail inside…) only once the basic rules pass, to keep the list calm.
  const extraIssues = rulesFor
    ? passwordIssues(value, rulesFor.email).filter((issue) => !ruleLabels.has(issue))
    : [];

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={rulesFor ? rulesId : undefined}
          className="pr-10"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Masquer la saisie" : "Afficher la saisie"}
          aria-controls={id}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
        >
          {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>
      {rulesFor && (
        <ul id={rulesId} className="space-y-1 text-xs">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(value);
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
          {value.length > 0 &&
            extraIssues.map((issue) => (
              <li key={issue} className="flex items-center gap-1.5 text-destructive">
                <X className="size-3.5" aria-hidden />
                {issue}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
