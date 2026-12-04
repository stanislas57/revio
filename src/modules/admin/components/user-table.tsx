"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { levelProgress } from "@/modules/gamification/domain/levels";
import { formatStudyTime, lastActivity } from "../domain/stats";
import type { AdminUserStats } from "../server/queries";
import { formatDateTime, nf } from "./admin-ui";

type SortKey = "xp" | "activity" | "study" | "signup";
const SORTS: Record<SortKey, { label: string; compare: (a: AdminUserStats, b: AdminUserStats) => number }> = {
  xp: { label: "XP", compare: (a, b) => b.total_xp - a.total_xp },
  activity: {
    label: "Dernière activité",
    compare: (a, b) => Date.parse(lastActivity(b) ?? "0") - Date.parse(lastActivity(a) ?? "0"),
  },
  study: { label: "Temps de révision", compare: (a, b) => b.total_study_seconds - a.total_study_seconds },
  signup: { label: "Inscription", compare: (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) },
};

export function UserTable({ users }: { users: readonly AdminUserStats[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("xp");
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => !q || [u.email, u.username, u.display_name].some((v) => v?.toLowerCase().includes(q)))
      .toSorted(SORTS[sort].compare);
  }, [users, query, sort]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-sm space-y-2">
          <Label htmlFor="user-search">Rechercher</Label>
          <Input
            id="user-search"
            type="search"
            placeholder="E-mail, pseudo, nom…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="user-sort">Trier par</Label>
          <NativeSelect id="user-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            {(Object.keys(SORTS) as SortKey[]).map((k) => (
              <option key={k} value={k}>
                {SORTS[k].label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[60rem] text-left text-sm">
          <caption className="sr-only">Utilisateurs ({visible.length})</caption>
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              {[
                "Utilisateur",
                "Niveau",
                "XP",
                "Série",
                "Révision",
                "Séances",
                "Pages (30 j)",
                "Dernière activité",
              ].map((h, i) => (
                <th key={h} scope="col" className={`px-3 py-2 font-medium ${i > 0 ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((u) => {
              const level = levelProgress(u.total_xp);
              return (
                <tr key={u.id} className="border-t">
                  <td className="px-3 py-2">
                    <Link
                      href={`/admin/utilisateurs/${u.id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {u.username ? `@${u.username}` : (u.email ?? "Sans pseudo")}
                    </Link>{" "}
                    {u.is_admin && <Badge variant="secondary">Admin</Badge>}
                    <div className="text-xs break-all text-muted-foreground">
                      {u.display_name || "—"} · {u.email ?? "—"}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    {level.current.number} · {level.current.name}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{nf.format(u.total_xp)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {u.current_streak} j{" "}
                    <span className="text-muted-foreground">(record {u.record_streak})</span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatStudyTime(u.total_study_seconds)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{u.completed_sessions}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{u.views_30d}</td>
                  <td className="px-3 py-2 text-right">{formatDateTime(lastActivity(u))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!visible.length && <p className="text-sm text-muted-foreground">Aucun utilisateur ne correspond.</p>}
    </div>
  );
}
