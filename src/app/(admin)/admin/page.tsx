import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { formatDateTime, nf, Section, SimpleTable, StatGrid } from "@/modules/admin/components/admin-ui";
import { TrafficChart } from "@/modules/admin/components/traffic-chart";
import { pageLabel } from "@/modules/admin/domain/page-path";
import {
  formatStudyTime,
  lastActivity,
  summarizeMembers,
  summarizeTraffic,
} from "@/modules/admin/domain/stats";
import { loadTopPages, loadTraffic, loadUserStats, requireAdmin } from "@/modules/admin/server/queries";
import { levelProgress } from "@/modules/gamification/domain/levels";

export const metadata: Metadata = { title: "Vue d'ensemble" };

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [traffic, pages, users] = await Promise.all([loadTraffic(30), loadTopPages(30, 5), loadUserStats()]);
  const summary = summarizeTraffic(traffic);
  const members = users.filter((u) => !u.is_admin);
  const { activeWeek, newWeek, totalXp, studySeconds, completedSessions } = summarizeMembers(
    members,
    new Date(),
  );
  const top = members.slice(0, 5);

  return (
    <>
      <PageHeader title="Vue d'ensemble" description="30 derniers jours · fondateurs exclus" />

      <StatGrid
        items={[
          { label: "Comptes", value: nf.format(members.length), hint: `+${newWeek} sur 7 jours` },
          { label: "Actifs sur 7 jours", value: nf.format(activeWeek), hint: "page vue ou connexion" },
          {
            label: "Pages vues",
            value: nf.format(summary.views),
            hint: `${nf.format(summary.visitorViews)} par des visiteurs`,
          },
          {
            label: "Membres actifs / jour",
            value: summary.averageDailyMembers.toLocaleString("fr-FR"),
            hint: "moyenne",
          },
          { label: "XP distribuée", value: nf.format(totalXp), hint: "depuis le début" },
          { label: "Temps de révision", value: formatStudyTime(studySeconds), hint: "depuis le début" },
          {
            label: "Séances terminées",
            value: nf.format(completedSessions),
          },
          {
            label: "Jour le plus chargé",
            value: summary.busiestDay ? nf.format(summary.busiestDay.views) : "—",
            hint: summary.busiestDay
              ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(
                  new Date(`${summary.busiestDay.day}T00:00:00Z`),
                )
              : undefined,
          },
        ]}
      />

      <TrafficChart days={traffic} />

      <div className="grid gap-8 lg:grid-cols-2">
        <Section
          title="Pages les plus vues"
          action={
            <Link href="/admin/audience" className="text-sm underline-offset-4 hover:underline">
              Tout voir
            </Link>
          }
        >
          <SimpleTable
            caption="Pages les plus vues sur 30 jours"
            headers={["Page", "Vues", "Membres"]}
            rows={pages.map((p) => [pageLabel(p.path), nf.format(p.views), p.members])}
            empty="Aucune page vue enregistrée pour l'instant."
          />
        </Section>
        <Section
          title="Meilleurs niveaux"
          action={
            <Link href="/admin/utilisateurs" className="text-sm underline-offset-4 hover:underline">
              Tout voir
            </Link>
          }
        >
          <SimpleTable
            caption="Les cinq comptes avec le plus d'XP"
            headers={["Utilisateur", "Niveau", "XP", "Dernière activité"]}
            rows={top.map((u) => [
              <Link
                key={u.id}
                href={`/admin/utilisateurs/${u.id}`}
                className="underline-offset-4 hover:underline"
              >
                {u.username ? `@${u.username}` : (u.email ?? "—")}
              </Link>,
              levelProgress(u.total_xp).current.name,
              nf.format(u.total_xp),
              formatDateTime(lastActivity(u)),
            ])}
            empty="Aucun compte pour l'instant."
          />
        </Section>
      </div>

      <p className="text-xs text-muted-foreground">
        Les pages vues sont comptées depuis la mise en ligne de la console : il n&apos;y a pas de chiffres
        avant. Les niveaux suivent la convention Revio (pas une règle officielle).
      </p>
    </>
  );
}
