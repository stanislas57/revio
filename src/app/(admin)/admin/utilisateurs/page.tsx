import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { UserTable } from "@/modules/admin/components/user-table";
import { loadUserStats, requireAdmin } from "@/modules/admin/server/queries";

export const metadata: Metadata = { title: "Utilisateurs" };

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = await loadUserStats();
  return (
    <>
      <PageHeader
        title="Utilisateurs"
        description={`${users.length} comptes · niveau, XP, série, activité`}
      />
      <UserTable users={users} />
      <p className="text-xs text-muted-foreground">
        Niveaux et XP selon la convention Revio. Les notes, matières et le genre ne sont jamais affichés ici.
      </p>
    </>
  );
}
