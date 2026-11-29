import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";

const accountSchema = z.object({
  id: z.uuid(),
  email: z.string().nullable(),
  created_at: z.string(),
  last_sign_in_at: z.string().nullable(),
  email_confirmed_at: z.string().nullable(),
  username: z.string().nullable(),
  display_name: z.string().nullable(),
  school_name: z.string().nullable(),
  study_level: z.string().nullable(),
  is_admin: z.boolean(),
});

export type DirectoryAccount = z.infer<typeof accountSchema>;

/**
 * Every registered account, for the founders only (rows in `public.app_admins`).
 * Non-admins get a 404, so the page's existence is not revealed. The database
 * function refuses non-admins too: this check is only for a clean response.
 */
export async function loadAccountDirectory(): Promise<DirectoryAccount[]> {
  const { supabase } = await requireUser();
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_app_admin");
  if (adminError || isAdmin !== true) notFound();

  const { data, error } = await supabase.rpc("admin_list_accounts");
  if (error) throw new Error(`admin_list_accounts failed: ${error.code ?? "unknown"}`);
  return z.array(accountSchema).parse(data);
}
