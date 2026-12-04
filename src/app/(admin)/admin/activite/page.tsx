import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { formatDateTime, SimpleTable } from "@/modules/admin/components/admin-ui";
import { xpReasonLabel } from "@/modules/admin/domain/stats";
import { loadRecentActivity, requireAdmin } from "@/modules/admin/server/queries";

export const metadata: Metadata = { title: "Activité" };

export default async function AdminActivityPage() {
  await requireAdmin();
  const activity = await loadRecentActivity(100);
  return (
    <>
      <PageHeader title="Activité" description="Les 100 derniers événements du site" />
      <SimpleTable
        caption="Derniers événements : inscriptions, séances terminées, XP gagnée"
        headers={["Utilisateur", "Événement", "Quand"]}
        rows={activity.map((a, i) => [
          <Link
            key={i}
            href={`/admin/utilisateurs/${a.user_id}`}
            className="underline-offset-4 hover:underline"
          >
            {a.username ? `@${a.username}` : "Sans pseudo"}
          </Link>,
          a.kind === "signup"
            ? "Inscription"
            : a.kind === "session"
              ? `Séance terminée · ${a.minutes ?? 0} min`
              : `${(a.xp ?? 0) > 0 ? "+" : ""}${a.xp ?? 0} XP · ${xpReasonLabel(a.reason)}`,
          formatDateTime(a.occurred_at),
        ])}
        empty="Aucun événement pour l'instant."
      />
    </>
  );
}
