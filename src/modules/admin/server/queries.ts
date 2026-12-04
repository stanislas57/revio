import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { Period } from "../domain/stats";

/**
 * The signed-in founder (a row in `public.app_admins`), or a 404 for everyone else so the console's existence
 * is not revealed. The database functions refuse non-admins too: this check is only for a clean response.
 */
export async function requireAdmin() {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.rpc("is_app_admin");
  if (error || data !== true) notFound();
  return { supabase, user };
}

const int = z.number().int();

const trafficSchema = z.array(
  z.object({
    day: z.string(),
    views: int,
    member_views: int,
    visitor_views: int,
    active_members: int,
  }),
);

const topPagesSchema = z.array(z.object({ path: z.string(), views: int, member_views: int, members: int }));

const userStatsSchema = z.array(
  z.object({
    id: z.uuid(),
    email: z.string().nullable(),
    username: z.string().nullable(),
    display_name: z.string().nullable(),
    created_at: z.string(),
    last_sign_in_at: z.string().nullable(),
    total_xp: int,
    current_streak: int,
    record_streak: int,
    // bigint arrives as a number (or a string from some drivers).
    total_study_seconds: z.coerce.number(),
    completed_sessions: int,
    last_seen_at: z.string().nullable(),
    views_30d: int,
    is_admin: z.boolean(),
  }),
);

const activitySchema = z.array(
  z.object({
    occurred_at: z.string(),
    kind: z.enum(["signup", "session", "xp"]),
    user_id: z.uuid(),
    username: z.string().nullable(),
    minutes: int.nullable(),
    xp: int.nullable(),
    reason: z.string().nullable(),
  }),
);

const userPagesSchema = z.array(z.object({ path: z.string(), viewed_at: z.string() }));

const adjustmentsSchema = z.array(
  z.object({
    created_at: z.string(),
    amount: int,
    total_before: int,
    total_after: int,
    note: z.string(),
    admin_username: z.string().nullable(),
  }),
);

export type AdminTrafficDay = z.infer<typeof trafficSchema>[number];
export type AdminTopPage = z.infer<typeof topPagesSchema>[number];
export type AdminUserStats = z.infer<typeof userStatsSchema>[number];
export type AdminActivity = z.infer<typeof activitySchema>[number];
export type AdminUserPageView = z.infer<typeof userPagesSchema>[number];

function failed(name: string, code: string | undefined): never {
  throw new Error(`${name} failed: ${code ?? "unknown"}`);
}

export async function loadTraffic(days: Period): Promise<AdminTrafficDay[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_traffic", { p_days: days });
  if (error) failed("admin_traffic", error.code);
  return trafficSchema.parse(data);
}

export async function loadTopPages(days: Period, limit = 20): Promise<AdminTopPage[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_top_pages", { p_days: days, p_limit: limit });
  if (error) failed("admin_top_pages", error.code);
  return topPagesSchema.parse(data);
}

export async function loadUserStats(): Promise<AdminUserStats[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_user_stats");
  if (error) failed("admin_user_stats", error.code);
  return userStatsSchema.parse(data);
}

export async function loadRecentActivity(limit = 50): Promise<AdminActivity[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_recent_activity", { p_limit: limit });
  if (error) failed("admin_recent_activity", error.code);
  return activitySchema.parse(data);
}

export async function loadUserPageViews(userId: string, limit = 200): Promise<AdminUserPageView[]> {
  const id = z.uuid().safeParse(userId);
  if (!id.success) notFound();
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_user_page_views", { p_user: id.data, p_limit: limit });
  if (error) failed("admin_user_page_views", error.code);
  return userPagesSchema.parse(data);
}

export async function loadXpAdjustments(userId: string) {
  const id = z.uuid().safeParse(userId);
  if (!id.success) notFound();
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_user_xp_adjustments", { p_user: id.data });
  if (error) failed("admin_user_xp_adjustments", error.code);
  return adjustmentsSchema.parse(data);
}
