import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AccountDirectory } from "@/modules/profile/components/account-directory";
import { loadAccountDirectory } from "@/modules/profile/server/account-directory";

export const metadata: Metadata = {
  title: "Répertoire des comptes",
  robots: { index: false, follow: false },
};

/** Founders only (public.app_admins): every other user gets a 404. */
export default async function AccountDirectoryPage() {
  const accounts = await loadAccountDirectory();
  return (
    <>
      <PageHeader title="Répertoire des comptes" description="Réservé aux fondateurs" />
      <AccountDirectory accounts={accounts} />
    </>
  );
}
