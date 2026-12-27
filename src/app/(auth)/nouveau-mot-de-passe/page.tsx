import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { FORGOT_PASSWORD_PATH } from "@/modules/profile/domain/password-reset";
import { hasRecoveryMarker } from "@/modules/profile/server/recovery-cookies";
import { AuthShell } from "@/modules/landing/components/auth-shell";
import { NewPasswordForm } from "./new-password-form";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default async function NewPasswordPage() {
  const { user } = await requireUser();
  // Only right after a reset link: otherwise this screen would change a password without asking the current one.
  if (!hasRecoveryMarker(await cookies(), user.id)) redirect(FORGOT_PASSWORD_PATH);

  return (
    <AuthShell showcase={false}>
      <NewPasswordForm email={user.email ?? ""} />
    </AuthShell>
  );
}
