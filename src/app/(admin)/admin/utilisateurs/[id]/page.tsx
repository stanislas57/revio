import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { formatDateTime, nf, Section, SimpleTable, StatGrid } from "@/modules/admin/components/admin-ui";
import { XpForm } from "@/modules/admin/components/xp-form";
import { pageLabel } from "@/modules/admin/domain/page-path";
import { countPages, formatStudyTime, lastActivity, xpReasonLabel } from "@/modules/admin/domain/stats";
import {
  loadRecentActivity,
  loadUserPageViews,
  loadUserStats,
  loadXpAdjustments,
  requireAdmin,
} from "@/modules/admin/server/queries";
import { levelProgress } from "@/modules/gamification/domain/levels";

export const metadata: Metadata = { title: "Utilisateur" };

export default async function AdminUserPage({ params }: PageProps<"/admin/utilisateurs/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [users, views, activity, corrections] = await Promise.all([
    loadUserStats(),
    loadUserPageViews(id, 500),
    loadRecentActivity(200),
    loadXpAdjustments(id),
  ]);
  const user = users.find((u) => u.id === id);
  if (!user) notFound();
  const level = levelProgress(user.total_xp);
  const pages = countPages(views);
  const mine = activity.filter((a) => a.user_id === id).slice(0, 20);

  return (
    <>
      <Link
        href="/admin/utilisateurs"
        className="text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        ← Tous les utilisateurs
      </Link>
      <PageHeader
        title={user.username ? `@${user.username}` : (user.email ?? "Compte")}
        description={`${user.display_name || "Sans nom affiché"} · ${user.email ?? "—"} · inscrit le ${formatDateTime(user.created_at)}`}
      />

      <StatGrid
        items={[
          {
            label: "Niveau",
            value: `${level.current.number} · ${level.current.name}`,
            hint:
              level.xpUntilNextLevel !== null
                ? `${nf.format(level.xpUntilNextLevel)} XP avant le suivant`
                : "niveau maximum",
          },
          { label: "XP", value: nf.format(user.total_xp) },
          { label: "Série", value: `${user.current_streak} j`, hint: `record ${user.record_streak} j` },
          {
            label: "Révision",
            value: formatStudyTime(user.total_study_seconds),
            hint: `${user.completed_sessions} séances`,
          },
          { label: "Pages vues (30 j)", value: nf.format(user.views_30d) },
          { label: "Dernière page vue", value: formatDateTime(user.last_seen_at) },
          { label: "Dernière connexion", value: formatDateTime(user.last_sign_in_at) },
          { label: "Dernière activité", value: formatDateTime(lastActivity(user)) },
        ]}
      />

      <Section title="Modifier l'XP">
        <XpForm userId={user.id} />
        <SimpleTable
          caption="Modifications d'XP faites depuis la console"
          headers={["Quand", "Écart", "Total", "Motif", "Par"]}
          rows={corrections.map((c) => [
            formatDateTime(c.created_at),
            `${c.amount > 0 ? "+" : ""}${nf.format(c.amount)}`,
            `${nf.format(c.total_before)} → ${nf.format(c.total_after)}`,
            c.note || "—",
            c.admin_username ? `@${c.admin_username}` : "—",
          ])}
          empty="Aucune modification pour ce compte."
        />
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section title="Pages les plus visitées">
          <SimpleTable
            caption={`Pages les plus vues sur les ${views.length} dernières vues`}
            headers={["Page", "Vues"]}
            rows={pages.slice(0, 15).map((p) => [pageLabel(p.path), p.views])}
            empty="Aucune page vue enregistrée pour ce compte."
          />
        </Section>
        <Section title="Dernières pages">
          <SimpleTable
            caption="Dernières pages vues"
            headers={["Page", "Quand"]}
            rows={views.slice(0, 15).map((v) => [pageLabel(v.path), formatDateTime(v.viewed_at)])}
            empty="Aucune page vue enregistrée pour ce compte."
          />
        </Section>
      </div>

      <Section title="Activité récente">
        <SimpleTable
          caption="Dernières actions de ce compte"
          headers={["Action", "Quand"]}
          rows={mine.map((a) => [
            a.kind === "signup"
              ? "Inscription"
              : a.kind === "session"
                ? `Séance terminée (${a.minutes ?? 0} min)`
                : `${(a.xp ?? 0) > 0 ? "+" : ""}${a.xp ?? 0} XP · ${xpReasonLabel(a.reason)}`,
            formatDateTime(a.occurred_at),
          ])}
          empty="Pas d'activité parmi les 200 derniers événements du site."
        />
      </Section>
    </>
  );
}
