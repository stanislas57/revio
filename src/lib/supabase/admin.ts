import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";

/**
 * Supabase client with the SECRET key (D-112): it bypasses RLS. Server only, never in a page or a client component,
 * and used by one place only: the scheduled school sync (`/api/cron/school-sync`), which filters every request by
 * user_id. Null when the key is not set (the default: then the scheduled sync is off).
 */
export function createSecretClient(): SupabaseClient | null {
  const env = getPublicEnv();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!env || !key || key.startsWith("sb_publishable_")) return null;
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
