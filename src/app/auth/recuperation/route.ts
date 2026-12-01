import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { FORGOT_PASSWORD_PATH, NEW_PASSWORD_PATH } from "@/modules/profile/domain/password-reset";
import { setRecoveryMarker } from "@/modules/profile/server/recovery-cookies";

/**
 * Target of the reset e-mail link: exchanges the one-time code (PKCE, so same browser as the request) for a
 * session. Both destinations are fixed: nothing in the URL chooses where to go. They are relative, so the browser stays
 * on the host that holds its cookies.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    // supabase-js remembers which kind of request created the code: only a reset opens the password screen.
    const kind = (data as { redirectType?: string | null } | null)?.redirectType;
    if (!error && data.user && kind === "recovery") {
      setRecoveryMarker(await cookies(), data.user.id);
      redirect(NEW_PASSWORD_PATH);
    }
  }
  redirect(`${FORGOT_PASSWORD_PATH}?erreur=lien`);
}
