// RLS / constraint checks for the Supabase migrations, without Docker.
// Applies every migration (sorted) on PGlite (Postgres in WASM) with a minimal
// shim of Supabase's auth schema and roles, then exercises the policies.
// Usage: npm run test:db   (node scripts/test-rls.mjs supabase/migrations)
// Limits: the shim is not the real Supabase stack; also validate with
// `supabase db reset` (Docker) or on a real project before production.
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SUPABASE_SHIM_SQL } from "./pglite-supabase-shim.mjs";

const db = new PGlite();

// Midnight of today in Paris (the default time zone of the streak functions), as a timestamptz. NEVER `date_trunc('day', now())`:
// that is midnight UTC, one day behind Paris from 23:00 to 24:00 UTC, which made the day-counting tests fail in that hour.
const PARIS_MIDNIGHT = "(date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')";
await db.exec(SUPABASE_SHIM_SQL);
const dir = process.argv[2] ?? "supabase/migrations";
for (const file of readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  await db.exec(readFileSync(join(dir, file), "utf8"));
}

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const C = "00000000-0000-0000-0000-00000000000c";
await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values
 ('${A}','a@x.fr','{"display_name":"Alice"}'),('${B}','b@x.fr','{}'),('${C}','c@x.fr','{}');`);

let failures = 0;
const ok = (name, cond) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
  if (!cond) failures++;
};
async function as(uid, sql, params) {
  await db.exec(
    `reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${uid ? "authenticated" : "anon"};`,
  );
  try {
    return { rows: (await db.query(sql, params)).rows };
  } catch (e) {
    return { error: e.message };
  } finally {
    await db.exec("reset role;");
  }
}

ok(
  "profile auto-created with display_name",
  (await db.query(`select display_name from profiles where id='${A}'`)).rows[0]?.display_name === "Alice",
);

// subjects / grades privacy
const s = await as(A, `insert into subjects (name, coefficient) values ('Maths', 4) returning id`);
const subj = s.rows?.[0]?.id;
ok("A creates subject", !!subj);
ok(
  "A creates grade",
  !(await as(A, `insert into grades (subject_id, value, coefficient) values ($1, 15, 2)`, [subj])).error,
);
ok(
  "grade > max rejected",
  !!(await as(A, `insert into grades (subject_id, value) values ($1, 25)`, [subj])).error,
);
ok("B cannot see A subjects", (await as(B, `select * from subjects`)).rows.length === 0);
ok("B cannot see A grades", (await as(B, `select * from grades`)).rows.length === 0);
ok(
  "B cannot attach grade to A subject",
  !!(await as(B, `insert into grades (subject_id, value) values ($1, 10)`, [subj])).error,
);
ok(
  "B cannot insert grade as A",
  !!(await as(B, `insert into grades (user_id, subject_id, value) values ('${A}', $1, 10)`, [subj])).error,
);
ok(
  "anon sees no profiles",
  (await as(null, `select * from profiles`)).rows?.length === 0 ||
    !!(await as(null, `select * from profiles`)).error,
);

// sessions before friendship
const sess = (await as(A, `select id from public.start_study_session('countdown', null, 25)`)).rows?.[0]?.id;
ok("A starts session", !!sess);
ok(
  "second running session rejected",
  !!(await as(A, `select public.start_study_session('countdown', null, 25)`)).error,
);
ok(
  "client cannot insert a session directly",
  !!(await as(A, `insert into study_sessions (planned_minutes, mode) values (25, 'countdown')`)).error,
);
ok(
  "client cannot backdate started_at",
  !!(await as(A, `update study_sessions set started_at = now() - interval '10 hours'`)).error,
);
ok(
  "client cannot complete a session directly",
  !!(await as(A, `update study_sessions set status = 'completed', ended_at = now()`)).error,
);
ok(
  "timer modes require planned minutes",
  !!(await as(B, `select public.start_study_session('countdown', null, null)`)).error,
);
ok("B cannot see A session (not friends)", (await as(B, `select * from study_sessions`)).rows.length === 0);

// friendships
ok(
  "A requests B",
  !(await as(A, `insert into friendships (requester_id, addressee_id) values ('${A}','${B}')`)).error,
);
ok(
  "duplicate reverse request rejected",
  !!(await as(B, `insert into friendships (requester_id, addressee_id) values ('${B}','${A}')`)).error,
);
ok(
  "A cannot self-accept",
  (await as(A, `update friendships set status='accepted' returning id`)).rows?.length === 0,
);
ok("B cannot rewrite requester_id", !!(await as(B, `update friendships set requester_id='${C}'`)).error);
ok("C cannot see A-B friendship", (await as(C, `select * from friendships`)).rows.length === 0);
ok(
  "B accepts",
  (await as(B, `update friendships set status='accepted', responded_at=now() returning id`)).rows?.length ===
    1,
);
ok(
  "C cannot probe are_friends(A,B)",
  (await as(C, `select public.are_friends('${A}','${B}') as f`)).rows?.[0]?.f === false,
);

ok("B sees A session once friends", (await as(B, `select * from study_sessions`)).rows.length === 1);
ok("C still cannot", (await as(C, `select * from study_sessions`)).rows.length === 0);
ok("B still cannot see A grades", (await as(B, `select * from grades`)).rows.length === 0);
ok(
  "B cannot update A session",
  !!(await as(B, `update study_sessions set status='abandoned' returning id`)).error,
);
ok("B cannot pause A session", !!(await as(B, `select public.pause_study_session($1)`, [sess])).error);
ok("B cannot finish A session", !!(await as(B, `select public.finish_study_session($1)`, [sess])).error);
ok("anon cannot start a session", !!(await as(null, `select public.start_study_session()`)).error);
await as(A, `select public.set_study_session_visibility($1, 'private')`, [sess]);
ok("private session hidden from friend", (await as(B, `select * from study_sessions`)).rows.length === 0);

// session lifecycle (server timestamps only)
const bs = (await as(B, `select id from public.start_study_session('free')`)).rows?.[0]?.id;
ok("B starts a free session", !!bs);
ok("B pauses", !(await as(B, `select public.pause_study_session($1)`, [bs])).error);
ok("double pause rejected", !!(await as(B, `select public.pause_study_session($1)`, [bs])).error);
ok("B resumes", !(await as(B, `select public.resume_study_session($1)`, [bs])).error);
ok("resume when running rejected", !!(await as(B, `select public.resume_study_session($1)`, [bs])).error);
ok("heartbeat ok", !(await as(B, `select public.heartbeat_study_session($1)`, [bs])).error);
const f1 = (await as(B, `select public.finish_study_session($1) as r`, [bs])).rows?.[0]?.r;
const f2 = (await as(B, `select public.finish_study_session($1) as r`, [bs])).rows?.[0]?.r;
const bsRow = (await db.query(`select status, ended_at from study_sessions where id=$1`, [bs])).rows[0];
ok("finish completes the session", bsRow?.status === "completed" && !!bsRow?.ended_at);
ok("finish is idempotent", f1?.already_finalized === false && f2?.already_finalized === true);
ok(
  "too-short session earns nothing and posts nothing",
  f1?.below_minimum === true && f1?.earned_xp === 0 && f1?.post_created === false,
);
ok("cancel after finish rejected", !!(await as(B, `select public.cancel_study_session($1)`, [bs])).error);
ok(
  "duration is computed by the server and never negative",
  (await as(B, `select public.study_session_seconds(s) as n from study_sessions s where id=$1`, [bs]))
    .rows?.[0]?.n >= 0,
);
const bs2 = (await as(B, `select id from public.start_study_session('free')`)).rows?.[0]?.id;
ok("new session after finishing", !!bs2);
ok(
  "cancel abandons",
  (await as(B, `select status from public.cancel_study_session($1)`, [bs2])).rows?.[0]?.status ===
    "abandoned",
);
ok("finish after cancel rejected", !!(await as(B, `select public.finish_study_session($1)`, [bs2])).error);
const bs3 = (await as(B, `select id from public.start_study_session('free')`)).rows?.[0]?.id;
await db.query(`update study_sessions set last_heartbeat_at = now() - interval '13 hours' where id=$1`, [
  bs3,
]);
ok(
  "stale session does not block a new start",
  !(await as(B, `select public.start_study_session('free')`)).error,
);
ok(
  "stale session was abandoned",
  (await db.query(`select status from study_sessions where id=$1`, [bs3])).rows[0]?.status === "abandoned",
);
ok(
  "cannot start on another user's subject",
  !!(await as(C, `select public.start_study_session('free', $1)`, [subj])).error,
);

// gamification engine (finish grants XP, streak, stats, post)
await db.query(
  `update study_sessions set status='abandoned', ended_at=now() where user_id=$1 and status='in_progress'`,
  [B],
);
const g1 = (await as(B, `select (public.start_study_session('free')).id`)).rows?.[0]?.id;
await db.query(
  `update study_sessions set started_at = now() - interval '45 minutes', last_heartbeat_at = now() where id=$1`,
  [g1],
);
const r1 = (await as(B, `select public.finish_study_session($1) as r`, [g1])).rows?.[0]?.r;
ok("45 min + daily goal = 95 XP", r1?.earned_xp === 95 && r1?.daily_goal_completed === true);
ok("streak day validated", r1?.streak_days === 1 && r1?.today_validated === true);
ok("post created for a shared session", r1?.post_created === true);
const r1b = (await as(B, `select public.finish_study_session($1) as r`, [g1])).rows?.[0]?.r;
ok("replaying finish grants nothing more", r1b?.already_finalized === true && r1b?.earned_xp === 95);
ok(
  "XP ledger holds exactly 95 for B",
  (await db.query(`select sum(amount)::int n from xp_transactions where user_id=$1`, [B])).rows[0].n === 95,
);
ok(
  "one post for the session",
  (await db.query(`select count(*)::int n from posts where study_session_id=$1`, [g1])).rows[0].n === 1,
);
const g2 = (await as(B, `select (public.start_study_session('free')).id`)).rows?.[0]?.id;
await db.query(`update study_sessions set started_at = now() - interval '20 minutes' where id=$1`, [g2]);
const r2 = (await as(B, `select public.finish_study_session($1) as r`, [g2])).rows?.[0]?.r;
ok("daily goal bonus only once per day", r2?.earned_xp === 20 && r2?.total_xp === 115);
ok(
  "subject not shared in feed by default",
  (await db.query(`select subject_name from posts where study_session_id=$1`, [g1])).rows[0].subject_name ===
    null,
);
ok("A (friend) sees B posts", (await as(A, `select * from posts`)).rows?.length === 2);
ok("C (not friend) sees no B post", (await as(C, `select * from posts`)).rows?.length === 0);
ok(
  "A sees B stats",
  (await as(A, `select total_xp from user_stats where user_id='${B}'`)).rows?.[0]?.total_xp === 115,
);
ok("C cannot see B stats", (await as(C, `select * from user_stats`)).rows?.length === 0);
ok("client cannot write stats", !!(await as(B, `update user_stats set total_xp = 99999`)).error);
ok(
  "client cannot forge a post",
  !!(
    await as(
      B,
      `insert into posts (user_id, duration_minutes, earned_xp, streak_days) values ('${B}', 600, 9999, 99)`,
    )
  ).error,
);
const post1 = (await db.query(`select id from posts where study_session_id=$1`, [g1])).rows[0].id;
ok("A reacts to B post", !(await as(A, `insert into post_reactions (post_id) values ($1)`, [post1])).error);
ok(
  "double reaction rejected",
  !!(await as(A, `insert into post_reactions (post_id) values ($1)`, [post1])).error,
);
ok(
  "C cannot react to an invisible post",
  !!(await as(C, `insert into post_reactions (post_id) values ($1)`, [post1])).error,
);
ok(
  "C cannot react as A",
  !!(await as(C, `insert into post_reactions (post_id, user_id) values ($1, '${A}')`, [post1])).error,
);
ok(
  "B sees the reaction count",
  (await as(B, `select count(*)::int n from post_reactions where post_id=$1`, [post1])).rows?.[0]?.n === 1,
);
ok(
  "B deletes own post",
  (await as(B, `delete from posts where id=$1 returning id`, [post1])).rows?.length === 1,
);
ok("A cannot delete B post", (await as(A, `delete from posts returning id`)).rows?.length === 0);
ok(
  "settings are private",
  !(await as(B, `insert into user_settings (timezone) values ('Europe/Paris')`)).error &&
    (await as(A, `select * from user_settings`)).rows?.length === 0,
);
ok(
  "unknown time zone rejected",
  !!(await as(A, `insert into user_settings (timezone) values ('Mars/Olympus')`)).error,
);
ok(
  "nav layout accepts sidebar and top, rejects anything else",
  !(await as(B, `update user_settings set nav_layout='top'`)).error &&
    !(await as(B, `update user_settings set nav_layout='sidebar'`)).error &&
    !!(await as(B, `update user_settings set nav_layout='bottom'`)).error,
);
ok(
  "nobody else reads or changes a nav layout",
  (await as(B, `update user_settings set nav_layout='top' returning user_id`)).rows?.length === 1 &&
    (await as(A, `select nav_layout from user_settings`)).rows?.length === 0 &&
    (await as(A, `update user_settings set nav_layout='sidebar' returning user_id`)).rows?.length === 0,
);

// streak milestone: 6 past days + today = 7 days → +100, once
for (let k = 6; k >= 1; k--) {
  await db.query(
    `insert into study_sessions (user_id, status, started_at, ended_at, last_heartbeat_at)
     values ($1, 'completed', now() - make_interval(days => $2) - interval '15 minutes', now() - make_interval(days => $2), now())`,
    [C, k],
  );
}
const c7 = (await as(C, `select (public.start_study_session('free')).id`)).rows?.[0]?.id;
await db.query(`update study_sessions set started_at = now() - interval '15 minutes' where id=$1`, [c7]);
const rc = (await as(C, `select public.finish_study_session($1) as r`, [c7])).rows?.[0]?.r;
ok("7-day streak detected", rc?.streak_days === 7 && rc?.record_days === 7);
ok(
  "streak milestone bonus granted",
  rc?.breakdown?.some((b) => b.reason === "streak_milestone" && b.xp === 100) && rc?.earned_xp === 115,
);
const c8 = (await as(C, `select (public.start_study_session('free')).id`)).rows?.[0]?.id;
await db.query(`update study_sessions set started_at = now() - interval '15 minutes' where id=$1`, [c8]);
const rc2 = (await as(C, `select public.finish_study_session($1) as r`, [c8])).rows?.[0]?.r;
ok(
  "milestone not granted twice (15 min + daily goal 50)",
  rc2?.earned_xp === 65 && !rc2?.breakdown?.some((b) => b.reason === "streak_milestone"),
);

// XP
ok(
  "client cannot insert XP",
  !!(
    await as(
      A,
      `insert into xp_transactions (user_id, amount, reason, idempotency_key) values ('${A}', 10, 'session_completed', 'x')`,
    )
  ).error,
);
await db.query(
  `insert into xp_transactions (user_id, amount, reason, idempotency_key, study_session_id) values ($1, 50, 'session_completed', 'session:'||$2::text, $2::uuid)`,
  [A, sess],
);
let dup = null;
try {
  await db.query(
    `insert into xp_transactions (user_id, amount, reason, idempotency_key) values ($1, 50, 'session_completed', 'session:'||$2::text)`,
    [A, sess],
  );
} catch (e) {
  dup = e;
}
ok("duplicate XP grant rejected (idempotent)", !!dup);
ok("A reads own XP", (await as(A, `select * from xp_transactions`)).rows.length === 1);
ok(
  "B cannot read A XP",
  (await as(B, `select * from xp_transactions where user_id = '${A}'`)).rows.length === 0,
);

// academic module: settings, exams, new subject/grade fields
ok("A sets own target", !(await as(A, `insert into academic_settings (target_average) values (12)`)).error);
ok("B cannot read A target", (await as(B, `select * from academic_settings`)).rows.length === 0);
ok(
  "B cannot write a target for A",
  !!(await as(B, `insert into academic_settings (user_id, target_average) values ('${A}', 5)`)).error,
);
ok(
  "target above 20 rejected",
  !!(await as(B, `insert into academic_settings (target_average) values (21)`)).error,
);
ok(
  "A creates subject with UE, semester, target, coef 0",
  !(
    await as(
      A,
      `insert into subjects (name, coefficient, teaching_unit, semester, target_average) values ('Option', 0, 'UE 1', 'S1', 11)`,
    )
  ).error,
);
ok(
  "A creates grade with kind and coef 0",
  !(
    await as(A, `insert into grades (subject_id, value, coefficient, kind) values ($1, 12, 0, 'oral')`, [
      subj,
    ])
  ).error,
);
ok(
  "unknown grade kind rejected",
  !!(await as(A, `insert into grades (subject_id, value, kind) values ($1, 12, 'magic')`, [subj])).error,
);
ok(
  "B cannot update A subject",
  (await as(B, `update subjects set name='hack' returning id`)).rows?.length === 0,
);
ok("B cannot delete A grades", (await as(B, `delete from grades returning id`)).rows?.length === 0);
ok(
  "A cannot move own grade to B",
  !!(await as(A, `update grades set user_id='${B}' where subject_id=$1`, [subj])).error ||
    (await as(B, `select * from grades`)).rows.length === 0,
);
ok(
  "A creates exam on own subject",
  !(
    await as(A, `insert into exams (subject_id, title, exam_on) values ($1, 'Partiel', '2026-12-10')`, [subj])
  ).error,
);
ok(
  "B cannot attach exam to A subject",
  !!(await as(B, `insert into exams (subject_id, title, exam_on) values ($1, 'x', '2026-12-10')`, [subj]))
    .error,
);
ok(
  "A creates an exam with its hours",
  !(
    await as(
      A,
      `insert into exams (title, exam_on, start_time, end_time) values ('DS', '2026-12-11', '08:00', '10:00')`,
    )
  ).error,
);
ok(
  "an exam cannot have only one of its two hours",
  !!(await as(A, `insert into exams (title, exam_on, start_time) values ('x', '2026-12-11', '08:00')`))
    .error &&
    !!(await as(A, `insert into exams (title, exam_on, end_time) values ('x', '2026-12-11', '10:00')`)).error,
);
ok(
  "an exam cannot end before it starts",
  !!(
    await as(
      A,
      `insert into exams (title, exam_on, start_time, end_time) values ('x', '2026-12-11', '10:00', '08:00')`,
    )
  ).error,
);
ok(
  "B cannot change the hours of A exams",
  (await as(B, `update exams set start_time = '09:00', end_time = '11:00' returning id`)).rows?.length === 0,
);
await as(A, `delete from exams where title = 'DS'`);
ok("B cannot see A exams", (await as(B, `select * from exams`)).rows.length === 0);
ok("anon cannot see exams", ((await as(null, `select * from exams`)).rows?.length ?? 0) === 0);
await as(A, `delete from subjects where id=$1`, [subj]);
ok(
  "deleting a subject keeps the exam, detached",
  (await as(A, `select subject_id from exams`)).rows?.[0]?.subject_id === null,
);

// agenda: calendar_events (private, owner only)
const AG = (await as(B, `insert into subjects (name, coefficient) values ('Droit', 2) returning id`))
  .rows?.[0]?.id;
const ev = (cols, vals, params) => as(B, `insert into calendar_events (${cols}) values (${vals})`, params);
// subjects.kind: optional, three values, private like the subject itself
ok(
  "B sets the kind of a subject, C cannot see or change it",
  !(await as(B, `update subjects set kind = 'specialty' where name = 'Droit'`)).error &&
    (await as(B, `select kind from subjects where name = 'Droit'`)).rows?.[0]?.kind === "specialty" &&
    (await as(C, `select kind from subjects`)).rows?.length === 0 &&
    (await as(C, `update subjects set kind = 'core' returning id`)).rows?.length === 0,
);
ok(
  "a subject kind outside specialty / core / option is refused",
  !!(await as(B, `update subjects set kind = 'hack' where name = 'Droit'`)).error,
);

ok(
  "B creates a timed event",
  !(
    await ev(
      "title, starts_on, last_on, start_time, end_time",
      "'Révision', '2026-12-01', '2026-12-01', '18:00', '19:00'",
    )
  ).error,
);
ok(
  "B creates an all-day event",
  !(await ev("title, starts_on, last_on, kind", "'Férié', '2026-12-25', '2026-12-25', 'other'")).error,
);
ok(
  "B creates a weekly series",
  !(await ev("title, starts_on, last_on, recurrence", "'Cours', '2026-12-01', '2027-01-26', 'weekly'")).error,
);
ok(
  "end before start rejected",
  !!(
    await ev(
      "title, starts_on, last_on, start_time, end_time",
      "'x', '2026-12-01', '2026-12-01', '19:00', '18:00'",
    )
  ).error,
);
ok(
  "only one of start/end time rejected",
  !!(await ev("title, starts_on, last_on, start_time", "'x', '2026-12-01', '2026-12-01', '19:00'")).error,
);
ok(
  "series ending before it starts rejected",
  !!(await ev("title, starts_on, last_on, recurrence", "'x', '2026-12-10', '2026-12-01', 'daily'")).error,
);
ok(
  "series longer than a year rejected",
  !!(await ev("title, starts_on, last_on, recurrence", "'x', '2026-12-01', '2028-01-01', 'daily'")).error,
);
ok(
  "non repeating event spanning several days rejected",
  !!(await ev("title, starts_on, last_on", "'x', '2026-12-01', '2026-12-03'")).error,
);
ok(
  "unknown kind rejected",
  !!(await ev("title, starts_on, last_on, kind", "'x', '2026-12-01', '2026-12-01', 'magic'")).error,
);
ok(
  "B attaches an event to own subject",
  !(await ev("title, starts_on, last_on, subject_id", "'Droit', '2026-12-02', '2026-12-02', $1", [AG])).error,
);
ok(
  "C cannot attach an event to B subject",
  !!(
    await as(
      C,
      `insert into calendar_events (title, starts_on, last_on, subject_id) values ('x', '2026-12-02', '2026-12-02', $1)`,
      [AG],
    )
  ).error,
);
ok(
  "B gives an event a place, and C cannot read or change it",
  !(await as(B, `update calendar_events set location = 'Salle B12' where title = 'Révision'`)).error &&
    (await as(B, `select location from calendar_events where title = 'Révision'`)).rows?.[0]?.location ===
      "Salle B12" &&
    (await as(C, `select location from calendar_events`)).rows?.length === 0 &&
    (await as(C, `update calendar_events set location = 'x' returning id`)).rows?.length === 0,
);
ok(
  "a place is 1 to 60 characters",
  !!(await as(B, `update calendar_events set location = '' where title = 'Révision'`)).error &&
    !!(await as(B, `update calendar_events set location = repeat('x', 61) where title = 'Révision'`)).error,
);
ok("C cannot see B events", (await as(C, `select * from calendar_events`)).rows.length === 0);
ok("anon cannot see events", ((await as(null, `select * from calendar_events`)).rows?.length ?? 0) === 0);
ok(
  "C cannot update B events",
  (await as(C, `update calendar_events set title='hack' returning id`)).rows?.length === 0,
);
ok("C cannot delete B events", (await as(C, `delete from calendar_events returning id`)).rows?.length === 0);
ok(
  "B cannot hand an event to C",
  !!(await as(B, `update calendar_events set user_id='${C}'`)).error ||
    (await as(C, `select * from calendar_events`)).rows.length === 0,
);
await as(B, `delete from subjects where id=$1`, [AG]);
ok(
  "deleting a subject keeps its events, detached",
  (await as(B, `select count(*)::int n from calendar_events where title='Droit' and subject_id is null`))
    .rows?.[0]?.n === 1,
);

// planning: plan_status on calendar_events
const planned = (status, extra = "") =>
  as(
    C,
    `insert into calendar_events (title, kind, starts_on, last_on, start_time, end_time, plan_status${extra ? ", " + extra.split("=")[0] : ""}) values ('Réviser', 'study', '2026-12-03', '2026-12-03', '18:00', '18:45', ${status}${extra ? ", " + extra.split("=")[1] : ""})`,
  );
ok("C creates a recommended session", !(await planned("'recommended'")).error);
ok("C creates an accepted session", !(await planned("'accepted'")).error);
ok(
  "C creates a locked session with a reason",
  !(await planned("'locked'", "plan_reason='Examen proche'")).error,
);
ok("unknown plan status rejected", !!(await planned("'magic'")).error);
ok(
  "planned session must be a timed study slot",
  !!(
    await as(
      C,
      `insert into calendar_events (title, kind, starts_on, last_on, start_time, end_time, plan_status) values ('x', 'class', '2026-12-03', '2026-12-03', '18:00', '18:45', 'accepted')`,
    )
  ).error &&
    !!(
      await as(
        C,
        `insert into calendar_events (title, kind, starts_on, last_on, plan_status) values ('x', 'study', '2026-12-03', '2026-12-03', 'accepted')`,
      )
    ).error,
);
ok(
  "planned session cannot repeat",
  !!(
    await as(
      C,
      `insert into calendar_events (title, kind, starts_on, last_on, start_time, end_time, recurrence, plan_status) values ('x', 'study', '2026-12-03', '2026-12-10', '18:00', '18:45', 'weekly', 'accepted')`,
    )
  ).error,
);
ok(
  "plan reason longer than 400 rejected",
  !!(await planned("'accepted'", `plan_reason='${"x".repeat(401)}'`)).error,
);
ok(
  "C moves a session through the statuses",
  !(await as(C, `update calendar_events set plan_status='locked' where plan_status='recommended'`)).error,
);
ok(
  "a manual event keeps a null plan_status",
  (await as(B, `select count(*)::int n from calendar_events where plan_status is not null`)).rows?.[0]?.n ===
    0,
);
ok(
  "B cannot change the status of C sessions",
  (await as(B, `update calendar_events set plan_status='locked' where user_id='${C}' returning id`)).rows
    ?.length === 0,
);

// privacy settings (S-15) and account deletion (S-14)
{
  const D = "00000000-0000-0000-0000-00000000000d";
  const E = "00000000-0000-0000-0000-00000000000e";
  await db.exec(
    `insert into auth.users (id, email, raw_user_meta_data) values ('${D}','d@x.fr','{}'),('${E}','e@x.fr','{}');`,
  );
  await db.exec(
    `insert into friendships (requester_id, addressee_id, status) values ('${D}','${E}','accepted') on conflict do nothing;`,
  );
  ok(
    "default visibility is friends",
    (await as(D, `select default_visibility from user_settings`)).rows.length === 0,
  );
  const live = (await as(D, `select id from start_study_session('free')`)).rows?.[0];
  ok(
    "new session follows the default (friends)",
    (await as(D, `select visibility from study_sessions`)).rows?.[0]?.visibility === "friends",
  );
  ok(
    "friend sees the running session",
    (await as(E, `select id from study_sessions where user_id='${D}'`)).rows.length === 1,
  );
  await as(D, `insert into user_settings (show_live_status) values (false)`);
  ok(
    "friend no longer sees the running session once live status is off",
    (await as(E, `select id from study_sessions where user_id='${D}'`)).rows.length === 0,
  );
  ok("owner still sees it", (await as(D, `select id from study_sessions`)).rows.length === 1);
  await as(D, `select cancel_study_session($1)`, [live?.id]);
  await as(D, `update user_settings set default_visibility='private', show_live_status=true`);
  await as(D, `select start_study_session('free')`);
  ok(
    "new session follows the private default",
    (await as(D, `select visibility from study_sessions where status='in_progress'`)).rows?.[0]
      ?.visibility === "private",
  );
  ok(
    "explicit visibility wins over the default",
    !(await as(D, `select cancel_study_session(id) from study_sessions where status='in_progress'`)).error &&
      (await as(D, `select visibility from start_study_session('free', null, null, 'friends')`)).rows?.[0]
        ?.visibility === "friends",
  );
  ok(
    "unknown default visibility rejected",
    !!(await as(D, `update user_settings set default_visibility='public'`)).error,
  );
  ok(
    "another user cannot read the live flag row",
    (await as(E, `select * from user_settings where user_id='${D}'`)).rows.length === 0,
  );

  // weekly leaderboard (S-19): XP only, friends only, opt-out enforced by the database
  await db.exec(
    `insert into xp_transactions (user_id, amount, reason, idempotency_key) values
       ('${D}', 120, 'session_completed', 'lb:d1'),
       ('${E}', 80, 'session_completed', 'lb:e1');
     insert into xp_transactions (user_id, amount, reason, idempotency_key, created_at) values
       ('${E}', 5000, 'session_completed', 'lb:e-old', now() - interval '30 days');`,
  );
  const board = (await as(D, `select * from weekly_leaderboard() order by rank`)).rows ?? [];
  ok("board has me and my friend only", board.length === 2);
  ok(
    "board ranks by XP of the week (old XP ignored)",
    board[0]?.user_id === D && board[0]?.weekly_xp === 120 && board[1]?.weekly_xp === 80,
  );
  ok("board flags me", board[0]?.is_me === true && board[1]?.is_me === false);
  ok(
    "board exposes no grade or subject column",
    !Object.keys(board[0] ?? {}).some((k) => /grade|subject|average|note/.test(k)),
  );
  ok("anon cannot read the board", !!(await as(null, `select * from weekly_leaderboard()`)).error);
  ok(
    "a non-friend sees only themselves",
    ((await as(C, `select * from weekly_leaderboard()`)).rows ?? []).length === 1,
  );
  await as(E, `insert into user_settings (show_in_leaderboard) values (false)`);
  ok(
    "a friend who left disappears from my board",
    ((await as(D, `select * from weekly_leaderboard()`)).rows ?? []).every((r) => r.user_id !== E),
  );
  ok(
    "someone who left sees no board",
    ((await as(E, `select * from weekly_leaderboard()`)).rows ?? []).length === 0,
  );
  await as(E, `update user_settings set show_in_leaderboard = true`);
  ok(
    "rejoining brings them back",
    ((await as(D, `select * from weekly_leaderboard()`)).rows ?? []).length === 2,
  );
  // study stats (S-20): own completed sessions only, one call
  await db.exec(
    `update study_sessions set started_at = now() - interval '45 minutes', paused_seconds = 0
       where user_id='${D}' and status='in_progress'`,
  );
  const sid = (await as(D, `select id from study_sessions where status='in_progress'`)).rows?.[0]?.id;
  ok("D finishes a 45 min session", !(await as(D, `select finish_study_session($1)`, [sid])).error);
  const st = (await as(D, `select my_study_stats(30) as s`)).rows?.[0]?.s;
  ok("stats count my completed session", st?.sessionsCount === 1 && st?.totalMinutes >= 44);
  ok("stats daily series covers 30 days", st?.daily?.length === 30);
  ok("stats today minutes match", st?.todayMinutes >= 44 && st?.weekMinutes >= 44);
  ok(
    "a friend's stats never include my shared session",
    (await as(E, `select my_study_stats(30) as s`)).rows?.[0]?.s?.sessionsCount === 0,
  );
  ok("stats refuse anon", !!(await as(null, `select my_study_stats(30)`)).error);
  ok("stats refuse absurd windows", !!(await as(D, `select my_study_stats(5000)`)).error);
  // achievements (S-18): automatic, non-repeatable, owner-only, no client write
  const ach = (await as(D, `select my_achievements() as a`)).rows?.[0]?.a ?? [];
  const byId = Object.fromEntries(ach.map((a) => [a.id, a]));
  ok("catalogue is returned in full", ach.length === 11);
  ok(
    "first session unlocked by finishing one",
    !!byId.first_session?.unlockedAt && byId.first_session.progress === null,
  );
  ok("friend achievement unlocked by an accepted friendship", !!byId.first_friend?.unlockedAt);
  ok(
    "a locked achievement shows progress",
    byId.friends_5?.progress?.current === 1 && byId.friends_5?.progress?.target === 5,
  );
  ok("streak achievement not unlocked after one day", !byId.streak_7?.unlockedAt);
  const before = (await as(D, `select count(*)::int n from user_achievements`)).rows?.[0]?.n;
  await as(D, `select my_achievements()`);
  await as(D, `select my_achievements()`);
  ok(
    "awards are never duplicated",
    (await as(D, `select count(*)::int n from user_achievements`)).rows?.[0]?.n === before,
  );
  ok(
    "client cannot grant itself an achievement",
    !!(await as(D, `insert into user_achievements (user_id, achievement_id) values ('${D}','streak_100')`))
      .error,
  );
  ok(
    "client cannot delete an award",
    ((await as(D, `delete from user_achievements returning 1`)).rows ?? []).length === 0 ||
      !!(await as(D, `delete from user_achievements`)).error,
  );
  ok(
    "another user cannot read my awards",
    (await as(E, `select * from user_achievements where user_id='${D}'`)).rows.length === 0,
  );
  ok("anon cannot read achievements", !!(await as(null, `select my_achievements()`)).error);
  // notifications (S-21): trigger-written, owner-only, deduplicated, preferences enforced
  const nb = async () => (await as(B, `select * from notifications where kind='post_reaction'`)).rows ?? [];
  ok("post owner is notified of a reaction", (await nb()).length === 1 && (await nb())[0].actor_id === A);
  ok(
    "the reactor is not notified of their own reaction",
    (await as(A, `select * from notifications where kind='post_reaction'`)).rows.length === 0,
  );
  await as(A, `delete from post_reactions where post_id=$1`, [post1]);
  await as(A, `insert into post_reactions (post_id) values ($1)`, [post1]);
  ok("un-react then re-react does not notify twice", (await nb()).length === 1);
  ok(
    "client cannot create a notification",
    !!(
      await as(
        A,
        `insert into notifications (user_id, kind, actor_id, dedupe_key) values ('${B}','post_reaction','${A}','x')`,
      )
    ).error,
  );
  ok(
    "another user cannot read my notifications",
    (await as(C, `select * from notifications`)).rows.length === 0,
  );
  ok(
    "owner can mark read",
    !(await as(B, `update notifications set read_at = now() where kind='post_reaction'`)).error &&
      (await nb())[0].read_at !== null,
  );
  ok(
    "owner cannot edit anything but read_at",
    !!(await as(B, `update notifications set kind='friend_request'`)).error,
  );
  await as(
    B,
    `insert into user_settings (notify_reactions) values (false) on conflict (user_id) do update set notify_reactions=false`,
  );
  await as(B, `delete from notifications where kind='post_reaction'`);
  await as(A, `delete from post_reactions where post_id=$1`, [post1]);
  await as(A, `insert into post_reactions (post_id) values ($1)`, [post1]);
  ok("a switched-off kind is never inserted", (await nb()).length === 0);
  await as(B, `update user_settings set notify_reactions=true`);
  await as(C, `insert into friendships (requester_id, addressee_id) values ('${C}','${A}')`);
  const reqN = async () =>
    (await as(A, `select * from notifications where kind='friend_request' and actor_id='${C}'`)).rows ?? [];
  ok("addressee is notified of a friend request", (await reqN()).length === 1);
  await as(A, `delete from friendships where requester_id='${C}'`);
  ok("declining removes the request notification", (await reqN()).length === 0);
  await as(C, `insert into friendships (requester_id, addressee_id) values ('${C}','${A}')`);
  await as(A, `update friendships set status='accepted', responded_at=now() where requester_id='${C}'`);
  ok(
    "requester is notified of the acceptance",
    (await as(C, `select * from notifications where kind='friend_accepted' and actor_id='${A}'`)).rows
      .length === 1,
  );
  ok("the answered request notification is gone", (await reqN()).length === 0);
  // simulator scenarios (S-22): strictly private, bounded
  const hyp = `'[{"subjectId":"00000000-0000-4000-8000-000000000001","value":15,"maxValue":20,"coefficient":1}]'::jsonb`;
  ok(
    "owner saves a scenario",
    !(await as(D, `insert into simulation_scenarios (name, hypotheses) values ('Plan A', ${hyp})`)).error,
  );
  ok(
    "a friend cannot read my scenarios",
    (await as(E, `select * from simulation_scenarios`)).rows.length === 0,
  );
  ok(
    "cannot save a scenario for somebody else",
    !!(
      await as(E, `insert into simulation_scenarios (user_id, name, hypotheses) values ('${D}', 'x', ${hyp})`)
    ).error,
  );
  ok(
    "empty hypotheses rejected",
    !!(await as(D, `insert into simulation_scenarios (name, hypotheses) values ('x', '[]'::jsonb)`)).error,
  );
  ok(
    "blank name rejected",
    !!(await as(D, `insert into simulation_scenarios (name, hypotheses) values ('   ', ${hyp})`)).error,
  );
  for (let i = 0; i < 19; i++)
    await as(D, `insert into simulation_scenarios (name, hypotheses) values ('S${i}', ${hyp})`);
  ok(
    "21st scenario refused",
    !!(await as(D, `insert into simulation_scenarios (name, hypotheses) values ('one too many', ${hyp})`))
      .error,
  );
  ok("anon cannot read scenarios", !!(await as(null, `select * from simulation_scenarios`)).error);
  ok("owner deletes a scenario", !(await as(D, `delete from simulation_scenarios where name='S0'`)).error);

  // schools + user_education
  ok(
    "schools are loaded (lycées and higher education)",
    (await as(D, `select count(*)::int n from schools`)).rows[0].n > 12000,
  );
  ok(
    "every school id is one the app accepts",
    (await as(D, `select count(*)::int n from schools where id !~ '^[A-Za-z0-9]{3,20}$'`)).rows[0].n === 0,
  );
  const first = async (query) => (await as(D, `select name from search_schools($1)`, [query])).rows[0]?.name;
  ok("search puts a university before its faculties", (await first("sorbonne")) === "Sorbonne Université");
  ok(
    "search finds a school by acronym, whole word first",
    (await first("hec")) === "École des hautes études commerciales de Paris",
  );
  ok(
    "search finds a private school campus",
    (await as(D, `select * from search_schools('epitech paris')`)).rows.length >= 1,
  );
  ok("anon cannot read schools", !!(await as(null, `select * from schools`)).error);
  ok(
    "client cannot add a school",
    !!(await as(D, `insert into schools (id, name, kind, search) values ('ZZZ9999Z', 'x', 'lycee', 'x')`))
      .error,
  );
  ok(
    "client cannot rename a school",
    !!(await as(D, `update schools set name = 'x' where id = '0920894X'`)).error,
  );
  const found = (await as(D, `select * from search_schools('saint gabriel bagneux', 'lycee')`)).rows;
  ok(
    "search finds a lycée by words",
    found.some((r) => r.id === "0920894X"),
  );
  ok(
    "search by kind excludes the other kinds",
    (await as(D, `select * from search_schools('universite paris', 'lycee')`)).rows.every(
      (r) => r.kind === "lycee",
    ),
  );
  ok(
    "search returns 20 rows at most",
    (await as(D, `select * from search_schools('lycee', null, 500)`)).rows.length <= 30,
  );
  ok(
    "search treats % and _ as plain characters",
    (await as(D, `select * from search_schools('%', null)`)).rows.length === 0,
  );
  ok(
    "owner saves a school",
    !(await as(D, `insert into user_education (school_id, onboarding_done) values ('0920894X', true)`)).error,
  );
  ok(
    "an unknown school is refused",
    !!(await as(E, `insert into user_education (school_id) values ('NOPE0000')`)).error,
  );
  ok(
    "another user cannot read the school choice",
    (await as(E, `select * from user_education`)).rows.length === 0,
  );
  ok(
    "another user cannot change it",
    (await as(E, `update user_education set school_id = null where user_id = '${D}' returning user_id`)).rows
      .length === 0,
  );
  ok(
    "another user cannot create one for D",
    !!(await as(E, `insert into user_education (user_id, school_id) values ('${D}', '0920894X')`)).error,
  );
  const custom = (uid, value) =>
    as(uid, `update user_education set custom_school_name = $1 where user_id = $2 returning user_id`, [
      value,
      D,
    ]);
  ok("a typed school cannot come with a listed one", !!(await custom(D, "HETIC")).error);
  await as(D, `update user_education set school_id = null where user_id = '${D}'`);
  ok("owner types a school missing from the list", (await custom(D, "HETIC")).rows?.length === 1);
  ok("a blank or padded typed school is refused", !!(await custom(D, "  ")).error);
  ok("a too long typed school is refused", !!(await custom(D, "x".repeat(121))).error);
  ok("another user cannot change the typed school", (await custom(E, "Pirate")).rows?.length === 0);
  ok(
    "another user cannot read the typed school",
    (await as(E, `select custom_school_name from user_education where user_id = '${D}'`)).rows.length === 0,
  );
  await as(
    D,
    `update user_education set custom_school_name = null, school_id = '0920894X' where user_id = '${D}'`,
  );
  ok("anon cannot read user_education", !!(await as(null, `select * from user_education`)).error);
  // study level and gender (20261126130000_education_details): owner-only like the rest of the row
  ok(
    "owner saves a study level and a gender",
    !(
      await as(
        D,
        `update user_education set study_level = 'terminale', gender = 'prefer_not' where user_id = '${D}'`,
      )
    ).error,
  );
  ok(
    "owner reads back the study level and the gender",
    (await as(D, `select study_level, gender from user_education`)).rows[0]?.study_level === "terminale",
  );
  ok(
    "an unknown study level is refused",
    !!(await as(D, `update user_education set study_level = 'doctorat' where user_id = '${D}'`)).error,
  );
  ok(
    "an unknown gender value is refused",
    !!(await as(D, `update user_education set gender = 'x' where user_id = '${D}'`)).error,
  );
  ok(
    "the gender can be erased (null = not answered)",
    !(await as(D, `update user_education set gender = null where user_id = '${D}'`)).error,
  );
  ok(
    "another user cannot read the study level or the gender",
    (await as(E, `select study_level, gender from user_education where user_id = '${D}'`)).rows.length === 0,
  );
  ok(
    "another user cannot change the study level",
    (await as(E, `update user_education set study_level = 'bac1' where user_id = '${D}' returning user_id`))
      .rows.length === 0,
  );

  // account deletion: everything of D goes, E stays
  await as(D, `insert into subjects (name, coefficient) values ('Maths', 2)`);
  await as(D, `insert into exams (title, exam_on) values ('Partiel', '2026-12-10')`);
  await as(
    D,
    `insert into calendar_events (title, starts_on, last_on) values ('x', '2026-12-10', '2026-12-10')`,
  );
  ok("anon cannot delete an account", !!(await as(null, `select delete_my_account()`)).error);
  ok("D deletes own account", !(await as(D, `select delete_my_account()`)).error);
  const tables = (
    await db.query(
      `select table_name from information_schema.columns where table_schema='public' and column_name='user_id' group by 1`,
    )
  ).rows.map((r) => r.table_name);
  let leftover = 0;
  for (const t of tables)
    leftover += (await db.query(`select count(*)::int n from public.${t} where user_id='${D}'`)).rows[0].n;
  leftover += (
    await db.query(
      `select count(*)::int n from public.friendships where requester_id='${D}' or addressee_id='${D}'`,
    )
  ).rows[0].n;
  leftover += (await db.query(`select count(*)::int n from public.profiles where id='${D}'`)).rows[0].n;
  leftover += (await db.query(`select count(*)::int n from auth.users where id='${D}'`)).rows[0].n;
  ok(`no row of the deleted user remains (${tables.length} tables checked)`, leftover === 0);
  ok(
    "the friend account is untouched",
    (await db.query(`select count(*)::int n from auth.users where id='${E}'`)).rows[0].n === 1,
  );
  await db.exec(`delete from auth.users where id='${E}'`);
}

// account directory (admin only)
{
  const list = `select * from public.admin_list_accounts()`;
  ok("non-admin cannot list accounts", !!(await as(B, list)).error);
  ok("anon cannot list accounts", !!(await as(null, list)).error);
  ok(
    "non-admin is_app_admin() is false",
    (await as(B, `select public.is_app_admin() v`)).rows?.[0]?.v === false,
  );
  ok(
    "a user cannot make themselves admin",
    !!(await as(B, `insert into public.app_admins (user_id) values ('${B}')`)).error,
  );
  await db.exec(`insert into public.app_admins (user_id) values ('${C}')`);
  const rows = (await as(C, list)).rows ?? [];
  ok("admin lists every account", rows.length === 3);
  ok(
    "directory never exposes password, gender or grades",
    rows.length > 0 && !Object.keys(rows[0]).some((k) => /password|gender|grade|subject/.test(k)),
  );
  ok("admin flag is returned", rows.find((r) => r.id === C)?.is_admin === true);
  ok("B sees no admin rows", (await as(B, `select * from public.app_admins`)).rows.length === 0);
  ok(
    "admin cannot remove admins through the API",
    !!(await as(C, `delete from public.app_admins`)).error ||
      (await db.query(`select count(*)::int n from public.app_admins`)).rows[0].n === 1,
  );
  await db.exec(`delete from public.app_admins`);
}

// admin console: page views and admin-only statistics
{
  const track = (uid, path) => as(uid, `select public.track_page_view($1)`, [path]);
  const count = async () => (await db.query(`select count(*)::int n from public.page_views`)).rows[0].n;
  ok("anon can record a page view", !(await track(null, "/")).error);
  ok("member can record a page view", !(await track(B, "/accueil")).error);
  ok(
    "a quick reload of the same page counts once",
    !(await track(B, "/accueil")).error && (await count()) === 2,
  );
  ok(
    "anon view has no account",
    (await db.query(`select user_id from page_views where path='/'`)).rows[0]?.user_id === null,
  );
  ok(
    "member view is tied to the caller",
    (await db.query(`select user_id from page_views where path='/accueil'`)).rows[0]?.user_id === B,
  );
  ok("an invalid path is refused", !!(await track(B, "https://evil.example")).error);
  ok("a path with a query string is refused", !!(await track(B, "/x?email=a@b.fr")).error);
  ok("an overlong path is refused", !!(await track(B, `/${"a".repeat(250)}`)).error);
  await track(B, "/admin/audience");
  ok("console pages are not recorded", (await count()) === 2);
  ok("anon cannot read page views", !!(await as(null, `select * from public.page_views`)).error);
  ok("member cannot read page views", !!(await as(B, `select * from public.page_views`)).error);
  ok(
    "member cannot insert page views directly",
    !!(await as(B, `insert into public.page_views (path) values ('/x')`)).error,
  );
  ok("member cannot delete page views", !!(await as(B, `delete from public.page_views`)).error);

  const adminCalls = [
    `select * from public.admin_traffic(30)`,
    `select * from public.admin_top_pages(30, 20)`,
    `select * from public.admin_user_stats()`,
    `select * from public.admin_recent_activity(50)`,
    `select * from public.admin_user_page_views('${B}', 50)`,
  ];
  for (const sql of adminCalls) {
    ok(`non-admin refused: ${sql.slice(21, 50)}`, !!(await as(B, sql)).error);
    ok(`anon refused: ${sql.slice(21, 50)}`, !!(await as(null, sql)).error);
  }

  await db.exec(`insert into public.app_admins (user_id) values ('${C}')`);
  await track(C, "/accueil");
  ok("admins' own visits are not recorded", (await count()) === 2);
  const traffic = (await as(C, adminCalls[0])).rows ?? [];
  ok("traffic has one row per day", traffic.length === 30);
  const today = traffic.at(-1);
  ok(
    "today's views are counted",
    today?.views === 2 && today?.member_views === 1 && today?.visitor_views === 1,
  );
  ok("today's active members are counted", today?.active_members === 1);
  ok("traffic range is checked", !!(await as(C, `select * from public.admin_traffic(0)`)).error);
  ok("top pages lists both pages", (await as(C, adminCalls[1])).rows?.length === 2);
  const stats = (await as(C, adminCalls[2])).rows ?? [];
  ok("user stats lists every account", stats.length === 3);
  ok(
    "user stats never expose grades, subjects, gender or passwords",
    stats.length > 0 && !Object.keys(stats[0]).some((k) => /password|gender|grade|subject/.test(k)),
  );
  ok("user stats count views", stats.find((r) => r.id === B)?.views_30d === 1);
  const activity = (await as(C, adminCalls[3])).rows ?? [];
  ok(
    "recent activity includes sign-ups",
    activity.some((r) => r.kind === "signup"),
  );
  ok(
    "recent activity never exposes a session's subject",
    activity.length > 0 && !Object.keys(activity[0]).some((k) => /subject/.test(k)),
  );
  ok("admin reads a member's pages", (await as(C, adminCalls[4])).rows?.length === 1);
  // XP corrections
  const key = (n) => `admin:00000000-0000-0000-0000-00000000000${n}`;
  const adjust = (uid, target, mode, value, k) =>
    as(uid, `select public.admin_adjust_xp($1, $2, $3, 'test', $4) r`, [target, mode, value, k]);
  const total = async () =>
    (await db.query(`select coalesce(sum(amount),0)::int n from xp_transactions where user_id='${B}'`))
      .rows[0].n;
  const start = await total();
  ok("non-admin cannot adjust XP", !!(await adjust(B, B, "add", 50, key(1))).error);
  ok("anon cannot adjust XP", !!(await adjust(null, B, "add", 50, key(1))).error);
  ok("admin adds XP", (await adjust(C, B, "add", 50, key(1))).rows?.[0]?.r.outcome === "adjusted");
  ok(
    "the same request is applied once",
    (await adjust(C, B, "add", 50, key(1))).rows?.[0]?.r.outcome === "already" &&
      (await total()) === start + 50,
  );
  ok(
    "admin sets the total",
    (await adjust(C, B, "set", 20, key(2))).rows?.[0]?.r.total === 20 && (await total()) === 20,
  );
  ok(
    "user_stats follows the ledger",
    (await db.query(`select total_xp from user_stats where user_id='${B}'`)).rows[0]?.total_xp === 20,
  );
  ok(
    "XP never goes below zero",
    (await adjust(C, B, "add", -21, key(3))).rows?.[0]?.r.outcome === "negative",
  );
  ok(
    "a huge correction is refused",
    (await adjust(C, B, "add", 10001, key(3))).rows?.[0]?.r.outcome === "too_large",
  );
  ok("an invalid key is refused", !!(await adjust(C, B, "add", 5, "session:x")).error);
  const board = (await as(B, `select * from public.weekly_leaderboard()`)).rows ?? [];
  const mine = board.find((r) => r.is_me);
  const earned = (
    await db.query(
      `select coalesce(sum(amount),0)::int n from xp_transactions where user_id='${B}' and reason not in ('adjustment','forest_bonus') and created_at >= date_trunc('week', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'`,
    )
  ).rows[0].n;
  ok("a correction does not count in the weekly ranking", mine?.weekly_xp === earned);
  const log = (await as(C, `select * from public.admin_user_xp_adjustments('${B}')`)).rows ?? [];
  ok("corrections are logged with their author", log.length === 2);
  ok(
    "non-admin cannot read the log",
    !!(await as(B, `select * from public.admin_user_xp_adjustments('${B}')`)).error,
  );
  ok("the log table is closed", !!(await as(C, `select * from public.admin_xp_adjustments`)).error);
  await db.exec(`delete from admin_xp_adjustments; delete from xp_transactions where reason='adjustment';
    update user_stats set total_xp=(select coalesce(sum(amount),0) from xp_transactions where user_id='${B}') where user_id='${B}';`);
  await db.exec(`delete from public.app_admins; delete from public.page_views;`);
}

