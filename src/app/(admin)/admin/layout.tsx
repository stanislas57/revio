import { HOME_PATH } from "@/lib/routes";
import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { requireAdmin } from "@/modules/admin/server/queries";

export const metadata: Metadata = {
  title: { default: "Console", template: "%s · Console Revio" },
  robots: { index: false, follow: false },
};

/**
 * The founders' console. Signed-out visitors go to the login page; signed-in accounts that are not in
 * `public.app_admins` get a 404. Each page checks again (the layout alone is not a security boundary).
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { user } = await requireAdmin();
  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="font-semibold">Console Revio</span>
            <span className="text-sm text-muted-foreground">{user.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={HOME_PATH}
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              Retour à l&apos;app
            </Link>
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2">
          <AdminNav />
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6">{children}</main>
    </div>
  );
}
