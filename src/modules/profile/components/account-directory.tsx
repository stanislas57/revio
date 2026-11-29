"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { matchesQuery, summarize } from "../domain/account-directory";
import { STUDY_LEVEL_LABELS, type StudyLevel } from "../domain/education";
import type { DirectoryAccount } from "../server/account-directory";

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : "Jamais");
const levelLabel = (level: string | null) =>
  level && level in STUDY_LEVEL_LABELS ? STUDY_LEVEL_LABELS[level as StudyLevel].label : "—";

export function AccountDirectory({ accounts }: { accounts: DirectoryAccount[] }) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => accounts.filter((a) => matchesQuery(a, query)), [accounts, query]);
  const summary = summarize(accounts, new Date());

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-3 text-sm">
        {[
          ["Comptes", summary.total],
          ["Connectés sur 7 jours", summary.activeLast7Days],
          ["Jamais connectés", summary.neverSignedIn],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border p-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="max-w-sm space-y-2">
        <Label htmlFor="account-search">Rechercher</Label>
        <Input
          id="account-search"
          type="search"
          placeholder="E-mail, pseudo, nom, établissement…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <caption className="sr-only">Comptes enregistrés ({visible.length})</caption>
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              {[
                "E-mail",
                "Pseudo",
                "Nom affiché",
                "Établissement",
                "Niveau",
                "Inscrit le",
                "Dernière connexion",
                "E-mail confirmé",
              ].map((h) => (
                <th key={h} scope="col" className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((a) => (
              <tr key={a.id} className="border-t">
                <td className="px-3 py-2 break-all">
                  {a.email ?? "—"} {a.is_admin && <Badge variant="secondary">Admin</Badge>}
                </td>
                <td className="px-3 py-2">{a.username ? `@${a.username}` : "—"}</td>
                <td className="px-3 py-2">{a.display_name || "—"}</td>
                <td className="px-3 py-2">{a.school_name ?? "—"}</td>
                <td className="px-3 py-2">{levelLabel(a.study_level)}</td>
                <td className="px-3 py-2 whitespace-nowrap tabular-nums">{formatDate(a.created_at)}</td>
                <td className="px-3 py-2 whitespace-nowrap tabular-nums">{formatDate(a.last_sign_in_at)}</td>
                <td className="px-3 py-2">{a.email_confirmed_at ? "Oui" : "Non"}</td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-muted-foreground">
                  Aucun compte ne correspond.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Les mots de passe ne sont jamais visibles : Supabase n&apos;en garde qu&apos;une empreinte chiffrée.
        Les notes, matières et le genre ne figurent pas ici. Utilisateurs potentiellement mineurs : ne pas
        exporter ni partager cette liste.
      </p>
    </div>
  );
}
