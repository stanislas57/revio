import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { checkKey } from "../domain/checks";
import { expandRange } from "../domain/occurrences";
import { localNow, progress, toMinutes } from "../domain/timetable";
import {
  EVENT_KINDS,
  type NowItem,
  PLAN_STATUSES,
  RECURRENCES,
  type CalendarEvent,
  type ExamItem,
} from "../domain/types";

const eventRow = z.object({
  id: z.string(),
  subject_id: z.string().nullable(),
  title: z.string(),
  kind: z.enum(EVENT_KINDS),
  starts_on: z.string(),
  last_on: z.string(),
  start_time: z.string().nullable(),
  end_time: z.string().nullable(),
  recurrence: z.enum(RECURRENCES),
  location: z.string().nullable(),
  plan_status: z.enum(PLAN_STATUSES).nullable(),
  plan_reason: z.string().nullable(),
});
const examRow = z.object({
  id: z.string(),
  subject_id: z.string().nullable(),
  title: z.string(),
  exam_on: z.string(),
  start_time: z.string().nullable(),
  end_time: z.string().nullable(),
});

const toExam = (r: z.infer<typeof examRow>): ExamItem => ({
  id: r.id,
  subjectId: r.subject_id,
  title: r.title,
  examOn: r.exam_on,
  startTime: r.start_time?.slice(0, 5) ?? null,
  endTime: r.end_time?.slice(0, 5) ?? null,
});

const EXAM_COLUMNS = "id, subject_id, title, exam_on, start_time, end_time";
const subjectRow = z.object({ id: z.string(), name: z.string(), color: z.string().nullable() });

const EVENT_COLUMNS =
  "id, subject_id, title, kind, starts_on, last_on, start_time, end_time, recurrence, location, plan_status, plan_reason";

function toEvent(r: z.infer<typeof eventRow>): CalendarEvent {
  return {
    id: r.id,
    subjectId: r.subject_id,
    title: r.title,
    kind: r.kind,
    startsOn: r.starts_on,
    lastOn: r.last_on,
    startTime: r.start_time,
    endTime: r.end_time,
    recurrence: r.recurrence,
    location: r.location,
    planStatus: r.plan_status,
    planReason: r.plan_reason,
  };
}

export type AgendaData = {
  events: CalendarEvent[];
  exams: ExamItem[];
  subjects: { id: string; name: string; color: string | null }[];
};

/** Events overlapping [from, to], exams in the same range and the active subjects (RLS: owner only). */
export async function getAgendaData(from: string, to: string): Promise<AgendaData> {
  const { supabase } = await requireUser();
  const [events, exams, subjects] = await Promise.all([
    supabase
      .from("calendar_events")
      .select(EVENT_COLUMNS)
      .lte("starts_on", to)
      .gte("last_on", from)
      .order("starts_on", { ascending: true }),
    supabase
      .from("exams")
      .select(EXAM_COLUMNS)
      .gte("exam_on", from)
      .lte("exam_on", to)
      .order("exam_on", { ascending: true }),
    supabase
      .from("subjects")
      .select("id, name, color")
      .is("archived_at", null)
      .order("name", { ascending: true }),
  ]);
  if (events.error || exams.error || subjects.error) {
    throw new Error("Impossible de charger ton agenda.");
  }
  return {
    events: z
      .array(eventRow)
      .parse(events.data ?? [])
      .map(toEvent),
    exams: z
      .array(examRow)
      .parse(exams.data ?? [])
      .map(toExam),
    subjects: z.array(subjectRow).parse(subjects.data ?? []),
  };
}

/**
 * The validated occurrences of [from, to], as `checkKey` strings (RLS: owner only). An extra: when the read fails the
 * agenda is still shown, without any check.
 */
export async function getEventChecks(from: string, to: string): Promise<Set<string>> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("event_checks")
    .select("event_id, occurrence_on")
    .gte("occurrence_on", from)
    .lte("occurrence_on", to);
  const rows = z.array(z.object({ event_id: z.string(), occurrence_on: z.string() })).safeParse(data ?? []);
  if (error || !rows.success) return new Set();
  return new Set(rows.data.map((r) => checkKey(r.event_id, r.occurrence_on)));
}

/** The next exams from `today` on (RLS: owner only), for the "Prochain contrôle" card and the month's "À venir". */
export async function getUpcomingExams(today: string, limit = 3): Promise<ExamItem[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("exams")
    .select(EXAM_COLUMNS)
    .gte("exam_on", today)
    .order("exam_on", { ascending: true })
    .limit(limit);
  if (error) throw new Error("Impossible de charger tes prochains contrôles.");
  return z
    .array(examRow)
    .parse(data ?? [])
    .map(toExam);
}

/**
 * The event in progress, or null. One light query (owner-only): the events around today are read in a window of a
 * day on each side, so the time zone of the person is applied afterwards, not guessed.
 */
export async function getNowItem(): Promise<NowItem | null> {
  const { supabase, user } = await requireUser();
  const [settings, { data, error }] = await Promise.all([
    supabase.from("user_settings").select("timezone").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("calendar_events")
      .select(EVENT_COLUMNS)
      .lte("starts_on", new Date(Date.now() + 86_400_000).toISOString().slice(0, 10))
      .gte("last_on", new Date(Date.now() - 86_400_000).toISOString().slice(0, 10))
      .not("start_time", "is", null),
  ]);
  if (error) return null;
  const now = localNow(typeof settings.data?.timezone === "string" ? settings.data.timezone : "Europe/Paris");
  const rows = z.array(eventRow).safeParse(data ?? []);
  if (!rows.success) return null;
  const items = expandRange(rows.data.map(toEvent), [], now.date, now.date).get(now.date) ?? [];
  const current = items.find(
    (i) =>
      i.kind !== "unavailable" &&
      i.startTime !== null &&
      i.endTime !== null &&
      toMinutes(i.startTime) <= now.minutes &&
      now.minutes < toMinutes(i.endTime),
  );
  if (!current || current.startTime === null || current.endTime === null) return null;
  return {
    title: current.title,
    location: current.location,
    endTime: current.endTime,
    percent: progress({ startTime: current.startTime, endTime: current.endTime }, now.minutes).percent,
  };
}
