import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { nf, PeriodPicker, Section, SimpleTable, StatGrid } from "@/modules/admin/components/admin-ui";
import { TrafficChart } from "@/modules/admin/components/traffic-chart";
import { pageLabel } from "@/modules/admin/domain/page-path";
import { parsePeriod, summarizeTraffic } from "@/modules/admin/domain/stats";
import { loadTopPages, loadTraffic, requireAdmin } from "@/modules/admin/server/queries";

export const metadata: Metadata = { title: "Audience" };

export default async function AdminAudiencePage({ searchParams }: PageProps<"/admin/audience">) {
  await requireAdmin();
  const days = parsePeriod((await searchParams).jours);
  const [traffic, pages] = await Promise.all([loadTraffic(days), loadTopPages(days, 50)]);
  const summary = summarizeTraffic(traffic);
  const share = (n: number) => (summary.views ? `${Math.round((n / summary.views) * 100)} %` : "—");

  return (
    <>
      <PageHeader
        title="Audience"
        description={`${days} derniers jours · fondateurs exclus`}
        actions={<PeriodPicker basePath="/admin/audience" current={days} />}
      />

      <StatGrid
        items={[
          { label: "Pages vues", value: nf.format(summary.views) },
          {
            label: "Par des membres",
            value: nf.format(summary.memberViews),
            hint: share(summary.memberViews),
          },
          {
            label: "Par des visiteurs",
            value: nf.format(summary.visitorViews),
            hint: share(summary.visitorViews),
          },
          {
            label: "Membres actifs / jour",
            value: summary.averageDailyMembers.toLocaleString("fr-FR"),
            hint: "moyenne",
          },
        ]}
      />

      <TrafficChart days={traffic} />

      <Section title="Où vont les utilisateurs">
        <SimpleTable
          caption={`Pages les plus vues sur ${days} jours`}
          headers={["Page", "Chemin", "Vues", "Part", "Par des membres", "Membres différents"]}
          rows={pages.map((p) => [
            pageLabel(p.path),
            <code key={p.path} className="text-xs">
              {p.path}
            </code>,
            nf.format(p.views),
            share(p.views),
            nf.format(p.member_views),
            p.members,
          ])}
          empty="Aucune page vue enregistrée sur cette période."
        />
      </Section>

      <p className="text-xs text-muted-foreground">
        Une vue = une page affichée. Les visiteurs non connectés ne sont pas suivis d&apos;une page à
        l&apos;autre (aucun cookie) : on ne peut pas compter de visiteurs uniques. Les identifiants dans les
        adresses sont masqués (<code>:id</code>, <code>:code</code>). Données gardées 13 mois.
      </p>
    </>
  );
}
