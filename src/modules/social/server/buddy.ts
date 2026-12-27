import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { BuddyState } from "../contracts";
import { formatMeeting, isMeetingCurrent } from "../domain/buddy";
import { PROFILE_COLUMNS, buddyRowSchema, profileRowSchema } from "../schemas";
import { toPublicUser } from "./mappers";

const FAILED = "Impossible de charger ton binôme.";

/** The caller's buddy, or the proposals waiting (RLS: only rows the caller is part of). */
export async function getBuddyState(): Promise<BuddyState> {
  const { supabase, user } = await requireUser();
  const rows = await supabase
    .from("buddies")
    .select("id, requester_id, addressee_id, status, meet_at, meet_label")
    .order("created_at", { ascending: true });
  if (rows.error) throw new Error(FAILED);
  const list = buddyRowSchema.array().parse(rows.data ?? []);
  const other = (r: (typeof list)[number]) => (r.requester_id === user.id ? r.addressee_id : r.requester_id);
  const ids = [user.id, ...list.map(other)];
  const people = await supabase.from("profiles").select(PROFILE_COLUMNS).in("id", ids);
  if (people.error) throw new Error(FAILED);
  const profiles = new Map(
    profileRowSchema
      .array()
      .parse(people.data ?? [])
      .map((p) => [p.id, toPublicUser(p)]),
  );
  const me = profiles.get(user.id);
  if (!me) throw new Error(FAILED);

  const proposals = list
    .filter((r) => r.status === "pending")
    .flatMap((r) => {
      const person = profiles.get(other(r));
      return person ? [{ id: r.id, user: person, incoming: r.addressee_id === user.id }] : [];
    });

  const accepted = list.find((r) => r.status === "accepted");
  const partner = accepted ? profiles.get(other(accepted)) : undefined;
  if (!accepted || !partner) return { me, active: null, proposals };

  const [streak, settings, todayRes] = await Promise.all([
    supabase.rpc("buddy_streak"),
    supabase.from("user_settings").select("timezone").eq("user_id", user.id).maybeSingle(),
    supabase.rpc("buddy_today"),
  ]);
  // The challenge is a bonus: without it, the card still shows the streak.
  const todayRow = z
    .array(z.object({ mine: z.number(), partner: z.number(), goal: z.number() }))
    .safeParse(todayRes.error ? null : todayRes.data).data?.[0];
  if (streak.error) throw new Error(FAILED);
  const timeZone =
    z.object({ timezone: z.string() }).safeParse(settings.data).data?.timezone ?? "Europe/Paris";
  const meeting =
    accepted.meet_at && isMeetingCurrent(accepted.meet_at)
      ? { when: formatMeeting(accepted.meet_at, timeZone), label: accepted.meet_label }
      : null;
  return {
    me,
    active: {
      id: accepted.id,
      partner,
      streakDays: z.number().parse(streak.data),
      meeting,
      today: todayRow ?? null,
    },
    proposals,
  };
}