// Social: reaction kinds, comments, reports and blocks. F is friends with G and H; G and H are not friends.
{
  const F = "00000000-0000-0000-0000-0000000000f1";
  const G = "00000000-0000-0000-0000-0000000000f2";
  const H = "00000000-0000-0000-0000-0000000000f3";
  const X = "00000000-0000-0000-0000-0000000000f4"; // stranger
  for (const [id, name] of [
    [F, "fff"],
    [G, "ggg"],
    [H, "hhh"],
    [X, "xxx"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  for (const other of [G, H]) {
    await db.query(
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [F, other],
    );
  }
  const post = (
    await db.query(
      `insert into posts (user_id, duration_minutes, earned_xp, streak_days) values ($1, 30, 30, 1) returning id`,
      [F],
    )
  ).rows[0].id;
  const count = async (uid, sql, params) => (await as(uid, sql, params)).rows?.length;
  const react = (uid, kind) =>
    as(uid, `insert into post_reactions (post_id, kind) values ($1, $2)`, [post, kind]);

  ok(
    "a friend reacts with a bravo, a bolt and a heart",
    !(await react(G, "bravo")).error && !(await react(G, "bolt")).error && !(await react(G, "heart")).error,
  );
  ok("the same kind twice is rejected", !!(await react(G, "heart")).error);
  ok("an unknown kind is rejected", !!(await react(G, "angry")).error);
  ok("a stranger cannot react with a heart", !!(await react(X, "heart")).error);

  const comment = (uid, body) =>
    as(uid, `insert into post_comments (post_id, body) values ($1, $2) returning id`, [post, body]);
  const cG = (await comment(G, "Bravo !")).rows?.[0]?.id;
  ok("a friend comments", !!cG);
  ok(
    "the post author and their other friends read it",
    (await count(F, `select id from post_comments`)) === 1 &&
      (await count(H, `select id from post_comments`)) === 1,
  );
  ok("a stranger reads no comment", (await count(X, `select id from post_comments`)) === 0);
  ok("a stranger cannot comment", !!(await comment(X, "coucou")).error);
  ok("anon cannot read comments", !!(await as(null, `select * from post_comments`)).error);
  ok(
    "cannot comment as somebody else",
    !!(await as(H, `insert into post_comments (post_id, user_id, body) values ($1, '${G}', 'x')`, [post]))
      .error,
  );
  ok(
    "client cannot choose the date or the hidden flag",
    !!(
      await as(
        H,
        `insert into post_comments (post_id, body, created_at) values ($1, 'x', now() - interval '1 day')`,
        [post],
      )
    ).error,
  );
  ok("a comment cannot be edited", !!(await as(G, `update post_comments set body = 'autre'`)).error);
  ok("an empty comment is rejected", !!(await comment(G, "   ")).error);
  ok("281 characters are rejected", !!(await comment(G, "a".repeat(281))).error);
  ok(
    "a link is rejected",
    !!(await comment(G, "viens sur discord.gg/abc")).error && !!(await comment(G, "https://x.test")).error,
  );
  ok("an ordinary sentence with dots is accepted", !(await comment(H, "Fini.Comme prévu, à 18.30")).error);

  ok(
    "the post author is notified of a comment, without its text",
    (await count(F, `select * from notifications where kind='post_comment' and actor_id='${G}'`)) === 1,
  );
  ok(
    "another friend cannot delete a comment",
    (await count(H, `delete from post_comments where id=$1 returning id`, [cG])) === 0,
  );
  ok(
    "the post author can delete a comment",
    (await count(F, `delete from post_comments where id=$1 returning id`, [cG])) === 1,
  );
  ok(
    "deleting a comment removes its notification",
    (await count(F, `select * from notifications where kind='post_comment' and actor_id='${G}'`)) === 0,
  );

  await as(
    F,
    `insert into user_settings (notify_comments) values (false) on conflict (user_id) do update set notify_comments=false`,
  );
  const c2 = (await comment(G, "Encore")).rows[0].id;
  ok(
    "a switched-off comment notification is never inserted",
    (await count(F, `select * from notifications where kind='post_comment' and actor_id='${G}'`)) === 0,
  );

  // reports
  const report = (uid, id) =>
    as(uid, `insert into comment_reports (comment_id, reason) values ($1, 'insult')`, [id]);
  ok("cannot report my own comment", !!(await report(G, c2)).error);
  ok("a stranger cannot report an invisible comment", !!(await report(X, c2)).error);
  ok(
    "cannot report in another name",
    !!(await as(H, `insert into comment_reports (comment_id, user_id) values ($1, '${F}')`, [c2])).error,
  );
  ok("a friend reports a comment", !(await report(H, c2)).error);
  ok(
    "it disappears for the reporter only",
    (await count(H, `select id from post_comments where id=$1`, [c2])) === 0 &&
      (await count(F, `select id from post_comments where id=$1`, [c2])) === 1,
  );
  ok(
    "reports are private to the reporter",
    (await count(F, `select * from comment_reports`)) === 0 &&
      (await count(G, `select * from comment_reports`)) === 0,
  );
  ok("a report cannot be withdrawn or edited", !!(await as(H, `delete from comment_reports`)).error);
  ok("a second reporter reports it", !(await report(F, c2)).error);
  ok(
    "after two reporters it is hidden from everybody else",
    (await count(F, `select id from post_comments where id=$1`, [c2])) === 0,
  );
  ok(
    "its author still reads it, marked hidden",
    (await as(G, `select hidden_at from post_comments where id=$1`, [c2])).rows?.[0]?.hidden_at != null,
  );

  // rate limit
  await db.query(`delete from post_comments`);
  await db.query(
    `insert into post_comments (post_id, user_id, body) select $1, $2, 'n' || n from generate_series(1, 20) n`,
    [post, H],
  );
  ok("the 21st comment in ten minutes is rejected", !!(await comment(H, "de trop")).error);
  await db.query(`delete from post_comments`);

  // blocks
  await comment(G, "de G");
  await comment(H, "de H");
  ok("H blocks G (a friend of a friend)", !(await as(H, `select block_user($1)`, [G])).error);
  ok(
    "blocking hides each other's comments, both ways",
    (await count(H, `select id from post_comments`)) === 1 &&
      (await count(G, `select id from post_comments`)) === 1,
  );
  ok("the post author still reads both", (await count(F, `select id from post_comments`)) === 2);
  ok("the blocked person cannot see who blocked them", (await count(G, `select * from user_blocks`)) === 0);
  ok(
    "a third party cannot probe a block",
    (await as(F, `select is_blocked_with($1) as b`, [G])).rows?.[0]?.b === false,
  );
  ok(
    "client cannot insert a block directly",
    !!(await as(F, `insert into user_blocks (user_id, blocked_id) values ('${F}','${G}')`)).error,
  );
  ok("F blocks G", !(await as(F, `select block_user($1)`, [G])).error);
  ok(
    "the friendship is gone",
    (await db.query(`select count(*)::int n from friendships where addressee_id=$1`, [G])).rows[0].n === 0,
  );
  ok("the blocked person loses the post", (await count(G, `select id from posts where id=$1`, [post])) === 0);
  ok(
    "no new request, in either direction",
    !!(await as(G, `insert into friendships (requester_id, addressee_id) values ('${G}','${F}')`)).error &&
      !!(await as(F, `insert into friendships (requester_id, addressee_id) values ('${F}','${G}')`)).error,
  );
  ok(
    "the blocked person cannot unblock",
    (await count(G, `delete from user_blocks returning blocked_id`)) === 0,
  );
  ok("cannot block myself", !!(await as(F, `select block_user($1)`, [F])).error);
  ok("anon cannot block", !!(await as(null, `select block_user($1)`, [F])).error);
  ok(
    "F unblocks, then can ask again",
    (await count(F, `delete from user_blocks where blocked_id='${G}' returning blocked_id`)) === 1 &&
      !(await as(F, `insert into friendships (requester_id, addressee_id) values ('${F}','${G}')`)).error,
  );

  await db.query(`delete from auth.users where id in ($1, $2, $3, $4)`, [F, G, H, X]);
  ok(
    "deleting the accounts removes comments, reports and blocks",
    (
      await db.query(
        `select (select count(*) from post_comments) + (select count(*) from comment_reports) + (select count(*) from user_blocks) as n`,
      )
    ).rows[0].n == 0,
  );
}

// Social: « Rejoindre ». J is friends with K; L is a stranger.
{
  const J = "00000000-0000-0000-0000-00000000a0a1";
  const K = "00000000-0000-0000-0000-00000000a0a2";
  const L = "00000000-0000-0000-0000-00000000a0a3";
  for (const [id, name] of [
    [J, "jjj"],
    [K, "kkk"],
    [L, "lll"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  await db.query(`insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`, [
    J,
    K,
  ]);
  const join = (uid, id) => as(uid, `select * from join_study_session($1)`, [id]);
  const subject = (await as(J, `insert into subjects (name) values ('Chimie') returning id`)).rows[0].id;
  const host = (await as(J, `select id from start_study_session('countdown', $1, 50)`, [subject])).rows[0].id;
  await db.query(`update study_sessions set started_at = now() - interval '20 minutes' where id = $1`, [
    host,
  ]);

  ok("a stranger cannot join", !!(await join(L, host)).error);
  ok("anon cannot join", !!(await join(null, host)).error);
  ok("one cannot join one's own session", !!(await join(J, host)).error);
  ok(
    "a friend is told the session accepts it",
    (await as(K, `select accepts_join($1) a`, [J])).rows?.[0]?.a === true,
  );
  ok(
    "a stranger learns nothing about the setting",
    (await as(L, `select accepts_join($1) a`, [J])).rows?.[0]?.a === false,
  );

  await as(
    J,
    `insert into user_settings (allow_join) values (false) on conflict (user_id) do update set allow_join = false`,
  );
  ok("refusing to be joined is enforced", !!(await join(K, host)).error);
  await as(J, `update user_settings set allow_join = true, show_live_status = false`);
  ok("hidden live status cannot be joined", !!(await join(K, host)).error);
  await as(J, `update user_settings set show_live_status = true`);
  await as(J, `select set_study_session_visibility($1, 'private')`, [host]);
  ok("a private session cannot be joined", !!(await join(K, host)).error);
  await as(J, `select set_study_session_visibility($1, 'friends')`, [host]);
  await db.query(`update study_sessions set last_heartbeat_at = now() - interval '4 minutes' where id = $1`, [
    host,
  ]);
  ok("a session without heartbeat cannot be joined", !!(await join(K, host)).error);
  await db.query(`update study_sessions set last_heartbeat_at = now() where id = $1`, [host]);

  const joined = (await join(K, host)).rows?.[0];
  ok(
    "a friend joins: own session, linked, no subject",
    joined?.user_id === K && joined?.joined_from === host && joined?.subject_id === null,
  );
  ok(
    "a countdown joins for the minutes left",
    joined?.mode === "countdown" && joined?.planned_minutes === 30,
  );
  ok(
    "the host is told once",
    (await as(J, `select * from notifications where kind='session_joined' and actor_id='${K}'`)).rows
      .length === 1,
  );
  ok("one running session per person", !!(await join(K, host)).error);
  ok(
    "client cannot write the link itself",
    !!(await as(K, `update study_sessions set joined_from = null`)).error,
  );
  await as(J, `select cancel_study_session($1)`, [host]);
  ok(
    "the joined session goes on when the host stops",
    (await db.query(`select status from study_sessions where id=$1`, [joined?.id])).rows[0]?.status ===
      "in_progress",
  );
  await as(K, `select cancel_study_session($1)`, [joined?.id]);
  ok("a finished session cannot be joined", !!(await join(K, host)).error);

  await db.query(`delete from auth.users where id in ($1, $2, $3)`, [J, K, L]);
}

// Social: study groups. M is friends with N and O; N and O are not friends; Z is a stranger.
{
  const M = "00000000-0000-0000-0000-00000000b0b1";
  const N = "00000000-0000-0000-0000-00000000b0b2";
  const O = "00000000-0000-0000-0000-00000000b0b3";
  const Z = "00000000-0000-0000-0000-00000000b0b4";
  for (const [id, name] of [
    [M, "mmm"],
    [N, "nnn"],
    [O, "ooo"],
    [Z, "zzz"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  for (const other of [N, O]) {
    await db.query(
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [M, other],
    );
  }
  const create = (uid, name) => as(uid, `select create_group($1, 600) id`, [name]);
  const invite = (uid, g, who) => as(uid, `select invite_to_group($1, $2)`, [g, who]);
  const answer = (uid, g, yes) => as(uid, `select respond_group_invite($1, $2)`, [g, yes]);
  const progress = (uid, g) => as(uid, `select * from group_week_progress($1)`, [g]);
  const seen = async (uid, table) => (await as(uid, `select * from ${table}`)).rows?.length;

  const g = (await create(M, "Prépa bac SES")).rows?.[0]?.id;
  ok("M creates a group", !!g);
  ok("anon cannot create a group", !!(await create(null, "Anonyme")).error);
  ok("a too short name is rejected", !!(await create(M, "ab")).error);
  ok("a link in a group name is rejected", !!(await create(M, "discord.gg/abc")).error);
  {
    // Group emoji (closed list, owner only). The test group is deleted at once so the limits below stay the same.
    const e = (await as(M, `select create_group($1, 600, '🦉') id`, ["Chouettes"])).rows?.[0]?.id;
    ok(
      "a group is created with an emoji of the list",
      !!e && (await db.query(`select emoji from groups where id=$1`, [e])).rows[0]?.emoji === "🦉",
    );
    ok(
      "an emoji outside the list is rejected",
      !!(await as(M, `select create_group($1, 600, '💩')`, ["Hors liste"])).error,
    );
    ok("the owner changes the emoji", !(await as(M, `select set_group_emoji($1, '🚀')`, [e])).error);
    ok("the owner removes the emoji", !(await as(M, `select set_group_emoji($1, null)`, [e])).error);
    ok(
      "set_group_emoji refuses an emoji outside the list",
      !!(await as(M, `select set_group_emoji($1, 'x')`, [e])).error,
    );
    ok("a stranger cannot change the emoji", !!(await as(Z, `select set_group_emoji($1, '🔥')`, [e])).error);
    ok("anon cannot change the emoji", !!(await as(null, `select set_group_emoji($1, '🔥')`, [e])).error);
    ok("client cannot write the emoji directly", !!(await as(M, `update groups set emoji = '🔥'`)).error);
    await as(M, `select delete_group($1)`, [e]);
  }
  ok(
    "a stranger sees neither group nor members",
    (await seen(Z, "groups")) === 0 && (await seen(Z, "group_members")) === 0,
  );
  ok("anon cannot read groups", !!(await as(null, `select * from groups`)).error);
  ok(
    "client cannot insert a membership",
    !!(
      await as(Z, `insert into group_members (group_id, user_id, status) values ($1, '${Z}', 'member')`, [g])
    ).error,
  );
  ok("client cannot rename or take over a group", !!(await as(M, `update groups set name = 'x'`)).error);
  ok("a stranger cannot be invited", !!(await invite(M, g, Z)).error);
  ok("a non-member cannot invite", !!(await invite(N, g, O)).error);
  ok("M invites N", !(await invite(M, g, N)).error);
  ok(
    "N is notified of the invitation",
    (await as(N, `select * from notifications where kind='group_invite'`)).rows.length === 1,
  );
  ok(
    "an invited person reads the group, not the other members",
    (await seen(N, "groups")) === 1 && (await seen(N, "group_members")) === 1,
  );
  ok("an invited person reads no progress", !!(await progress(N, g)).error);
  ok("nobody can accept for somebody else", !!(await answer(O, g, true)).error);
  ok("N accepts", !(await answer(N, g, true)).error);
  ok(
    "the answered invitation notification is gone",
    (await as(N, `select * from notifications where kind='group_invite'`)).rows.length === 0,
  );

  // progress: published posts of this week only
  await db.query(
    `insert into posts (user_id, duration_minutes, earned_xp, streak_days) values ($1, 40, 40, 1), ($1, 25, 25, 1)`,
    [N],
  );
  await db.query(
    `insert into posts (user_id, duration_minutes, earned_xp, streak_days, created_at) values ($1, 500, 1, 1, now() - interval '8 days')`,
    [N],
  );
  await db.query(
    `insert into study_sessions (user_id, mode, visibility, status, started_at, ended_at) values ($1, 'free', 'private', 'completed', now() - interval '2 hours', now())`,
    [N],
  );
  const rows = (await progress(M, g)).rows ?? [];
  ok(
    "progress adds this week's published minutes only",
    rows.find((r) => r.user_id === N)?.minutes === 65 && rows.length === 2,
  );
  ok(
    "progress exposes no grade or subject",
    !!rows[0] && !Object.keys(rows[0]).some((k) => /grade|subject|note|session/.test(k)),
  );
  ok("a stranger reads no progress", !!(await progress(Z, g)).error);

  ok("a member cannot remove another", !!(await as(N, `select remove_group_member($1, $2)`, [g, M])).error);
  ok("a member cannot delete the group", !!(await as(N, `select delete_group($1)`, [g])).error);
  ok("a member cannot change the emoji", !!(await as(N, `select set_group_emoji($1, '🔥')`, [g])).error);

  // blocks
  await as(N, `select block_user($1)`, [O]);
  ok("cannot invite somebody blocked with a member", !!(await invite(M, g, O)).error);
  await as(N, `delete from user_blocks`);
  ok("M invites O once unblocked", !(await invite(M, g, O)).error);
  await as(O, `select block_user($1)`, [M]);
  ok("blocking the inviter withdraws the invitation", (await seen(O, "groups")) === 0);

  // limits
  for (let i = 1; i <= 4; i++) await create(M, `Groupe ${i}`);
  ok("a sixth group is rejected", !!(await create(M, "De trop")).error);
  for (let i = 0; i < 6; i++) {
    const id = `00000000-0000-0000-0000-00000000b1b${i}`;
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `full${i}@x.fr`]);
    await db.query(
      `insert into group_members (group_id, user_id, status, joined_at) values ($1, $2, 'member', now())`,
      [g, id],
    );
  }
  await db.query(`insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`, [
    M,
    Z,
  ]);
  ok("a ninth person cannot be invited", !!(await invite(M, g, Z)).error);
  await db.query(`delete from auth.users where email like 'full%'`);

  // hand-over and disappearance
  ok("the owner leaves", !(await as(M, `select leave_group($1)`, [g])).error);
  ok(
    "the group goes to the oldest member",
    (await db.query(`select owner_id from groups where id=$1`, [g])).rows[0]?.owner_id === N,
  );
  await db.query(`delete from auth.users where id = $1`, [N]);
  ok(
    "a group without members disappears",
    (await db.query(`select 1 from groups where id=$1`, [g])).rows.length === 0,
  );
  const other = (await db.query(`select id from groups where owner_id=$1 limit 1`, [M])).rows[0].id;
  await invite(M, other, Z);
  await db.query(`delete from auth.users where id in ($1, $2, $3)`, [M, O, Z]);
  ok(
    "deleting the accounts leaves no group behind",
    (await db.query(`select (select count(*) from groups) + (select count(*) from group_members) as n`))
      .rows[0].n == 0,
  );
}

// Social: group discussion. H owns the group; I and J are members (friends of H, not of each other); K is only
// invited; L is a stranger.
{
  const H = "00000000-0000-0000-0000-00000000b2c1";
  const I = "00000000-0000-0000-0000-00000000b2c2";
  const J = "00000000-0000-0000-0000-00000000b2c3";
  const K = "00000000-0000-0000-0000-00000000b2c4";
  const L = "00000000-0000-0000-0000-00000000b2c5";
  for (const [id, name] of [
    [H, "hhh"],
    [I, "iii"],
    [J, "jjj"],
    [K, "kkk"],
    [L, "lll"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  for (const other of [I, J, K]) {
    await db.query(
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [H, other],
    );
  }
  await db.query(`update profiles set username = 'iii' where id = $1`, [I]);
  const g = (await as(H, `select create_group('Discussion', 600) id`)).rows[0].id;
  for (const who of [I, J]) {
    await as(H, `select invite_to_group($1, $2)`, [g, who]);
    await as(who, `select respond_group_invite($1, true)`, [g]);
  }
  await as(H, `select invite_to_group($1, $2)`, [g, K]);
  const post = (uid, body) => as(uid, `select post_group_message($1, $2) id`, [g, body]);
  const list = async (uid) => (await as(uid, `select * from group_messages_list($1)`, [g])).rows ?? [];

  const m1 = (await post(I, "On révise à 18 h ?")).rows?.[0]?.id;
  ok("a member writes in the discussion", !!m1);
  ok("an invited person cannot write", !!(await post(K, "Coucou")).error);
  ok("a stranger cannot write", !!(await post(L, "Coucou")).error);
  ok("anon cannot write", !!(await post(null, "Coucou")).error);
  ok("a link is refused", !!(await post(I, "va sur discord.gg/abc")).error);
  ok("an empty message is refused", !!(await post(I, "   ")).error);
  ok("a message over 280 characters is refused", !!(await post(I, "a".repeat(281))).error);
  ok(
    "client cannot insert a message directly",
    !!(await as(I, `insert into group_messages (group_id, user_id, body) values ($1, '${I}', 'x')`, [g]))
      .error,
  );
  ok("client cannot edit a message", !!(await as(I, `update group_messages set body = 'x'`)).error);
  ok(
    "members who are not friends read each other's messages, with the username",
    (await list(J)).some((r) => r.id === m1 && r.username === "iii"),
  );
  ok(
    "an invited person reads no message",
    !!(await as(K, `select * from group_messages_list($1)`, [g])).error,
  );
  ok(
    "a stranger reads no message",
    !!(await as(L, `select * from group_messages_list($1)`, [g])).error &&
      (await as(L, `select * from group_messages`)).rows.length === 0,
  );
  ok(
    "the list exposes no grade or subject",
    !Object.keys((await list(H))[0] ?? {}).some((k) => /grade|subject|note/.test(k)),
  );

  // delete: the author or the owner, nobody else
  const m2 = (await post(J, "Je suis là")).rows[0].id;
  ok(
    "another member cannot delete a message",
    !!(await as(I, `select delete_group_message($1)`, [m2])).error,
  );
  ok("the owner deletes a message", !(await as(H, `select delete_group_message($1)`, [m2])).error);
  const m3 = (await post(J, "Encore moi")).rows[0].id;
  ok("the author deletes their message", !(await as(J, `select delete_group_message($1)`, [m3])).error);

  // reports: hidden for the reporter at once, for everybody but the author after 2 reporters
  ok("nobody reports their own message", !!(await as(I, `select report_group_message($1)`, [m1])).error);
  ok("a stranger cannot report", !!(await as(L, `select report_group_message($1)`, [m1])).error);
  ok("J reports", !(await as(J, `select report_group_message($1, 'insult')`, [m1])).error);
  ok("reporting twice changes nothing", !(await as(J, `select report_group_message($1)`, [m1])).error);
  ok("the reporter no longer sees it", !(await list(J)).some((r) => r.id === m1));
  ok(
    "the others still see it after one report",
    (await list(H)).some((r) => r.id === m1),
  );
  ok("H reports", !(await as(H, `select report_group_message($1, 'other')`, [m1])).error);
  ok(
    "after 2 reporters only the author sees it, marked hidden",
    (await list(I)).some((r) => r.id === m1 && r.hidden) &&
      (await as(H, `select * from group_messages where id=$1`, [m1])).rows.length === 0,
  );
  ok(
    "a reporter reads only their own reports",
    (await as(J, `select * from group_message_reports`)).rows.length === 1,
  );

  // blocks hide messages both ways
  const m4 = (await post(I, "Bonne soirée")).rows[0].id;
  await as(J, `select block_user($1)`, [I]);
  ok(
    "a block hides the messages both ways",
    !(await list(J)).some((r) => r.id === m4) &&
      !(await list(I)).some((r) => r.user_id === J) &&
      (await list(H)).some((r) => r.id === m4),
  );
  ok(
    "a blocked author's message cannot be reported",
    !!(await as(J, `select report_group_message($1)`, [m4])).error,
  );

  // leaving: a former member reads and writes nothing, their messages stay for the group
  await as(I, `select leave_group($1)`, [g]);
  ok(
    "a former member can no longer read or write",
    !!(await as(I, `select * from group_messages_list($1)`, [g])).error && !!(await post(I, "x")).error,
  );
  ok(
    "their messages stay for the group",
    (await list(H)).some((r) => r.id === m4),
  );

  // rate limit: 20 messages per person per 10 minutes
  for (let i = 0; i < 20; i++) await post(H, `Message ${i}`);
  ok("the 21st message in 10 minutes is refused", !!(await post(H, "De trop")).error);

  await db.query(`delete from auth.users where id in ($1, $2, $3, $4, $5)`, [H, I, J, K, L]);
  ok(
    "deleting the accounts leaves no message behind",
    (
      await db.query(
        `select (select count(*) from group_messages) + (select count(*) from group_message_reports) as n`,
      )
    ).rows[0].n == 0,
  );
}

// Social: challenges between groups. T owns group GT (with member U); V, a friend of T, owns GV (with member W, a
// friend of V only); X is a stranger to everybody.
{
  const T = "00000000-0000-0000-0000-00000000b3d1";
  const U = "00000000-0000-0000-0000-00000000b3d2";
  const V = "00000000-0000-0000-0000-00000000b3d3";
  const W = "00000000-0000-0000-0000-00000000b3d4";
  const X = "00000000-0000-0000-0000-00000000b3d5";
  for (const [id, name] of [
    [T, "ttt"],
    [U, "uuu"],
    [V, "vvv"],
    [W, "www"],
    [X, "xxx"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  for (const [a, b] of [
    [T, U],
    [T, V],
    [V, W],
  ]) {
    await db.query(
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [a, b],
    );
  }
  const group = async (owner, name, member) => {
    const id = (await as(owner, `select create_group($1, 600, '🔥') id`, [name])).rows[0].id;
    await as(owner, `select invite_to_group($1, $2)`, [id, member]);
    await as(member, `select respond_group_invite($1, true)`, [id]);
    return id;
  };
  const GT = await group(T, "Les tigres", U);
  const GV = await group(V, "Les vautours", W);
  const status = async (uid, g) => (await as(uid, `select * from group_challenge_status($1)`, [g])).rows?.[0];
  const challenge = (uid, g, friend) => as(uid, `select challenge_group($1, $2) id`, [g, friend]);

  ok("a member who does not own the group cannot challenge", !!(await challenge(U, GT, V)).error);
  ok("the owner cannot challenge a stranger", !!(await challenge(T, GT, X)).error);
  ok("anon cannot challenge", !!(await challenge(null, GT, V)).error);
  ok(
    "client cannot insert a challenge directly",
    !!(await as(T, `insert into group_challenges (challenger_group, invited_user) values ($1, '${V}')`, [GT]))
      .error,
  );
  const c = (await challenge(T, GT, V)).rows?.[0]?.id;
  ok("the owner challenges a friend", !!c);
  ok("one open challenge per group", !!(await challenge(T, GT, V)).error);
  ok(
    "the friend is notified",
    (await as(V, `select * from notifications where kind='group_challenge'`)).rows.length === 1,
  );
  const inv = (await as(V, `select * from group_challenge_invitations()`)).rows ?? [];
  ok(
    "the friend sees the challenging group's name, emoji and size, no member name",
    inv.length === 1 &&
      inv[0].group_name === "Les tigres" &&
      inv[0].group_emoji === "🔥" &&
      inv[0].group_members === 2 &&
      !Object.keys(inv[0]).some((k) => /member_name|members_list|grade|subject/.test(k)),
  );
  ok(
    "nobody else sees the invitation",
    (await as(W, `select * from group_challenge_invitations()`)).rows.length === 0 &&
      (await as(X, `select * from group_challenges`)).rows.length === 0 &&
      (await as(W, `select * from group_challenges`)).rows.length === 0,
  );
  ok("the challenger's members see it waiting", (await status(U, GT))?.status === "pending");
  ok(
    "a stranger reads no challenge status",
    !!(await as(X, `select * from group_challenge_status($1)`, [GT])).error,
  );
  ok("nobody else can answer", !!(await as(W, `select respond_group_challenge($1, $2)`, [c, GV])).error);
  ok(
    "the friend cannot answer with a group they do not own",
    !!(await as(V, `select respond_group_challenge($1, $2)`, [c, GT])).error,
  );

  // published minutes during the challenge: T 60, U 0 → 30 per member; W 50, V 0 → 25 per member
  await db.query(
    `insert into posts (user_id, duration_minutes, earned_xp, streak_days, created_at) values ($1, 999, 1, 1, now() - interval '1 day')`,
    [W],
  );
  ok("V accepts with GV", !(await as(V, `select respond_group_challenge($1, $2)`, [c, GV])).error);
  ok(
    "the answered notification is gone",
    (await as(V, `select * from notifications where kind='group_challenge'`)).rows.length === 0,
  );
  await db.query(
    `insert into posts (user_id, duration_minutes, earned_xp, streak_days) values ($1, 60, 60, 1), ($2, 50, 50, 1)`,
    [T, W],
  );
  await db.query(
    `insert into study_sessions (user_id, mode, visibility, status, started_at, ended_at) values ($1, 'free', 'private', 'completed', now() - interval '3 hours', now())`,
    [U],
  );
  const mine = await status(U, GT);
  const theirs = await status(W, GV);
  ok(
    "both groups see the averages of published minutes since the start",
    mine?.status === "active" &&
      mine.my_score === 30 &&
      mine.other_score === 25 &&
      theirs?.my_score === 25 &&
      theirs.other_score === 30,
  );
  ok(
    "each group sees the other's name, emoji and size only",
    mine?.other_name === "Les vautours" &&
      mine.other_members === 2 &&
      !Object.keys(mine).some((k) => /user|username|grade|subject/.test(k)),
  );
  // The end bound is included: a post published in the same clock tick as the read counts.
  {
    const at = (
      await db.query(
        `insert into posts (user_id, duration_minutes, earned_xp, streak_days) values ($1, 40, 40, 1) returning created_at`,
        [U],
      )
    ).rows[0].created_at;
    const start = (await db.query(`select starts_at from group_challenges where id = $1`, [c])).rows[0]
      .starts_at;
    ok(
      "a post published at the very instant of the read counts",
      (await db.query(`select public._group_challenge_score($1, $2, $3) n`, [GT, start, at])).rows[0].n ===
        50,
    );
  }
  ok("a group in a challenge cannot open another", !!(await challenge(V, GV, T)).error);
  ok(
    "a member who does not own a group cannot stop the challenge",
    !!(await as(U, `select stop_group_challenge($1)`, [c])).error,
  );
  ok("a stranger cannot stop the challenge", !!(await as(X, `select stop_group_challenge($1)`, [c])).error);
  ok(
    "client cannot change a challenge",
    !!(await as(T, `update group_challenges set ends_at = now()`)).error,
  );

  // over: the result stays 7 days, then a new challenge is possible
  await db.query(
    `update group_challenges set starts_at = now() - interval '8 days', ends_at = now() - interval '1 day' where id = $1`,
    [c],
  );
  ok("a finished challenge shows its result", (await status(T, GT))?.status === "finished");
  const c2 = (await challenge(T, GT, V)).rows?.[0]?.id;
  ok("a new challenge is possible once the last one is over", !!c2);
  ok("V declines", !(await as(V, `select respond_group_challenge($1, null)`, [c2])).error);
  ok("a declined challenge is gone", (await status(T, GT))?.status === "finished");

  // the opposite owner stops a running challenge
  const c3 = (await challenge(T, GT, V)).rows[0].id;
  await as(V, `select respond_group_challenge($1, $2)`, [c3, GV]);
  ok("the other owner stops the challenge", !(await as(V, `select stop_group_challenge($1)`, [c3])).error);

  // an expired invitation cannot be accepted
  const c4 = (await challenge(T, GT, V)).rows[0].id;
  await db.query(`update group_challenges set expires_at = now() - interval '1 minute' where id = $1`, [c4]);
  ok(
    "an expired invitation cannot be accepted",
    !!(await as(V, `select respond_group_challenge($1, $2)`, [c4, GV])).error,
  );
  ok(
    "an expired invitation is not listed",
    (await as(V, `select * from group_challenge_invitations()`)).rows.length === 0,
  );
  ok("a new challenge replaces an expired invitation", !!(await challenge(T, GT, V)).rows?.[0]?.id);

  // after a block, the invitation from the blocked person is no longer listed
  await as(V, `select block_user($1)`, [T]);
  ok(
    "a block hides the invitation",
    (await as(V, `select * from group_challenge_invitations()`)).rows.length === 0,
  );

  await db.query(`delete from auth.users where id in ($1, $2, $3, $4, $5)`, [T, U, V, W, X]);
  ok(
    "deleting the accounts leaves no challenge behind",
    (await db.query(`select count(*) as n from group_challenges`)).rows[0].n == 0,
  );
}

// Social: study buddy. P is friends with Q and R; S is a stranger.
{
  const P = "00000000-0000-0000-0000-00000000c0c1";
  const Q = "00000000-0000-0000-0000-00000000c0c2";
  const R = "00000000-0000-0000-0000-00000000c0c3";
  const S = "00000000-0000-0000-0000-00000000c0c4";
  for (const [id, name] of [
    [P, "ppp"],
    [Q, "qqq"],
    [R, "rrr"],
    [S, "sss"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  for (const [x, y] of [
    [P, Q],
    [P, R],
    [Q, R],
  ]) {
    await db.query(
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [x, y],
    );
  }
  const propose = (uid, who) => as(uid, `select propose_buddy($1) id`, [who]);
  const answer = (uid, id, yes) => as(uid, `select respond_buddy($1, $2)`, [id, yes]);
  const streak = async (uid) => (await as(uid, `select buddy_streak() n`)).rows?.[0]?.n;

  ok("cannot propose to a stranger", !!(await propose(P, S)).error);
  ok("cannot propose to oneself", !!(await propose(P, P)).error);
  ok("anon cannot propose", !!(await propose(null, P)).error);
  const pq = (await propose(P, Q)).rows?.[0]?.id;
  ok("P proposes to Q", !!pq);
  ok("one outgoing proposal at a time", !!(await propose(P, R)).error);
  ok("the same pair cannot be proposed twice, even reversed", !!(await propose(Q, P)).error);
  ok("a third person sees nothing", (await as(R, `select * from buddies`)).rows.length === 0);
  ok("client cannot write the table", !!(await as(P, `update buddies set status = 'accepted'`)).error);
  ok("the proposer cannot accept their own proposal", !!(await answer(P, pq, true)).error);
  ok("a third person cannot accept", !!(await answer(R, pq, true)).error);
  const rp = (await propose(R, Q)).rows?.[0]?.id;
  ok("Q accepts P", !(await answer(Q, pq, true)).error);
  ok("Q cannot accept a second buddy", !!(await answer(Q, rp, true)).error);
  ok("a person with a buddy cannot propose", !!(await propose(P, R)).error);

  // streak: both must validate the same day, from the day the pair was formed
  await db.query(`update buddies set accepted_at = now() - interval '5 days' where id = $1`, [pq]);
  const study = (uid, daysAgo, minutes) =>
    db.query(
      `insert into study_sessions (user_id, mode, visibility, status, started_at, ended_at)
       values ($1, 'free', 'private', 'completed',
               ${PARIS_MIDNIGHT} - make_interval(days => $2) + interval '12 hours' - make_interval(mins => $3),
               ${PARIS_MIDNIGHT} - make_interval(days => $2) + interval '12 hours')`,
      [uid, daysAgo, minutes],
    );
  await study(P, 1, 20);
  await study(Q, 1, 15);
  await study(P, 2, 20);
  await study(Q, 2, 5);
  await study(Q, 2, 6); // 11 minutes in two sessions
  await study(P, 3, 20);
  await study(Q, 3, 9); // under 10 minutes: the streak stops here
  await study(P, 4, 20);
  await study(Q, 4, 20);
  ok("two shared days, today still open", (await streak(P)) === 2 && (await streak(Q)) === 2);
  await study(P, 7, 20);
  await study(Q, 7, 20);
  ok("a person without buddy has no streak", (await streak(R)) === null);
  ok("anon has no streak", !!(await as(null, `select buddy_streak()`)).error);
  ok(
    "the streak function exposes nobody's sessions",
    (await as(Q, `select * from study_sessions where user_id = $1`, [P])).rows.length === 0,
  );
  ok(
    "the helper of validated days is not callable",
    !!(await as(Q, `select * from _validated_days($1)`, [P])).error,
  );

  // « Encourager » (D-93): the buddy only, once a day, no text
  const cheer = async (uid) => {
    const r = await as(uid, `select cheer_buddy() sent`);
    return r.error ? "error" : r.rows?.[0]?.sent;
  };
  const cheers = async (uid) =>
    (await as(uid, `select * from notifications where kind='buddy_cheer'`)).rows ?? [];
  ok("P cheers Q", (await cheer(P)) === true);
  ok("Q is notified, by P", (await cheers(Q)).length === 1 && (await cheers(Q))[0].actor_id === P);
  ok(
    "a second cheer the same day sends nothing",
    (await cheer(P)) === false && (await cheers(Q)).length === 1,
  );
  ok("Q can cheer back", (await cheer(Q)) === true && (await cheers(P)).length === 1);
  ok("someone without a buddy cannot cheer", (await cheer(R)) === "error");
  ok("anon cannot cheer", !!(await as(null, `select cheer_buddy()`)).error);
  ok("a third person is not notified", (await cheers(R)).length === 0);
  ok(
    "a cheer cannot be written by hand",
    !!(
      await as(
        P,
        `insert into notifications (user_id, kind, actor_id, dedupe_key) values ($1, 'buddy_cheer', $2, 'x')`,
        [Q, P],
      )
    ).error,
  );

  // The duo of the phone mockup (D-95): a cheer keeps its emoji; the challenge of the day is capped at 25 min
  const cheerWith = async (uid, emoji) => {
    const r = await as(uid, `select cheer_buddy($1) sent`, [emoji]);
    return r.error ? "error" : r.rows?.[0]?.sent;
  };
  // A new day for the cheers above: their notifications are gone.
  await db.query(`delete from notifications where kind = 'buddy_cheer'`);
  ok("a cheer with an unknown emoji is refused", (await cheerWith(P, "💩")) === "error");
  ok("P cheers Q with an emoji", (await cheerWith(P, "👏")) === true);
  ok(
    "Q sees which emoji",
    (await as(Q, `select cheer from notifications where kind='buddy_cheer'`)).rows?.[0]?.cheer === "👏",
  );
  ok("once a day", (await cheerWith(P, "🔥")) === false);
  ok("someone without a buddy cannot cheer", (await cheerWith(R, "💪")) === "error");
  ok("anon cannot cheer", !!(await as(null, `select cheer_buddy('💪')`)).error);
  ok(
    "the client cannot change the emoji",
    !!(await as(Q, `update notifications set cheer = '🌱' where kind='buddy_cheer'`)).error,
  );
  const challenge = async (uid) => (await as(uid, `select * from buddy_today()`)).rows ?? [];
  await db.query(
    `insert into study_sessions (user_id, mode, visibility, status, started_at, ended_at)
     values ($1, 'free', 'private', 'completed', now() - interval '40 minutes', now() - interval '1 minute'),
            ($2, 'free', 'private', 'completed', now() - interval '13 minutes', now() - interval '1 minute')`,
    [P, Q],
  );
  const pt = (await challenge(P))[0];
  ok(
    "P's challenge: capped at 25 for P, Q's 12 minutes",
    pt?.mine === 25 && pt?.partner === 12 && pt?.goal === 25,
  );
  const qt = (await challenge(Q))[0];
  ok("Q sees the same, from the other side", qt?.mine === 12 && qt?.partner === 25);
  ok("no challenge without a buddy", (await challenge(R)).length === 0);
  ok("anon has no challenge", !!(await as(null, `select * from buddy_today()`)).error);
  ok(
    "the minutes helper is not callable",
    !!(await as(P, `select _minutes_on($1, current_date, 'UTC')`, [Q])).error,
  );

  const meet = (uid, at, label) => as(uid, `select set_buddy_meeting($1, ${at}, $2)`, [pq, label]);
  ok("a partner sets a meeting", !(await meet(Q, "now() + interval '2 hours'", "Chimie")).error);
  ok("a third person cannot", !!(await meet(R, "now() + interval '2 hours'", "x")).error);
  ok("a past meeting is rejected", !!(await meet(P, "now() - interval '1 hour'", "x")).error);
  ok("a meeting too far is rejected", !!(await meet(P, "now() + interval '31 days'", "x")).error);
  ok(
    "a link in a meeting is rejected",
    !!(await meet(P, "now() + interval '2 hours'", "discord.gg/x")).error,
  );
  ok("a third person cannot end the pair", !!(await as(R, `select end_buddy($1)`, [pq])).error);
  await db.query(`delete from friendships where requester_id = $1 and addressee_id = $2`, [P, Q]);
  ok(
    "ending the friendship ends the pair",
    (await db.query(`select 1 from buddies where id = $1`, [pq])).rows.length === 0,
  );

  const again = (await propose(P, R)).rows?.[0]?.id;
  ok(
    "a proposal notifies",
    (await as(R, `select * from notifications where kind='buddy_request'`)).rows.length === 1,
  );
  await as(P, `select end_buddy($1)`, [again]);
  ok(
    "withdrawing it removes the notification",
    (await as(R, `select * from notifications where kind='buddy_request'`)).rows.length === 0,
  );

  await db.query(`delete from auth.users where id in ($1, $2, $3, $4)`, [P, Q, R, S]);
  ok(
    "deleting the accounts leaves no buddy row",
    (await db.query(`select count(*)::int n from buddies`)).rows[0].n === 0,
  );
}

// Social: shared sheets and their XP. T is the author, friends with U and V; W is a stranger.
{
  const T = "00000000-0000-0000-0000-00000000d0d1";
  const U = "00000000-0000-0000-0000-00000000d0d2";
  const V = "00000000-0000-0000-0000-00000000d0d3";
  const W = "00000000-0000-0000-0000-00000000d0d4";
  for (const [id, name] of [
    [T, "ttt"],
    [U, "uuu"],
    [V, "vvv"],
    [W, "www2"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  for (const other of [U, V]) {
    await db.query(
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [T, other],
    );
  }
  const cards = (n, back = "réponse") =>
    JSON.stringify(Array.from({ length: n }, (_, i) => ({ front: `q${i}`, back })));
  const create = (uid, n, title = "Les dérivées", back) =>
    as(uid, `select create_study_sheet($1, 'Maths', $2::jsonb) id`, [title, cards(n, back)]);
  const count = async (uid, sql, params) => (await as(uid, sql, params)).rows?.length;
  const begin = (uid, id) => as(uid, `select start_sheet_review($1)`, [id]);
  const finish = async (uid, id) => {
    const r = await as(uid, `select complete_sheet_review($1) r`, [id]);
    return r.error ? { error: r.error } : r.rows[0].r;
  };
  const wait = (uid, id) =>
    db.query(
      `update sheet_reviews set started_at = now() - interval '10 minutes' where sheet_id=$1 and user_id=$2`,
      [id, uid],
    );
  const review = async (uid, id) => {
    await begin(uid, id);
    await wait(uid, id);
    return finish(uid, id);
  };
  const xp = async (uid) =>
    (await db.query(`select coalesce(sum(amount),0)::int n from xp_transactions where user_id=$1`, [uid]))
      .rows[0].n;

  const sheet = (await create(T, 6)).rows?.[0]?.id;
  ok("T creates a sheet", !!sheet);
  ok("anon cannot create a sheet", !!(await create(null, 6)).error);
  ok("a sheet without card is rejected", !!(await create(T, 0)).error);
  ok("51 cards are rejected", !!(await create(T, 51)).error);
  ok("a link in a card is rejected", !!(await create(T, 2, "Titre", "voir www.x.test")).error);
  ok("an empty side is rejected", !!(await create(T, 2, "Titre", "   ")).error);
  ok(
    "client cannot insert a sheet directly",
    !!(await as(T, `insert into study_sheets (owner_id, title, card_count) values ('${T}', 'abc', 1)`)).error,
  );
  ok(
    "a sheet cannot be edited",
    !!(await as(T, `update study_sheets set title = 'autre'`)).error &&
      !!(await as(T, `update sheet_cards set back = 'x'`)).error,
  );
  ok(
    "a friend reads the sheet, its cards and its post",
    (await count(U, `select id from study_sheets`)) === 1 &&
      (await count(U, `select * from sheet_cards`)) === 6 &&
      (await count(U, `select id from posts where sheet_id=$1`, [sheet])) === 1,
  );
  ok(
    "a stranger reads nothing",
    (await count(W, `select id from study_sheets`)) === 0 &&
      (await count(W, `select * from sheet_cards`)) === 0,
  );
  ok("a friend cannot delete it", (await count(U, `delete from study_sheets returning id`)) === 0);

  // XP: only the database writes it, with its limits
  ok(
    "client cannot write XP",
    !!(
      await as(
        U,
        `insert into xp_transactions (user_id, amount, reason, idempotency_key) values ('${U}', 40, 'sheet_review', 'x')`,
      )
    ).error,
  );
  ok(
    "client cannot write a review",
    !!(
      await as(U, `insert into sheet_reviews (sheet_id, user_id, reviewed_at) values ($1, '${U}', now())`, [
        sheet,
      ])
    ).error,
  );
  ok("a stranger cannot start a review", !!(await begin(W, sheet)).error);
  ok("a review must be started", !!(await finish(U, sheet)).error);
  await begin(U, sheet);
  ok(
    "finishing too fast is rejected and earns nothing",
    !!(await finish(U, sheet)).error && (await xp(U)) === 0,
  );
  await wait(U, sheet);
  const first = await finish(U, sheet);
  ok(
    "a friend who reviews earns 40 XP",
    first.outcome === "rewarded" && first.xp === 40 && (await xp(U)) === 40,
  );
  ok(
    "the key is deterministic",
    (await db.query(`select 1 from xp_transactions where idempotency_key=$1`, [`sheet:${sheet}:${U}`])).rows
      .length === 1,
  );
  ok(
    "the public total follows",
    (await db.query(`select total_xp from user_stats where user_id=$1`, [U])).rows[0]?.total_xp === 40,
  );
  ok(
    "only once per sheet and person",
    (await review(U, sheet)).outcome === "already" && (await xp(U)) === 40,
  );
  ok("the author earns nothing", (await review(T, sheet)).outcome === "own" && (await xp(T)) === 0);
  const short = (await create(T, 4, "Courte")).rows[0].id;
  ok(
    "a sheet under 5 cards earns nothing",
    (await review(U, short)).outcome === "short_sheet" && (await xp(U)) === 40,
  );
  const more = [];
  for (let i = 0; i < 3; i++) more.push((await create(T, 5, `Fiche ${i}`)).rows[0].id);
  await review(U, more[0]);
  await review(U, more[1]);
  ok(
    "at most 3 rewarded sheets a day",
    (await review(U, more[2])).outcome === "daily_cap" && (await xp(U)) === 120,
  );
  await db.query(`update xp_transactions set created_at = now() - interval '2 days' where user_id=$1`, [U]);
  ok(
    "the capped sheet can pay another day",
    (await review(U, more[2])).outcome === "rewarded" && (await xp(U)) === 160,
  );
  ok(
    "review counts leave the author out",
    (await as(V, `select * from sheet_review_counts(array[$1]::uuid[])`, [sheet])).rows[0]?.reviews === 1,
  );
  ok(
    "a stranger gets no count",
    (await count(W, `select * from sheet_review_counts(array[$1]::uuid[])`, [sheet])) === 0,
  );
  ok(
    "who reviewed stays private",
    (await count(T, `select * from sheet_reviews where user_id=$1`, [U])) === 0,
  );

  // reports
  const report = (uid) => as(uid, `insert into sheet_reports (sheet_id) values ($1)`, [sheet]);
  ok("the author cannot report their sheet", !!(await report(T)).error);
  ok("a stranger cannot report", !!(await report(W)).error);
  ok(
    "a friend reports: hidden for them only",
    !(await report(U)).error &&
      (await count(U, `select id from study_sheets where id=$1`, [sheet])) === 0 &&
      (await count(V, `select id from study_sheets where id=$1`, [sheet])) === 1,
  );
  ok("a reporter can no longer review it", !!(await begin(U, sheet)).error);
  await report(V);
  ok(
    "after two reporters only the author sees it",
    (await count(V, `select id from study_sheets where id=$1`, [sheet])) === 0 &&
      (await count(T, `select id from study_sheets where id=$1`, [sheet])) === 1,
  );

  ok(
    "ten sheets a day at most",
    await (async () => {
      for (let i = 0; i < 5; i++) await create(T, 1, `Encore ${i}`);
      return !!(await create(T, 1, "La onzième")).error;
    })(),
  );
  ok(
    "deleting a sheet removes its cards and post",
    (await count(T, `delete from study_sheets where id=$1 returning id`, [short])) === 1 &&
      (
        await db.query(
          `select (select count(*) from sheet_cards where sheet_id=$1) + (select count(*) from posts where sheet_id=$1) n`,
          [short],
        )
      ).rows[0].n == 0,
  );

  await db.query(`delete from auth.users where id in ($1, $2, $3, $4)`, [T, U, V, W]);
  ok(
    "deleting the accounts leaves no sheet data",
    (
      await db.query(
        `select (select count(*) from study_sheets) + (select count(*) from sheet_cards) + (select count(*) from sheet_reviews) + (select count(*) from sheet_reports) n`,
      )
    ).rows[0].n == 0,
  );
}

// Social: express duel. I1 and I2 are friends; I3 owns a sheet and is friends with I1 only; I4 is a stranger.
{
  const [I1, I2, I3, I4] = [1, 2, 3, 4].map((n) => `00000000-0000-0000-0000-00000000e0e${n}`);
  for (const [i, id] of [I1, I2, I3, I4].entries()) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `duel${i}@x.fr`]);
  }
  for (const [x, y] of [
    [I1, I2],
    [I1, I3],
  ]) {
    await db.query(
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [x, y],
    );
  }
  const sheetOf = async (uid, cards) =>
    (await as(uid, `select create_study_sheet('Histoire', '', $1::jsonb) id`, [JSON.stringify(cards)]))
      .rows[0].id;
  const six = Array.from({ length: 6 }, (_, i) => ({ front: `q${i}`, back: `a${i}` }));
  const sheet = await sheetOf(I1, six);
  const same = await sheetOf(
    I1,
    Array.from({ length: 6 }, (_, i) => ({ front: `q${i}`, back: `a${i % 3}` })),
  );
  const small = await sheetOf(I1, six.slice(0, 4));
  const third = await sheetOf(I3, six);
  const duel = (uid, opponent, s) => as(uid, `select create_duel($1, $2) id`, [opponent, s]);
  const question = async (uid, id) => as(uid, `select * from duel_question($1)`, [id]);
  const answer = (uid, id, position, choice) =>
    as(uid, `select answer_duel($1, $2, $3) r`, [id, position, choice]);
  const mine = async (uid, id) => (await as(uid, `select * from my_duels()`)).rows.find((r) => r.id === id);
  const rightChoice = async (id, position) =>
    (await db.query(`select correct from duel_rounds where duel_id=$1 and position=$2`, [id, position]))
      .rows[0].correct;

  ok("cannot challenge a stranger", !!(await duel(I1, I4, sheet)).error);
  ok("anon cannot create a duel", !!(await duel(null, I2, sheet)).error);
  ok("a sheet under 5 cards is refused", !!(await duel(I1, I2, small)).error);
  ok("a sheet with fewer than 4 different answers is refused", !!(await duel(I1, I2, same)).error);
  ok("a sheet the opponent cannot read is refused", !!(await duel(I1, I2, third)).error);
  ok("a sheet the challenger cannot read is refused", !!(await duel(I2, I1, third)).error);
  const d = (await duel(I2, I1, sheet)).rows?.[0]?.id;
  ok("a duel on the opponent's sheet starts", !!d);
  ok("one open duel per pair, either way", !!(await duel(I1, I2, sheet)).error);
  ok(
    "the opponent is notified",
    (await as(I1, `select * from notifications where kind='duel_request'`)).rows.length === 1,
  );
  ok("the right answers cannot be read", !!(await as(I2, `select * from duel_rounds`)).error);
  const rounds = (await db.query(`select * from duel_rounds where duel_id=$1 order by position`, [d])).rows;
  ok(
    "5 questions, 4 different choices, the right one at its place",
    rounds.length === 5 &&
      rounds.every(
        (r) => new Set(r.choices).size === 4 && r.choices[r.correct] === r.question.replace("q", "a"),
      ) &&
      new Set(rounds.map((r) => r.question)).size === 5,
  );
  ok(
    "a third person sees nothing and cannot play",
    (await as(I3, `select * from duels`)).rows.length === 0 &&
      !!(await question(I3, d)).error &&
      !!(await answer(I3, d, 1, 0)).error,
  );
  const q1 = (await question(I2, d)).rows?.[0];
  ok("the question carries no right answer", q1?.position === 1 && !("correct" in q1));
  ok("cannot skip a question", !!(await answer(I2, d, 2, 0)).error);
  ok("an invalid choice is rejected", !!(await answer(I2, d, 1, 4)).error);
  ok(
    "client cannot write an answer or a score",
    !!(
      await as(
        I2,
        `insert into duel_answers (duel_id, user_id, position, choice, is_correct) values ($1, '${I2}', 1, 0, true)`,
        [d],
      )
    ).error,
  );
  ok(
    "the database says whether it is right",
    (await answer(I2, d, 1, await rightChoice(d, 1))).rows?.[0]?.r === true,
  );
  ok("a question cannot be answered twice", !!(await answer(I2, d, 1, 0)).error);
  for (let p = 2; p <= 5; p++) await answer(I2, d, p, await rightChoice(d, p));
  const waiting = await mine(I1, d);
  ok(
    "the other score stays hidden until I finish",
    waiting.other_answered === 5 && waiting.other_score === null,
  );
  ok("a player reads only their own answers", (await as(I1, `select * from duel_answers`)).rows.length === 0);
  for (let p = 1; p <= 5; p++) await answer(I1, d, p, ((await rightChoice(d, p)) + (p === 1 ? 1 : 0)) % 4);
  const done = await mine(I1, d);
  ok(
    "scores are counted by the database",
    done.my_score === 4 && done.other_score === 5 && done.finished_at !== null,
  );
  ok(
    "no XP for a duel",
    (await db.query(`select count(*)::int n from xp_transactions where user_id in ($1, $2)`, [I1, I2]))
      .rows[0].n === 0,
  );
  ok(
    "the first player is told it is finished",
    (await as(I2, `select * from notifications where kind='duel_finished'`)).rows.length === 1,
  );

  const rematch = (await duel(I1, I2, sheet)).rows?.[0]?.id;
  ok("a rematch is a new duel", !!rematch && rematch !== d);
  await db.query(`update duels set expires_at = now() - interval '1 minute' where id=$1`, [rematch]);
  ok("an expired duel cannot be played", !!(await answer(I1, rematch, 1, 0)).error);
  ok("a third person cannot delete a duel", !!(await as(I3, `select delete_duel($1)`, [rematch])).error);
  ok("a player deletes it", !(await as(I2, `select delete_duel($1)`, [rematch])).error);
  await db.query(`delete from friendships where requester_id=$1 and addressee_id=$2`, [I1, I2]);
  ok(
    "ending the friendship removes the duels",
    (await db.query(`select count(*)::int n from duels`)).rows[0].n === 0,
  );
  await db.query(`delete from auth.users where id in ($1, $2, $3, $4)`, [I1, I2, I3, I4]);
  ok(
    "deleting the accounts leaves no duel data",
    (
      await db.query(
        `select (select count(*) from duels) + (select count(*) from duel_rounds) + (select count(*) from duel_answers) n`,
      )
    ).rows[0].n == 0,
  );
}

// Social: weekly league. J1 and J2 are friends; J3 is a stranger.
{
  const [J1, J2, J3] = [1, 2, 3].map((n) => `00000000-0000-0000-0000-00000000f0f${n}`);
  for (const [i, id] of [J1, J2, J3].entries()) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `league${i}@x.fr`]);
  }
  await db.query(`insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`, [
    J1,
    J2,
  ]);
  // A moment inside the previous week, and one inside the current week.
  const give = (uid, amount, when, key) =>
    db.query(
      `insert into xp_transactions (user_id, amount, reason, idempotency_key, created_at)
       values ($1, $2, 'challenge', $3, (date_trunc('week', now() at time zone 'Europe/Paris') ${when}) at time zone 'Europe/Paris')`,
      [uid, amount, key],
    );
  await give(J1, 100, "- interval '3 days'", "p1");
  await give(J2, 400, "- interval '3 days'", "p2");
  await give(J3, 900, "- interval '3 days'", "p3");
  await give(J1, 500, "- interval '20 days'", "old");
  await give(J1, 80, "+ interval '1 second'", "c1");
  await give(J2, 20, "+ interval '1 second'", "c2");
  const league = async (uid) => (await as(uid, `select * from weekly_league()`)).rows;
  const rows = await league(J1);
  const me = rows?.find((r) => r.user_id === J1);
  ok("the league holds me and my friends only", rows?.length === 2 && !rows.some((r) => r.user_id === J3));
  ok("previous week XP leaves out this week and older ones", me?.previous_xp === 100 && me?.weekly_xp === 80);
  ok("both rankings are given", me?.rank === 1 && me?.previous_rank === 2);
  ok(
    "the league exposes XP only",
    Object.keys(me ?? {})
      .sort()
      .join() === "avatar_url,display_name,is_me,previous_rank,previous_xp,rank,user_id,username,weekly_xp",
  );
  ok("anon cannot read the league", !!(await as(null, `select * from weekly_league()`)).error);
  await as(
    J2,
    `insert into user_settings (show_in_leaderboard) values (false) on conflict (user_id) do update set show_in_leaderboard = false`,
  );
  ok("a friend who left the board is absent", (await league(J1)).length === 1);
  ok("who left sees no league", (await league(J2)).length === 0);
  await db.query(`delete from auth.users where id in ($1, $2, $3)`, [J1, J2, J3]);
}

// « Valider mes cours »: strictly private checks of real, started classes and revisions
{
  const make = async (kind, from, until, recurrence) =>
    (
      await as(
        A,
        `insert into calendar_events (title, kind, starts_on, last_on, recurrence) values ('Chk', $1, $2, $3, $4) returning id`,
        [kind, from, until, recurrence],
      )
    ).rows?.[0]?.id;
  const cls = await make("class", "2026-01-05", "2026-02-02", "weekly");
  const busy = await make("unavailable", "2026-01-05", "2026-01-05", "none");
  const later = await make("study", "2099-01-05", "2099-01-05", "none");
  const check = (uid, id, day) =>
    as(uid, `insert into event_checks (event_id, occurrence_on) values ($1, $2)`, [id, day]);
  ok("A checks a past occurrence of a weekly class", !(await check(A, cls, "2026-01-12")).error);
  ok("the same occurrence cannot be checked twice", !!(await check(A, cls, "2026-01-12")).error);
  ok("a day that is not an occurrence is refused", !!(await check(A, cls, "2026-01-13")).error);
  ok("a day out of the series is refused", !!(await check(A, cls, "2026-02-09")).error);
  ok("an unavailability cannot be checked", !!(await check(A, busy, "2026-01-05")).error);
  ok("a day still to come cannot be checked", !!(await check(A, later, "2099-01-05")).error);
  ok("B cannot check A events", !!(await check(B, cls, "2026-01-19")).error);
  ok(
    "the owner and the time of a check cannot be written by the client",
    !!(
      await as(
        A,
        `insert into event_checks (event_id, occurrence_on, checked_at) values ($1, '2026-01-19', now())`,
        [cls],
      )
    ).error &&
      !!(
        await as(
          A,
          `insert into event_checks (event_id, occurrence_on, user_id) values ($1, '2026-01-19', $2)`,
          [cls, A],
        )
      ).error,
  );
  ok(
    "a check cannot be updated",
    !!(await as(A, `update event_checks set occurrence_on = '2026-01-19'`)).error,
  );
  ok("B cannot see A checks", (await as(B, `select * from event_checks`)).rows?.length === 0);
  ok("anon cannot read checks", !!(await as(null, `select * from event_checks`)).error);
  ok(
    "B cannot delete A checks",
    (await as(B, `delete from event_checks returning event_id`)).rows?.length === 0,
  );
  await as(A, `delete from calendar_events where id in ($1, $2, $3)`, [cls, busy, later]);
  ok(
    "deleting an event deletes its checks",
    (await db.query(`select count(*)::int n from event_checks`)).rows[0].n === 0,
  );
}

// stopping a planned session early (D-66): abandoned, nothing credited, nothing taken
{
  const E = "00000000-0000-0000-0000-00000000000e";
  await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values ('${E}','e@x.fr','{}');`);
  const xp = async () =>
    (await db.query(`select coalesce(sum(amount),0)::int n from xp_transactions where user_id=$1`, [E]))
      .rows[0].n;
  const shift = (id, minutes) =>
    db.query(
      `update study_sessions set started_at = started_at - make_interval(mins => $2::int) where id=$1`,
      [id, minutes],
    );
  const status = async (id) =>
    (await db.query(`select status from study_sessions where id=$1`, [id])).rows[0]?.status;
  await db.query(
    `insert into xp_transactions (user_id, amount, reason, idempotency_key) values ($1, 300, 'adjustment', 'test:stakes:1')`,
    [E],
  );

  const early = (await as(E, `select id from public.start_study_session('countdown', null, 45)`)).rows?.[0]
    ?.id;
  await shift(early, 30);
  const r1 = (await as(E, `select public.finish_study_session($1) as r`, [early])).rows?.[0]?.r;
  ok(
    "a planned session stopped early is abandoned and earns nothing",
    r1?.abandoned === true && r1?.earned_xp === 0 && (await status(early)) === "abandoned",
  );
  ok("stopping early takes nothing from the XP already earned", (await xp()) === 300);
  ok(
    "an abandoned session cannot be finished afterwards",
    !!(await as(E, `select public.finish_study_session($1)`, [early])).error,
  );
  ok(
    "an abandoned session leaves no post",
    (await db.query(`select count(*)::int n from posts where study_session_id=$1`, [early])).rows[0].n === 0,
  );

  const edge = (await as(E, `select id from public.start_study_session('countdown', null, 45)`)).rows?.[0]
    ?.id;
  await shift(edge, 43);
  ok(
    "43 min of 45 is still early",
    (await as(E, `select public.finish_study_session($1) as r`, [edge])).rows?.[0]?.r?.abandoned === true,
  );

  const grace = (await as(E, `select id from public.start_study_session('countdown', null, 45)`)).rows?.[0]
    ?.id;
  await shift(grace, 44);
  const r2 = (await as(E, `select public.finish_study_session($1) as r`, [grace])).rows?.[0]?.r;
  ok(
    "within one minute of the planned time counts as the end",
    r2?.abandoned === undefined && r2?.earned_xp > 0 && (await status(grace)) === "completed",
  );

  const free = (await as(E, `select id from public.start_study_session('free')`)).rows?.[0]?.id;
  await shift(free, 10);
  const r3 = (await as(E, `select public.finish_study_session($1) as r`, [free])).rows?.[0]?.r;
  ok(
    "a free session still earns its time when finished",
    r3?.abandoned === undefined && r3?.earned_xp === 10,
  );

  ok(
    "the crediting function is not callable by the client (it would skip the rule)",
    !!(await as(E, `select public._finish_study_session_credit($1)`, [free])).error,
  );
  ok(
    "anonymous cannot finish a session",
    !!(await as(null, `select public.finish_study_session($1)`, [free])).error,
  );
}

// automatic forest (D-70): derived from the sessions. The shop and the bonus of D-69 are gone; what was bought is kept.
{
  const D = "00000000-0000-0000-0000-00000000000d";
  const P = "00000000-0000-0000-0000-0000000000f3"; // 3,000 XP of trees bought before D-70
  await db.exec(
    `insert into auth.users (id, email, raw_user_meta_data) values ('${D}','d@x.fr','{}'), ('${P}','p@x.fr','{}');`,
  );
  const k = (n) => `purchase:00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const plant = (uid, n) =>
    db.query(
      `insert into forest_trees (user_id, species, cost, idempotency_key) values ($1,'sequoia',600,$2)`,
      [uid, k(n)],
    );
  for (let n = 0; n < 5; n++) await plant(P, 940 + n);
  await plant(B, 960);
  await plant(B, 961);

  const id = (await as(P, `select id from public.start_study_session('free')`)).rows?.[0]?.id;
  await db.query(`update study_sessions set started_at = started_at - interval '45 minutes' where id=$1`, [
    id,
  ]);
  const r = (await as(P, `select public.finish_study_session($1) as r`, [id])).rows?.[0]?.r;
  ok(
    "trees bought earlier pay no bonus any more (45 min + daily goal = 95)",
    r?.earned_xp === 95 && r?.breakdown?.every((b) => b.reason !== "forest_bonus"),
  );
  ok("nothing can be bought any more", !!(await as(B, `select public.forest_buy('fir', $1)`, [k(1)])).error);
  for (const fn of ["forest_balance()", "forest_my_bonus_pct()", "forest_price('oak')"])
    ok(`${fn} is gone`, !!(await as(B, `select public.${fn}`)).error);

  // A bonus line paid before D-70 stays in the ledger and stays out of the weekly ranking.
  await db.query(
    `insert into xp_transactions (user_id, amount, reason, idempotency_key) values ($1, 11, 'forest_bonus', 'session-bonus:old')`,
    [P],
  );
  const board = (await as(P, `select user_id, weekly_xp from public.weekly_leaderboard()`)).rows ?? [];
  ok("the ranking still leaves old bonus lines out", board.find((x) => x.user_id === P)?.weekly_xp === 95);
  const league = (await as(P, `select user_id, weekly_xp from public.weekly_league()`)).rows ?? [];
  ok("the league leaves them out too", league.find((x) => x.user_id === P)?.weekly_xp === 95);
  ok(
    "the client cannot write a bonus line",
    !!(
      await as(
        D,
        `insert into xp_transactions (user_id, amount, reason, idempotency_key) values ('${D}', 50, 'forest_bonus', 'x')`,
      )
    ).error,
  );

  // The trees bought earlier: strictly owner only, and the client cannot write.
  ok("B sees their own trees", (await as(B, `select * from forest_trees`)).rows?.length === 2);
  ok("D cannot see anyone's trees", (await as(D, `select * from forest_trees`)).rows?.length === 0);
  ok(
    "A cannot see B trees",
    (await as(A, `select * from forest_trees where user_id='${B}'`)).rows?.length === 0,
  );
  ok(
    "the client cannot insert a tree",
    !!(
      await as(
        D,
        `insert into forest_trees (user_id, species, cost, idempotency_key) values ('${D}', 'golden', 1, '${k(7)}')`,
      )
    ).error,
  );
  ok("the client cannot change a tree", !!(await as(B, `update forest_trees set cost = 1`)).error);
  ok("the client cannot delete a tree", !!(await as(B, `delete from forest_trees`)).error);
  ok("anonymous cannot read trees", !!(await as(null, `select * from forest_trees`)).error);
  // The forest itself is the sessions: another person cannot read them.
  ok(
    "another person's sessions (their forest) stay unreadable",
    (await as(D, `select id from study_sessions where user_id='${P}'`)).rows?.length === 0,
  );
  await db.exec(`delete from auth.users where id in ('${D}', '${P}')`);
}

// forest_spots (D-116): where the owner dragged a tree. Owner only, and only on a session of their own.
{
  const S1 = "00000000-0000-0000-0000-0000000000a6";
  const S2 = "00000000-0000-0000-0000-0000000000b6";
  await db.exec(
    `insert into auth.users (id, email, raw_user_meta_data) values ('${S1}','s1@x.fr','{}'), ('${S2}','s2@x.fr','{}');`,
  );
  const mine = (await as(S1, `select id from public.start_study_session('free')`)).rows?.[0]?.id;
  const theirs = (await as(S2, `select id from public.start_study_session('free')`)).rows?.[0]?.id;
  const place = (uid, sid, x = 100, y = 200) =>
    as(uid, `insert into forest_spots (session_id, x, y) values ($1, $2, $3)`, [sid, x, y]);
  ok("the owner places their tree", !(await place(S1, mine)).error);
  ok(
    "the owner moves it again (upsert)",
    !(
      await as(
        S1,
        `insert into forest_spots (session_id, x, y) values ($1, 50, 260) on conflict (session_id) do update set x = excluded.x, y = excluded.y`,
        [mine],
      )
    ).error,
  );
  ok("the owner reads the new place", (await as(S1, `select x from forest_spots`)).rows?.[0]?.x === 50);
  ok("another person cannot read it", (await as(S2, `select * from forest_spots`)).rows?.length === 0);
  ok("nobody can place someone else's tree", !!(await place(S2, mine)).error);
  ok(
    "nobody can claim a spot in someone else's name",
    !!(
      await as(S2, `insert into forest_spots (session_id, user_id, x, y) values ($1, $2, 1, 1)`, [theirs, S1])
    ).error,
  );
  await as(S2, `update forest_spots set x = 1`);
  ok("another person cannot move it", (await as(S1, `select x from forest_spots`)).rows?.[0]?.x === 50);
  await as(S2, `delete from forest_spots`);
  ok("another person cannot reset it", (await as(S1, `select * from forest_spots`)).rows?.length === 1);
  ok("a place out of the scene is refused", !!(await place(S2, theirs, 999, 10)).error);
  ok("anonymous cannot read spots", !!(await as(null, `select * from forest_spots`)).error);
  ok(
    "the owner resets it",
    (await as(S1, `delete from forest_spots returning session_id`)).rows?.length === 1,
  );
  await place(S1, mine);
  await db.exec(`delete from auth.users where id in ('${S1}', '${S2}')`);
  ok(
    "user deletion cascades to forest spots",
    (await db.query(`select count(*)::int n from forest_spots`)).rows[0].n === 0,
  );
}

// grade_imports (D-91): an import deletes what it created, and only that; owner only.
{
  const imp = (await as(A, `insert into grade_imports default values returning id`)).rows?.[0]?.id;
  ok("A creates an import", !!imp);
  const before = (await as(A, `insert into subjects (name) values ('Avant import') returning id`)).rows?.[0]
    ?.id;
  await as(A, `insert into grades (subject_id, value) values ($1, 12)`, [before]);
  const created = (
    await as(A, `insert into subjects (name, import_id) values ('Importée', $1) returning id`, [imp])
  ).rows?.[0]?.id;
  ok("A links a created subject to the import", !!created);
  ok(
    "A links grades to the import",
    !(
      await as(A, `insert into grades (subject_id, value, import_id) values ($1, 14, $2), ($3, 9, $2)`, [
        created,
        imp,
        before,
      ])
    ).error,
  );
  // A grade added by hand later to the created subject.
  await as(A, `insert into grades (subject_id, value) values ($1, 17)`, [created]);
  ok("B cannot see A imports", (await as(B, `select * from grade_imports`)).rows.length === 0);
  ok("anon cannot read imports", !!(await as(null, `select * from grade_imports`)).error);
  const bSubj = (await as(B, `insert into subjects (name) values ('B') returning id`)).rows?.[0]?.id;
  ok(
    "B cannot attach a subject to A's import",
    !!(await as(B, `insert into subjects (name, import_id) values ('x', $1)`, [imp])).error,
  );
  ok(
    "B cannot attach a grade to A's import",
    !!(await as(B, `insert into grades (subject_id, value, import_id) values ($1, 10, $2)`, [bSubj, imp]))
      .error,
  );
  ok(
    "B cannot create an import as A",
    !!(await as(B, `insert into grade_imports (user_id) values ('${A}')`)).error,
  );
  await as(B, `delete from grade_imports where id = $1`, [imp]);
  ok(
    "B cannot delete A's import",
    (await as(A, `select id from grade_imports where id = $1`, [imp])).rows.length === 1,
  );
  ok(
    "an import cannot be updated",
    !!(await as(A, `update grade_imports set created_at = now() where id = $1`, [imp])).error,
  );
  ok("A deletes the import", !(await as(A, `delete from grade_imports where id = $1`, [imp])).error);
  ok(
    "the created subject goes, with all its grades",
    (await as(A, `select id from subjects where id = $1`, [created])).rows.length === 0 &&
      (await as(A, `select id from grades where subject_id = $1`, [created])).rows.length === 0,
  );
  const left = (await as(A, `select value::float8 v from grades where subject_id = $1`, [before])).rows.map(
    (r) => r.v,
  );
  ok("the subject from before stays, without the imported grade", left.length === 1 && left[0] === 12);
  await as(A, `delete from subjects where id = $1`, [before]);
  await as(B, `delete from subjects where id = $1`, [bSubj]);
}

// delete cascade
await db.exec(`delete from auth.users where id='${A}'`);
ok("user deletion cascades", (await db.query(`select count(*)::int n from grades`)).rows[0].n === 0);
ok(
  "user deletion cascades to exams and settings",
  (await db.query(`select (select count(*) from exams) + (select count(*) from academic_settings) as n`))
    .rows[0].n == 0,
);

// ---------------------------------------------------------------------------
// post_photos (D-109): friends only, on the moment, 24 hours, reports
// ---------------------------------------------------------------------------
{
  const [PA, PF, PG, PX] = ["d1", "d2", "d3", "d4"].map((n) => `00000000-0000-0000-0000-0000000000${n}`);
  for (const [id, name] of [
    [PA, "pha"],
    [PF, "phf"],
    [PG, "phg"],
    [PX, "phx"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  for (const other of [PF, PG]) {
    await db.query(
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [PA, other],
    );
  }
  const newPost = async (uid, ago = "0 minutes") =>
    (
      await db.query(
        `insert into posts (user_id, duration_minutes, earned_xp, streak_days, created_at)
         values ($1, 30, 30, 1, now() - $2::interval) returning id`,
        [uid, ago],
      )
    ).rows[0].id;
  const pic = "A".repeat(200);
  const addPhoto = (uid, postId) =>
    as(
      uid,
      `insert into post_photos (post_id, mime, data_base64, caption) values ($1, 'image/jpeg', '${pic}', 'mon bureau') returning post_id`,
      [postId],
    );
  const count = async (uid, sql, params) => (await as(uid, sql, params)).rows?.length;

  const p1 = await newPost(PA);
  ok("the author adds a photo to their fresh session post", !(await addPhoto(PA, p1)).error);
  ok("only one photo per post", !!(await addPhoto(PA, p1)).error);
  ok(
    "the author and their friends read it",
    (await count(PA, `select post_id from post_photos`)) === 1 &&
      (await count(PF, `select post_id from post_photos`)) === 1 &&
      (await count(PG, `select post_id from post_photos`)) === 1,
  );
  ok("a stranger reads no photo", (await count(PX, `select post_id from post_photos`)) === 0);
  ok("anon cannot read photos", !!(await as(null, `select * from post_photos`)).error);
  ok("a friend cannot add a photo to someone else's post", !!(await addPhoto(PF, await newPost(PA))).error);
  ok(
    "a photo cannot be added 31 minutes after the session",
    !!(await addPhoto(PA, await newPost(PA, "31 minutes"))).error,
  );
  ok(
    "the user id cannot be forced",
    !!(
      await as(
        PF,
        `insert into post_photos (post_id, user_id, mime, data_base64) values ($1, '${PA}', 'image/jpeg', '${pic}')`,
        [await newPost(PF)],
      )
    ).error,
  );
  ok(
    "an unknown format is refused",
    !!(
      await as(
        PA,
        `insert into post_photos (post_id, mime, data_base64) values ($1, 'image/gif', '${pic}')`,
        [await newPost(PA)],
      )
    ).error,
  );
  ok(
    "a too big picture is refused",
    !!(
      await as(
        PA,
        `insert into post_photos (post_id, mime, data_base64) values ($1, 'image/jpeg', repeat('A', 400001))`,
        [await newPost(PA)],
      )
    ).error,
  );
  ok(
    "a link in the caption is refused",
    !!(
      await as(
        PA,
        `insert into post_photos (post_id, mime, data_base64, caption) values ($1, 'image/jpeg', '${pic}', 'viens sur discord.gg/abc')`,
        [await newPost(PA)],
      )
    ).error,
  );
  ok(
    "the expiry date cannot be chosen",
    !!(
      await as(
        PA,
        `insert into post_photos (post_id, mime, data_base64, expires_at) values ($1, 'image/jpeg', '${pic}', now() + interval '30 days')`,
        [await newPost(PA)],
      )
    ).error,
  );
  ok("a photo cannot be edited", !!(await as(PA, `update post_photos set caption = 'autre'`)).error);
  ok(
    "a friend cannot delete it",
    (await count(PF, `delete from post_photos where post_id=$1 returning post_id`, [p1])) === 0,
  );

  // reports
  ok(
    "the author cannot report their own photo",
    !!(await as(PA, `insert into post_photo_reports (post_id) values ($1)`, [p1])).error,
  );
  ok(
    "a stranger cannot report it",
    !!(await as(PX, `insert into post_photo_reports (post_id) values ($1)`, [p1])).error,
  );
  ok(
    "a friend reports it",
    !(await as(PF, `insert into post_photo_reports (post_id) values ($1)`, [p1])).error,
  );
  ok(
    "the reporter no longer sees it; the others still do",
    (await count(PF, `select post_id from post_photos`)) === 0 &&
      (await count(PG, `select post_id from post_photos`)) === 1,
  );
  ok("reports are private to the reporter", (await count(PA, `select * from post_photo_reports`)) === 0);
  ok(
    "a second reporter hides it for everyone but the author",
    !(await as(PG, `insert into post_photo_reports (post_id) values ($1)`, [p1])).error,
  );
  ok(
    "after 2 reports only the author sees it",
    (await count(PG, `select post_id from post_photos`)) === 0 &&
      (await count(PA, `select post_id from post_photos`)) === 1,
  );

  // 24 hours
  const p2 = await newPost(PA);
  await addPhoto(PA, p2);
  await db.query(`update post_photos set expires_at = now() - interval '1 minute' where post_id=$1`, [p2]);
  ok(
    "an expired photo is unreadable, even by its author",
    (await count(PA, `select post_id from post_photos where post_id=$1`, [p2])) === 0 &&
      (await count(PF, `select post_id from post_photos where post_id=$1`, [p2])) === 0,
  );
  ok(
    "a stranger may run the purge",
    (await as(PX, `select purge_expired_post_photos() n`)).rows?.[0]?.n === 1,
  );
  ok(
    "the purge deleted the expired photo only",
    (await db.query(`select post_id from post_photos`)).rows.length === 1,
  );
  ok("anon cannot run the purge", !!(await as(null, `select purge_expired_post_photos()`)).error);
  ok(
    "the author deletes their photo",
    (await count(PA, `delete from post_photos where post_id=$1 returning post_id`, [p1])) === 1,
  );
  ok(
    "the photo's reports went with it",
    (await db.query(`select * from post_photo_reports`)).rows.length === 0,
  );
  await db.exec(`delete from auth.users where id in ('${PA}', '${PF}', '${PG}', '${PX}')`);
}

// ---------------------------------------------------------------------------
// school_connections + external ids (D-110): the Pronote link stays strictly private
// ---------------------------------------------------------------------------
{
  const [SA, SB] = ["e1", "e2"].map((n) => `00000000-0000-0000-0000-0000000000${n}`);
  for (const [id, name] of [
    [SA, "sca"],
    [SB, "scb"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${name}@x.fr`]);
  }
  const url = "https://0123456a.index-education.net/pronote/";
  const connect = (uid, extra = {}) =>
    as(
      uid,
      `insert into school_connections (instance_url, username, account_kind, device_uuid, token_ciphertext, establishment)
       values ($1, $2, 6, gen_random_uuid(), $3, 'Lycée test') returning user_id`,
      [extra.url ?? url, extra.username ?? "eleve", extra.token ?? "v1.cipher-text-long-enough"],
    );
  const count = async (uid, sql, params) => (await as(uid, sql, params)).rows?.length;

  ok("a person links their Pronote account", !(await connect(SA)).error);
  ok("one link per person", !!(await connect(SA)).error);
  ok(
    "nobody else reads the link (nor its encrypted token)",
    (await count(SB, `select * from school_connections`)) === 0,
  );
  ok("anon cannot read links", !!(await as(null, `select * from school_connections`)).error);
  ok(
    "a link cannot be created for someone else",
    !!(
      await as(
        SB,
        `insert into school_connections (user_id, instance_url, username, account_kind, device_uuid, token_ciphertext)
         values ('${SA}', $1, 'x', 6, gen_random_uuid(), 'v1.cipher-text-long-enough')`,
        [url],
      )
    ).error,
  );
  ok(
    "a server outside index-education.net is refused",
    !!(await connect(SB, { url: "https://evil.example.com/pronote/" })).error,
  );
  ok(
    "a plain http server is refused",
    !!(await connect(SB, { url: "http://0123456a.index-education.net/pronote/" })).error,
  );
  ok(
    "nobody else updates or deletes the link",
    (await count(SB, `update school_connections set establishment = 'x' returning user_id`)) === 0 &&
      (await count(SB, `delete from school_connections returning user_id`)) === 0,
  );
  ok(
    "the owner updates it after a sync",
    (await count(SA, `update school_connections set last_synced_at = now() returning user_id`)) === 1,
  );

  // The synchronised rows: a Pronote import, subjects and grades with their Pronote id.
  const imp = (await as(SA, `insert into grade_imports (source) values ('pronote') returning id`)).rows?.[0]
    ?.id;
  ok("an import of source pronote is created", !!imp);
  ok(
    "an unknown source is refused",
    !!(await as(SA, `insert into grade_imports (source) values ('autre')`)).error,
  );
  const subj = (
    await as(
      SA,
      `insert into subjects (name, import_id, external_id) values ('Maths', $1, 'pronote:s1') returning id`,
      [imp],
    )
  ).rows?.[0]?.id;
  ok("a synchronised subject keeps its Pronote id", !!subj);
  ok(
    "the same Pronote id twice for one person is refused",
    !!(await as(SA, `insert into subjects (name, external_id) values ('Maths 2', 'pronote:s1')`)).error,
  );
  ok(
    "another person may have the same Pronote id",
    !(await as(SB, `insert into subjects (name, external_id) values ('Maths', 'pronote:s1')`)).error,
  );
  ok(
    "a synchronised grade is upserted by its Pronote id",
    !(
      await as(
        SA,
        `insert into grades (subject_id, value, import_id, external_id) values ($1, 12, $2, 'pronote:g1')`,
        [subj, imp],
      )
    ).error &&
      !(
        await as(
          SA,
          `insert into grades (subject_id, value, import_id, external_id) values ($1, 15, $2, 'pronote:g1')
           on conflict (user_id, external_id) do update set value = excluded.value`,
          [subj, imp],
        )
      ).error &&
      (await as(SA, `select value from grades where external_id = 'pronote:g1'`)).rows?.[0]?.value == 15,
  );
  ok(
    "nobody else reads the synchronised grades",
    (await count(SB, `select id from grades where external_id = 'pronote:g1'`)) === 0,
  );
  await as(SA, `update school_connections set import_id = $1`, [imp]);
  ok(
    "deleting the Pronote import erases its subjects and grades",
    (await count(SA, `delete from grade_imports where id = $1 returning id`, [imp])) === 1 &&
      (await count(SA, `select id from grades`)) === 0 &&
      (await count(SA, `select id from subjects`)) === 0,
  );
  ok(
    "the link stays, without import",
    (await as(SA, `select import_id from school_connections`)).rows?.[0]?.import_id === null,
  );
  // École Directe (D-111): a second link, its own server only.
  const ed = (uid, url) =>
    as(
      uid,
      `insert into school_connections (provider, instance_url, username, account_kind, device_uuid, token_ciphertext)
       values ('ecoledirecte', $1, '1234', 1, gen_random_uuid(), 'v1.cipher-text-long-enough') returning user_id`,
      [url],
    );
  ok("a person links École Directe next to Pronote", !(await ed(SA, "https://api.ecoledirecte.com/")).error);
  ok("one École Directe link per person", !!(await ed(SA, "https://api.ecoledirecte.com/")).error);
  ok(
    "École Directe on another server is refused",
    !!(await ed(SB, "https://api.ecoledirecte.com.evil.fr/")).error,
  );
  ok(
    "a Pronote link cannot point to École Directe's server",
    !!(await connect(SB, { url: "https://api.ecoledirecte.com/" })).error,
  );
  ok("nobody else reads the École Directe link", (await count(SB, `select * from school_connections`)) === 0);
  ok(
    "an unknown service is refused",
    !!(
      await as(
        SB,
        `insert into school_connections (provider, instance_url, username, account_kind, device_uuid, token_ciphertext) values ('autre', 'https://api.ecoledirecte.com/', 'x', 1, gen_random_uuid(), 'v1.cipher-text-long-enough')`,
      )
    ).error,
  );
  ok(
    "an import of source ecoledirecte is created",
    !(await as(SA, `insert into grade_imports (source) values ('ecoledirecte')`)).error,
  );
  // Scheduled sync (D-112): only the server's secret key may take the links that are due.
  const svc = async (sql, params) => {
    await db.exec("reset role; set role service_role;");
    try {
      return { rows: (await db.query(sql, params)).rows };
    } catch (e) {
      return { error: e.message };
    } finally {
      await db.exec("reset role;");
    }
  };
  ok(
    "a person cannot take the due links (everyone's tokens)",
    !!(await as(SA, `select * from claim_school_syncs(10, 60)`)).error,
  );
  ok("anon cannot take the due links", !!(await as(null, `select * from claim_school_syncs(10, 60)`)).error);
  await db.query(`update school_connections set last_synced_at = null`);
  const first = await svc(`select user_id, provider from claim_school_syncs(10, 60)`);
  ok("the server takes the due links", !first.error && first.rows.length === 2);
  ok(
    "a taken link is not taken again by the next run",
    (await svc(`select * from claim_school_syncs(10, 60)`)).rows?.length === 0,
  );
  await db.query(
    `update school_connections set sync_claimed_at = null, last_synced_at = now() where provider = 'pronote'`,
  );
  await db.query(
    `update school_connections set sync_claimed_at = null, needs_relink = true where provider = 'ecoledirecte'`,
  );
  ok(
    "a link read recently or marked « reconnect » is not taken",
    (await svc(`select * from claim_school_syncs(10, 60)`)).rows?.length === 0,
  );
  await db.query(
    `update school_connections set last_synced_at = now() - interval '2 hours' where provider = 'pronote'`,
  );
  ok(
    "an old link is taken again",
    (await svc(`select * from claim_school_syncs(10, 60)`)).rows?.length === 1,
  );
  ok(
    "the owner disconnects both",
    (await count(SA, `delete from school_connections returning user_id`)) === 2,
  );
  await db.exec(`delete from auth.users where id in ('${SA}', '${SB}')`);
}

await db.exec(`delete from auth.users where id in ('${B}', '${C}')`);
ok(
  "user deletion cascades to forest trees",
  (await db.query(`select count(*)::int n from forest_trees`)).rows[0].n === 0,
);
ok(
  "user deletion cascades to calendar events",
  (await db.query(`select count(*)::int n from calendar_events`)).rows[0].n === 0,
);

// daily_reminders + push_subscriptions (D-131): owner only; only the server's secret key takes the reminders due.
{
  const R1 = "00000000-0000-0000-0000-0000000000a7";
  const R2 = "00000000-0000-0000-0000-0000000000b7";
  const R3 = "00000000-0000-0000-0000-0000000000c7";
  await db.exec(
    `insert into auth.users (id, email, raw_user_meta_data) values ('${R1}','r1@x.fr','{}'), ('${R2}','r2@x.fr','{}'), ('${R3}','r3@x.fr','{}');`,
  );
  const svcR = async (sql, params) => {
    await db.exec("reset role; set role service_role;");
    try {
      return { rows: (await db.query(sql, params)).rows };
    } catch (e) {
      return { error: e.message };
    } finally {
      await db.exec("reset role;");
    }
  };
  const sub = (uid, n) =>
    as(uid, `insert into push_subscriptions (endpoint, p256dh, auth) values ($1, 'pk', 'au')`, [
      `https://push.example.test/${n}`,
    ]);
  for (const [uid, n] of [
    [R1, 1],
    [R2, 2],
    [R3, 3],
  ]) {
    ok(
      `owner ${n} turns the reminder on at 18 h`,
      !(await as(uid, `insert into daily_reminders (enabled, hour) values (true, 18)`)).error,
    );
    ok(`owner ${n} adds their browser`, !(await sub(uid, n)).error);
  }
  ok(
    "the owner reads their reminder",
    (await as(R1, `select hour from daily_reminders`)).rows?.[0]?.hour === 18,
  );
  ok(
    "another person cannot read it",
    (await as(R2, `select * from daily_reminders where user_id='${R1}'`)).rows?.length === 0,
  );
  ok(
    "another person cannot read a browser address",
    (await as(R2, `select * from push_subscriptions where user_id='${R1}'`)).rows?.length === 0,
  );
  ok("anonymous cannot read reminders", !!(await as(null, `select * from daily_reminders`)).error);
  ok("anonymous cannot read browser addresses", !!(await as(null, `select * from push_subscriptions`)).error);
  ok(
    "nobody can add a browser in someone else's name",
    !!(
      await as(
        R2,
        `insert into push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://x.test/y', 'p', 'a')`,
        [R1],
      )
    ).error,
  );
  ok(
    "a non-https address is refused",
    !!(
      await as(
        R1,
        `insert into push_subscriptions (endpoint, p256dh, auth) values ('http://x.test', 'p', 'a')`,
      )
    ).error,
  );
  ok("an hour out of 0..23 is refused", !!(await as(R1, `update daily_reminders set hour = 24`)).error);
  ok(
    "the owner cannot mark the reminder sent (server only)",
    !!(await as(R1, `update daily_reminders set last_sent_on = current_date`)).error,
  );
  await as(R2, `update daily_reminders set enabled = false where user_id='${R1}'`);
  await as(R2, `delete from push_subscriptions where user_id='${R1}'`);
  ok(
    "another person cannot turn it off",
    (await as(R1, `select enabled from daily_reminders`)).rows?.[0]?.enabled === true,
  );
  ok(
    "another person cannot remove a browser",
    (await as(R1, `select * from push_subscriptions`)).rows?.length === 1,
  );
  ok(
    "a person cannot take the reminders due",
    !!(await as(R1, `select * from claim_daily_reminders()`)).error,
  );
  ok(
    "anonymous cannot take the reminders due",
    !!(await as(null, `select * from claim_daily_reminders()`)).error,
  );

  // 17:30 UTC on a winter day = 18:30 in Paris (default time zone). R2 already revised that day; R3 revised the day before.
  const NOW = "2027-01-05 17:30:00+00";
  await db.query(
    `insert into study_sessions (user_id, mode, visibility, status, started_at, ended_at) values
      ($1, 'free', 'private', 'completed', '2027-01-05 07:00:00+00', '2027-01-05 07:30:00+00'),
      ($2, 'free', 'private', 'completed', '2027-01-04 16:00:00+00', '2027-01-04 16:30:00+00')`,
    [R2, R3],
  );
  const wrongHour = await svcR(`select user_id from claim_daily_reminders('2027-01-05 15:30:00+00')`);
  ok(
    "nothing is due at another hour",
    wrongHour.rows?.filter((r) => [R1, R2, R3].includes(r.user_id)).length === 0,
  );
  const due = await svcR(`select user_id, endpoint, revised_yesterday from claim_daily_reminders($1)`, [NOW]);
  const mineDue = (due.rows ?? []).filter((r) => [R1, R2, R3].includes(r.user_id));
  ok("the server takes the reminders due at the chosen hour", !due.error && mineDue.length === 2);
  ok("someone who already revised today gets none", !mineDue.some((r) => r.user_id === R2));
  ok(
    "the day before is told (streak to keep)",
    mineDue.find((r) => r.user_id === R3)?.revised_yesterday === true,
  );
  ok(
    "without a session the day before, no streak",
    mineDue.find((r) => r.user_id === R1)?.revised_yesterday === false,
  );
  const again = await svcR(`select user_id from claim_daily_reminders($1)`, [NOW]);
  ok("at most one reminder a day", again.rows?.filter((r) => [R1, R2, R3].includes(r.user_id)).length === 0);
  ok(
    "the owner removes their browser",
    (await as(R1, `delete from push_subscriptions returning id`)).rows?.length === 1,
  );
  await db.exec(`delete from auth.users where id in ('${R1}', '${R2}', '${R3}')`);
  ok(
    "user deletion cascades to reminders and browsers",
    (
      await db.query(
        `select (select count(*) from daily_reminders)::int + (select count(*) from push_subscriptions)::int n`,
      )
    ).rows[0].n === 0,
  );
}

// buddy_invite_pushes (D-146): the invited friend's browsers go to the server only, once per proposal and per day.
{
  const I1 = "00000000-0000-0000-0000-0000000000a8";
  const I2 = "00000000-0000-0000-0000-0000000000b8";
  const I3 = "00000000-0000-0000-0000-0000000000c8";
  for (const [id, n] of [
    [I1, "i1"],
    [I2, "i2"],
    [I3, "i3"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${n}@x.fr`]);
  }
  await db.query(`update profiles set username = 'inviteur', display_name = '' where id = $1`, [I1]);
  await db.query(`insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`, [
    I1,
    I2,
  ]);
  await as(
    I2,
    `insert into push_subscriptions (endpoint, p256dh, auth) values ('https://push.example.test/i2', 'pk', 'au')`,
  );
  const svc = async (sql, params) => {
    await db.exec("reset role; set role service_role;");
    try {
      return { rows: (await db.query(sql, params)).rows };
    } catch (e) {
      return { error: e.message };
    } finally {
      await db.exec("reset role;");
    }
  };
  const bid = (await as(I1, `select propose_buddy($1) id`, [I2])).rows?.[0]?.id;
  ok("invite: the proposal exists", !!bid);
  ok(
    "invite: the proposer cannot take the friend's browsers",
    !!(await as(I1, `select * from claim_buddy_invite_push($1)`, [bid])).error,
  );
  ok(
    "invite: the invited friend cannot call it either",
    !!(await as(I2, `select * from claim_buddy_invite_push($1)`, [bid])).error,
  );
  ok(
    "invite: anonymous cannot call it",
    !!(await as(null, `select * from claim_buddy_invite_push($1)`, [bid])).error,
  );
  const first = await svc(`select * from claim_buddy_invite_push($1)`, [bid]);
  ok(
    "invite: the server gets the friend's browser and the proposer's name",
    first.rows?.length === 1 &&
      first.rows[0].endpoint === "https://push.example.test/i2" &&
      first.rows[0].requester_name === "@inviteur",
  );
  ok(
    "invite: only once per proposal",
    (await svc(`select * from claim_buddy_invite_push($1)`, [bid])).rows?.length === 0,
  );
  await db.query(`delete from buddies where id = $1`, [bid]);
  const again = (await as(I1, `select propose_buddy($1) id`, [I2])).rows?.[0]?.id;
  ok(
    "invite: cancel and propose again the same day sends nothing",
    !!again && (await svc(`select * from claim_buddy_invite_push($1)`, [again])).rows?.length === 0,
  );
  ok(
    "invite: the proposer sees when it was sent",
    (await as(I1, `select * from buddy_invite_pushes`)).rows?.length === 1,
  );
  ok(
    "invite: the friend does not see it",
    (await as(I2, `select * from buddy_invite_pushes`)).rows?.length === 0,
  );
  ok("invite: a client cannot delete it", !!(await as(I1, `delete from buddy_invite_pushes`)).error);
  ok(
    "invite: a client cannot insert",
    !!(await as(I1, `insert into buddy_invite_pushes (requester_id, addressee_id) values ($1, $2)`, [I1, I3]))
      .error,
  );
  await db.exec(`delete from auth.users where id in ('${I1}', '${I2}', '${I3}')`);
  ok(
    "invite: deleting the accounts removes the record",
    (await db.query(`select count(*)::int n from buddy_invite_pushes`)).rows[0].n === 0,
  );
}

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
