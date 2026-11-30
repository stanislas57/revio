"use server";

import { refresh } from "next/cache";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/contracts";
import { loadSettings } from "@/modules/profile/server/queries";
import { canCheck } from "../domain/checks";
import { expandRange } from "../domain/occurrences";
import { localNow } from "../domain/timetable";
import { eventCheckSchema, eventSchema, idSchema } from "../schemas";
import type { EventCheckInput, EventInput } from "../schemas";
import { getAgendaData } from "./queries";
import { validate } from "./validate";

type Done = ActionResult<{ id: string }>;

function columns(d: ReturnType<typeof eventSchema.parse>) {
  const repeats = d.recurrence !== "none";
  return {
    subject_id: d.subjectId,
    title: d.title,
    kind: d.kind,
    starts_on: d.startsOn,
    last_on: repeats && d.repeatUntil ? d.repeatUntil : d.startsOn,
    start_time: d.startTime,
    end_time: d.endTime,
    recurrence: d.recurrence,
    location: d.location,
  };
}

export async function addEvent(input: EventInput): Promise<Done> {
  const v = validate(eventSchema, input);
  if (!v.ok) return v.result;
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("calendar_events")
    .insert(columns(v.data))
    .select("id")
    .single();
  if (error) return fail(toActionError(error));
  refresh();
  return succeed({ id: String(data.id) });
}

/** Edits the whole series (there is no per-occurrence exception yet). */
export async function updateEvent(id: string, input: EventInput): Promise<Done> {
  const idCheck = validate(idSchema, id);
  if (!idCheck.ok) return idCheck.result;
  const v = validate(eventSchema, input);
  if (!v.ok) return v.result;
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("calendar_events")
    .update(columns(v.data))
    .eq("id", id)
    .select("id")
    .single();
  if (error) return fail(toActionError(error));
  refresh();
  return succeed({ id: String(data.id) });
}

/** Deletes the event, and with it every occurrence of its series. */
export async function deleteEvent(id: string): Promise<Done> {
  const idCheck = validate(idSchema, id);
  if (!idCheck.ok) return idCheck.result;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) return fail(toActionError(error));
  refresh();
  return succeed({ id });
}

/** Validates (or un-validates) one class or revision that has started. Always the person's own gesture; no XP. */
export async function setEventCheck(input: EventCheckInput): Promise<Done> {
  const v = validate(eventCheckSchema, input);
  if (!v.ok) return v.result;
  const { eventId, date, checked } = v.data;
  const { supabase, user } = await requireUser();
  if (!checked) {
    const { error } = await supabase
      .from("event_checks")
      .delete()
      .eq("event_id", eventId)
      .eq("occurrence_on", date);
    if (error) return fail(toActionError(error));
    refresh();
    return succeed({ id: eventId });
  }
  const [settings, data] = await Promise.all([loadSettings(supabase, user.id), getAgendaData(date, date)]);
  const now = localNow(settings.timezone);
  const item = expandRange(data.events, [], date, date)
    .get(date)
    ?.find((i) => i.id === eventId);
  if (!item || !canCheck(item, now.date, now.minutes)) {
    return {
      ok: false,
      error: { code: "validation", message: "Tu pourras valider ce créneau une fois commencé." },
    };
  }
  const { error } = await supabase.from("event_checks").insert({ event_id: eventId, occurrence_on: date });
  // Already checked (a double press, another tab): the wanted state is there.
  if (error && error.code !== "23505") return fail(toActionError(error));
  refresh();
  return succeed({ id: eventId });
}
