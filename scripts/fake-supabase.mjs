// FAKE Supabase server for LOCAL DEVELOPMENT AND TESTS ONLY. Never deploy it.
//
// Why: no Docker on the founders' machines, so `supabase start` is not an
// option. This server runs the real migrations on PGlite (Postgres in WASM)
// and enforces the real RLS policies, behind a tiny subset of the Supabase
// HTTP API that the app uses:
//   - Auth (GoTrue): signup, password sign-in, refresh, get user, logout, password reset (PKCE; no e-mail).
//     Users are auto-confirmed. Tokens are HS256 JWTs signed with a random
//     secret generated at start-up (restarting signs everyone out).
//   - RPC: POST /rest/v1/rpc/<function> with named arguments (scalar, composite
//     or void results; set-returning functions come back as an array).
//   - PostgREST: select (columns, eq/neq/gt/gte/lt/lte/is/in filters, order,
//     limit, offset), insert, upsert (on_conflict), update, delete, single().
//     Every query runs as role `authenticated` with auth.uid() = token's sub,
//     so RLS decides exactly as it would on Supabase.
// Not supported: embedded resources, realtime, storage, e-mails.
//
// Usage: node scripts/fake-supabase.mjs [--port 54321] [--data .fake-supabase]
//   --data persists the database in a folder (omit for a fresh in-memory DB).
//   --test-clock enables POST /__test/advance-clock {"minutes": n, "username"?: "…", "lockedPhone"?: true}: it moves the start of the
//   running study sessions (of that user only, when given) n minutes into the past, so a test can finish a "long" session without waiting.
//   It also enables POST /__test/break-education {"username": "…", "mode": "missing-columns" | "all" | "none"}: for
//   that user only, the `user_education` table behaves as on a database where the study_level / gender migration
//   was never applied ("missing-columns": reads of those columns and writes carrying them fail with the real
//   PostgREST errors) or as if it were down ("all": every request fails).
//   POST /__test/age-posts {"username": "…", "hours": n}: moves that user's feed posts n hours into the past (D-125).
//   POST /__test/recovery-link {"email": "…"} returns the reset link that would have been e-mailed.
//   And POST /__test/make-admin {"username": "…"}: adds that user to public.app_admins (account directory).
//   And POST /__test/pronote-link {"username": "…"}: a Pronote link as a real sync leaves it (D-110): an import, a
//   linked subject with two grades, and a token the app cannot open (no Pronote server is reachable in tests).
//   With "provider": "ecoledirecte", the same for École Directe (D-111).
//   And POST /__test/school-links {"username": "…"}: the state the scheduled sync left on that person's links (D-112).
//   Off by default; it exists only in this fake server (the app has no test hook at all).
// Then in .env.local: NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:<port>
//                     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local-fake-key
import { PGlite, types } from "@electric-sql/pglite";
import { createHash, createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { SUPABASE_SHIM_SQL } from "./pglite-supabase-shim.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const PORT = Number(option("--port", "54321"));
const DATA_DIR = option("--data", null);
const TEST_CLOCK = args.includes("--test-clock");
const MIGRATIONS = option("--migrations", "supabase/migrations");
const JWT_SECRET = randomBytes(32);
// The stand-in for Supabase's SECRET key (D-112): with --test-clock only, this exact made-up value acts as
// service_role (bypasses RLS), like the real secret key. Not a real key: it opens nothing but this local server.
const FAKE_SECRET_KEY = "sb_secret_local-fake-key-for-tests-only";
const SERVICE_CLAIMS = { role: "service_role", sub: "" };
const ACCESS_TTL = 3600;

// Return values the way PostgREST serialises them in JSON.
const parsers = {
  [types.NUMERIC]: (v) => Number(v),
  [types.DATE]: (v) => v,
  [types.TIMESTAMPTZ]: (v) => new Date(v).toISOString(),
  [types.TIMESTAMP]: (v) => v,
};
const db = DATA_DIR ? new PGlite(DATA_DIR) : new PGlite();

async function migrate() {
  await db.exec(`create table if not exists public._fake_migrations (name text primary key)`);
  const hasShim = (await db.query(`select 1 from pg_namespace where nspname = 'auth'`)).rows.length > 0;
  if (!hasShim) await db.exec(SUPABASE_SHIM_SQL);
  const applied = new Set(
    (await db.query(`select name from public._fake_migrations`)).rows.map((r) => r.name),
  );
  for (const file of readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    if (applied.has(file)) continue;
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
    await db.query(`insert into public._fake_migrations (name) values ($1)`, [file]);
    console.log(`[fake-supabase] applied ${file}`);
  }
  await db.exec(`revoke all on public._fake_migrations from anon, authenticated`);
}

// --- JWT (HS256) ------------------------------------------------------------
const b64url = (input) => Buffer.from(input).toString("base64url");
function signJwt(payload) {
  const head = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac("sha256", JWT_SECRET).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}
function verifyJwt(token) {
  const [head, body, sig] = String(token ?? "").split(".");
  if (!head || !body || !sig) return null;
  const expected = createHmac("sha256", JWT_SECRET).update(`${head}.${body}`).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString());
  return payload.exp > Date.now() / 1000 ? payload : null;
}

const claimsOf = (bearer) => (TEST_CLOCK && bearer === FAKE_SECRET_KEY ? SERVICE_CLAIMS : verifyJwt(bearer));

// --- Auth -------------------------------------------------------------------
const refreshTokens = new Map(); // token -> user id
const hashPassword = (password, salt = randomBytes(16).toString("hex")) =>
  `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
function checkPassword(password, stored) {
  const [salt, hash] = String(stored ?? "").split(":");
  if (!salt || !hash) return false;
  return timingSafeEqual(Buffer.from(hash, "hex"), scryptSync(password, salt, 32));
}
const toUser = (row) => ({
  id: row.id,
  aud: "authenticated",
  role: "authenticated",
  email: row.email,
  email_confirmed_at: row.created_at,
  phone: "",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: row.raw_user_meta_data ?? {},
  identities: [],
  created_at: row.created_at,
  updated_at: row.created_at,
});
function session(row) {
  const now = Math.floor(Date.now() / 1000);
  const refresh = randomBytes(24).toString("hex");
  refreshTokens.set(refresh, row.id);
  return {
    access_token: signJwt({
      sub: row.id,
      aud: "authenticated",
      role: "authenticated",
      email: row.email,
      iat: now,
      exp: now + ACCESS_TTL,
      session_id: randomUUID(),
    }),
    token_type: "bearer",
    expires_in: ACCESS_TTL,
    expires_at: now + ACCESS_TTL,
    refresh_token: refresh,
    user: toUser(row),
  };
}
/** Pending password resets: one-time code → who and which PKCE challenge; the "outbox" replaces the e-mail. */
const recoveryCodes = new Map();
const recoveryOutbox = new Map();
const authError = (status, code, msg) => [status, { code: status, error_code: code, msg, message: msg }];
const findUser = async (where, value) =>
  (await db.query(`select * from auth.users where ${where} = $1`, [value])).rows[0];

async function handleAuth(method, path, url, body, bearer) {
  if (method === "POST" && path === "/signup") {
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(body.password ?? "");
    if (!email.includes("@") || password.length < 8)
      return authError(422, "validation_failed", "Invalid email or password");
    if (await findUser("email", email))
      return authError(422, "user_already_exists", "User already registered");
    const id = randomUUID();
    await db.query(
      `insert into auth.users (id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, last_sign_in_at)
        values ($1, $2, $3, $4, now(), now())`,
      [id, email, hashPassword(password), JSON.stringify(body.data ?? {})],
    );
    return [200, session(await findUser("id", id))];
  }
  if (method === "POST" && path === "/token") {
    const grant = url.searchParams.get("grant_type");
    if (grant === "password") {
      const row = await findUser(
        "email",
        String(body.email ?? "")
          .trim()
          .toLowerCase(),
      );
      if (!row || !checkPassword(String(body.password ?? ""), row.encrypted_password))
        return authError(400, "invalid_credentials", "Invalid login credentials");
      await db.query(`update auth.users set last_sign_in_at = now() where id = $1`, [row.id]);
      return [200, session(row)];
    }
    if (grant === "refresh_token") {
      const id = refreshTokens.get(body.refresh_token);
      const row = id && (await findUser("id", id));
      if (!row) return authError(400, "refresh_token_not_found", "Invalid Refresh Token");
      refreshTokens.delete(body.refresh_token);
      return [200, session(row)];
    }
    if (grant === "pkce") {
      const pending = recoveryCodes.get(body.auth_code);
      const challenge = createHash("sha256")
        .update(String(body.code_verifier ?? ""))
        .digest("base64url");
      if (!pending || challenge !== pending.challenge)
        return authError(404, "flow_state_not_found", "Invalid flow state");
      recoveryCodes.delete(body.auth_code); // single use
      const row = await findUser("id", pending.userId);
      return [200, session(row)];
    }
    return authError(400, "unsupported_grant_type", "Unsupported grant type");
  }
  if (method === "GET" && path === "/user") {
    const claims = verifyJwt(bearer);
    const row = claims && (await findUser("id", claims.sub));
    if (!row) return authError(403, "bad_jwt", "invalid JWT");
    return [200, toUser(row)];
  }
  if (method === "POST" && path === "/recover") {
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const row = await findUser("email", email);
    const redirectTo = url.searchParams.get("redirect_to");
    if (row && redirectTo) {
      const code = randomUUID();
      recoveryCodes.set(code, { userId: row.id, challenge: body.code_challenge });
      recoveryOutbox.set(email, `${redirectTo}?code=${code}`);
    }
    return [200, {}]; // same answer for an unknown address, like Supabase
  }
  if (method === "PUT" && path === "/user") {
    const claims = verifyJwt(bearer);
    const row = claims && (await findUser("id", claims.sub));
    if (!row) return authError(403, "bad_jwt", "invalid JWT");
    const password = String(body.password ?? "");
    if (checkPassword(password, row.encrypted_password))
      return authError(422, "same_password", "New password should be different from the old password.");
    await db.query(`update auth.users set encrypted_password = $1 where id = $2`, [
      hashPassword(password),
      row.id,
    ]);
    return [200, toUser(row)];
  }
  if (method === "POST" && path === "/logout") {
    return [204, null];
  }
  return authError(404, "not_found", `Fake auth: ${method} ${path} not supported`);
}

// --- PostgREST subset -------------------------------------------------------
const IDENT = /^[a-z_][a-z0-9_]*$/;
const ident = (name) => {
  if (!IDENT.test(name)) throw new RestError(400, "PGRST100", `Invalid identifier: ${name}`);
  return `"${name}"`;
};
class RestError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const OPS = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" };
const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

function buildWhere(url, params) {
  const clauses = [];
  for (const [key, raw] of url.searchParams) {
    if (RESERVED.has(key)) continue;
    const column = ident(key);
    const dot = raw.indexOf(".");
    const op = raw.slice(0, dot);
    const value = raw.slice(dot + 1);
    if (op in OPS) {
      params.push(value);
      clauses.push(`${column} ${OPS[op]} $${params.length}`);
    } else if (op === "ilike" || op === "like") {
      // PostgREST uses * as the URL wildcard; SQL % is also accepted as sent by the app.
      params.push(value.replace(/\*/g, "%"));
      clauses.push(`${column} ${op} $${params.length}`);
    } else if (op === "is") {
      const v = { null: "null", true: "true", false: "false" }[value];
      if (!v) throw new RestError(400, "PGRST100", `Unsupported is.${value}`);
      clauses.push(`${column} is ${v}`);
    } else if (op === "in") {
      const list = value
        .replace(/^\(|\)$/g, "")
        .split(",")
        .map((v) => v.replace(/^"|"$/g, ""));
      const holders = list.map((v) => {
        params.push(v);
        return `$${params.length}`;
      });
      clauses.push(holders.length ? `${column} in (${holders.join(", ")})` : "false");
    } else {
      throw new RestError(400, "PGRST100", `Unsupported filter: ${key}=${raw}`);
    }
  }
  return clauses.length ? ` where ${clauses.join(" and ")}` : "";
}

function buildSelect(url) {
  const select = url.searchParams.get("select") ?? "*";
  if (select.trim() === "*") return "*";
  return select
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)
    .map(ident)
    .join(", ");
}

function buildOrder(url) {
  const order = url.searchParams.get("order");
  if (!order) return "";
  const parts = order.split(",").map((part) => {
    const [col, ...mods] = part.split(".");
    let sql = ident(col);
    for (const m of mods) {
      if (m === "asc" || m === "desc") sql += ` ${m}`;
      else if (m === "nullsfirst") sql += " nulls first";
      else if (m === "nullslast") sql += " nulls last";
      else throw new RestError(400, "PGRST100", `Unsupported order modifier: ${m}`);
    }
    return sql;
  });
  return ` order by ${parts.join(", ")}`;
}

function buildPaging(url) {
  let sql = "";
  const limit = url.searchParams.get("limit");
  const offset = url.searchParams.get("offset");
  if (limit !== null) sql += ` limit ${Math.max(0, Number.parseInt(limit, 10) || 0)}`;
  if (offset !== null) sql += ` offset ${Math.max(0, Number.parseInt(offset, 10) || 0)}`;
  return sql;
}

const PG_STATUS = { 42501: 403, 23505: 409, 23503: 409, 23514: 400, "22P02": 400, 42703: 400, "42P01": 404 };

// user id -> "missing-columns" | "all" (test hook /__test/break-education, only with --test-clock)
const BROKEN_EDUCATION = new Map();

function assertEducationWorks(method, table, url, body, claims) {
  const mode = table === "user_education" && claims?.sub ? BROKEN_EDUCATION.get(claims.sub) : undefined;
  if (!mode) return;
  if (mode === "all") throw new RestError(500, "XX000", "simulated outage of user_education");
  const columns = /study_level|gender/;
  if (method === "GET" || method === "HEAD") {
    if (columns.test(url.searchParams.get("select") ?? ""))
      throw new RestError(400, "42703", "column user_education.study_level does not exist");
  } else if ([body].flat().some((row) => row && Object.keys(row).some((k) => columns.test(k)))) {
    throw new RestError(
      400,
      "PGRST204",
      "Could not find the 'gender' column of 'user_education' in the schema cache",
    );
  }
}

async function handleRest(method, table, url, body, headers, claims) {
  assertEducationWorks(method, table, url, body, claims);
  const prefer = String(headers["prefer"] ?? "");
  const returning = prefer.includes("return=representation");
  const params = [];
  let sql;
  const t = `public.${ident(table)}`;

  if (method === "GET" || method === "HEAD") {
    sql = `select ${buildSelect(url)} from ${t}${buildWhere(url, params)}${buildOrder(url)}${buildPaging(url)}`;
  } else if (method === "POST") {
    const rows = Array.isArray(body) ? body : [body];
    if (rows.length === 0) return [201, []];
    const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const values = rows.map((row) => {
      const holders = columns.map((c) => {
        if (!(c in row)) return "default";
        params.push(row[c]);
        return `$${params.length}`;
      });
      return `(${holders.join(", ")})`;
    });
    // `{}` inserts a row of defaults, as PostgREST does (one row only: enough for the app).
    sql =
      columns.length === 0
        ? `insert into ${t} default values`
        : `insert into ${t} (${columns.map(ident).join(", ")}) values ${values.join(", ")}`;
    if (prefer.includes("resolution=merge-duplicates")) {
      const target = (url.searchParams.get("on_conflict") ?? "id").split(",").map(ident).join(", ");
      const updates = columns.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ");
      sql += ` on conflict (${target}) do update set ${updates}`;
    } else if (prefer.includes("resolution=ignore-duplicates")) {
      sql += " on conflict do nothing";
    }
    sql += ` returning ${buildSelect(url)}`;
  } else if (method === "PATCH") {
    const columns = Object.keys(body ?? {});
    if (columns.length === 0) throw new RestError(400, "PGRST102", "Empty update");
    const sets = columns.map((c) => {
      params.push(body[c]);
      return `${ident(c)} = $${params.length}`;
    });
    sql = `update ${t} set ${sets.join(", ")}${buildWhere(url, params)} returning ${buildSelect(url)}`;
  } else if (method === "DELETE") {
    sql = `delete from ${t}${buildWhere(url, params)} returning ${buildSelect(url)}`;
  } else {
    throw new RestError(405, "PGRST000", `Method ${method} not supported`);
  }

  const result = await db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [claims?.sub ?? ""]);
    await tx.exec(
      `set local role ${claims?.role === "service_role" ? "service_role" : claims ? "authenticated" : "anon"}`,
    );
    return tx.query(sql, params, { parsers });
  });
  const rows = result.rows;

  const wantsObject = String(headers["accept"] ?? "").includes("application/vnd.pgrst.object+json");
  if (wantsObject) {
    if (rows.length !== 1) {
      throw new RestError(
        406,
        "PGRST116",
        `JSON object requested, multiple (or no) rows returned (${rows.length} rows)`,
      );
    }
    return [method === "POST" ? 201 : 200, rows[0]];
  }
  if (method === "GET" || method === "HEAD")
    return [200, rows, { "content-range": `0-${rows.length - 1}/*` }];
  if (!returning) return [method === "POST" ? 201 : 204, null];
  return [method === "POST" ? 201 : 200, rows];
}

// --- RPC (database functions) -----------------------------------------------
async function handleRpc(fn, body, claims) {
  const args = Object.entries(body ?? {});
  const params = args.map(([, v]) => v);
  const list = args.map(([k], i) => `${ident(k)} => $${i + 1}`).join(", ");
  const meta = await db.query(
    `select p.proretset as set, t.typtype as kind, t.typname as type
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_type t on t.oid = p.prorettype
      where n.nspname = 'public' and p.proname = $1 limit 1`,
    [fn],
  );
  const info = meta.rows[0];
  if (!info) throw new RestError(404, "PGRST202", `Could not find the function public.${fn}`);
  const sql =
    info.kind === "c" || info.set
      ? `select * from public.${ident(fn)}(${list})`
      : `select public.${ident(fn)}(${list}) as value`;
  const result = await db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [claims?.sub ?? ""]);
    await tx.exec(
      `set local role ${claims?.role === "service_role" ? "service_role" : claims ? "authenticated" : "anon"}`,
    );
    return tx.query(sql, params, { parsers });
  });
  if (info.set) return [200, result.rows];
  if (info.type === "void") return [204, null];
  if (info.kind === "c") return [200, result.rows[0] ?? null];
  return [200, result.rows[0]?.value ?? null];
}

// --- HTTP -------------------------------------------------------------------
async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new RestError(400, "PGRST102", "Invalid JSON body");
  }
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS, HEAD",
  "access-control-expose-headers": "content-range",
};

function send(res, status, payload, extra = {}) {
  const headers = { ...CORS, ...extra };
  if (payload === null || status === 204) {
    res.writeHead(status === 200 ? 204 : status, headers);
    return res.end();
  }
  res.writeHead(status, { ...headers, "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  const method = req.method ?? "GET";
  if (method === "OPTIONS") return send(res, 204, null);
  const bearer = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  try {
    const body = method === "GET" || method === "HEAD" ? {} : await readBody(req);
    if (url.pathname.startsWith("/auth/v1/")) {
      const [status, payload] = await handleAuth(method, url.pathname.slice(8), url, body, bearer);
      return send(res, status, payload);
    }
    const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_][a-z0-9_]*)$/);
    if (rpc && method === "POST") {
      const [status, payload] = await handleRpc(rpc[1], body, claimsOf(bearer));
      return send(res, status, payload);
    }
    const rest = url.pathname.match(/^\/rest\/v1\/([a-z_][a-z0-9_]*)$/);
    if (rest) {
      const claims = claimsOf(bearer); // invalid or missing token → anon, like PostgREST with the publishable key
      const [status, payload, extra] = await handleRest(method, rest[1], url, body, req.headers, claims);
      return send(res, status, payload, extra);
    }
    if (TEST_CLOCK && url.pathname === "/__test/advance-clock" && method === "POST") {
      const minutes = Number(body?.minutes);
      if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 600)
        throw new RestError(400, "FAKE001", "minutes must be a number between 0 and 600");
      // Optional: only the running session of this user (tests run in parallel on one server).
      const username = typeof body?.username === "string" ? body.username : null;
      // Superuser connection: the app's roles cannot change these columns, this endpoint can.
      // Optional too: « lockedPhone » moves the last heartbeat back as well, as when the screen is off (D-140).
      const lockedPhone = body?.lockedPhone === true;
      const moved = await db.query(
        `update public.study_sessions set started_at = started_at - make_interval(mins => $1::int),
            last_heartbeat_at = case when $3::boolean
              then last_heartbeat_at - make_interval(mins => $1::int) else last_heartbeat_at end
          where status = 'in_progress'
            and ($2::text is null or user_id = (select id from public.profiles where username = $2::text))`,
        [Math.round(minutes), username, lockedPhone],
      );
      return send(res, 200, { shifted: moved.affectedRows ?? 0 });
    }
    if (TEST_CLOCK && url.pathname === "/__test/age-posts" && method === "POST") {
      // D-125: moves that user's posts n hours into the past, so a test can see them leave the 24-hour feed.
      const hours = Number(body?.hours);
      const username = typeof body?.username === "string" ? body.username : "";
      if (!Number.isFinite(hours) || hours <= 0 || hours > 240 || !username)
        throw new RestError(400, "FAKE001", "hours (0-240) and username are required");
      const moved = await db.query(
        `update public.posts set created_at = created_at - make_interval(hours => $1::int)
          where user_id = (select id from public.profiles where username = $2::text)`,
        [Math.round(hours), username],
      );
      return send(res, 200, { shifted: moved.affectedRows ?? 0 });
    }
    if (TEST_CLOCK && url.pathname === "/__test/break-education" && method === "POST") {
      const mode = body?.mode;
      if (!["missing-columns", "all", "none"].includes(mode) || typeof body?.username !== "string")
        throw new RestError(400, "FAKE001", "username and mode (missing-columns | all | none) are required");
      const found = await db.query(`select id from public.profiles where username = $1`, [body.username]);
      const id = found.rows[0]?.id;
      if (!id) throw new RestError(404, "FAKE002", "unknown username");
      if (mode === "none") BROKEN_EDUCATION.delete(id);
      else BROKEN_EDUCATION.set(id, mode);
      return send(res, 200, { id, mode });
    }
    if (TEST_CLOCK && url.pathname === "/__test/make-admin" && method === "POST") {
      // Same as the founders' manual SQL insert into public.app_admins (the API never allows it).
      if (typeof body?.username !== "string") throw new RestError(400, "FAKE001", "username is required");
      const found = await db.query(`select id from public.profiles where username = $1`, [body.username]);
      const id = found.rows[0]?.id;
      if (!id) throw new RestError(404, "FAKE002", "unknown username");
      await db.query(`insert into public.app_admins (user_id) values ($1) on conflict do nothing`, [id]);
      return send(res, 200, { id });
    }
    if (TEST_CLOCK && url.pathname === "/__test/pronote-link" && method === "POST") {
      if (typeof body?.username !== "string") throw new RestError(400, "FAKE001", "username is required");
      const found = await db.query(`select id from public.profiles where username = $1`, [body.username]);
      const id = found.rows[0]?.id;
      if (!id) throw new RestError(404, "FAKE002", "unknown username");
      const ed = body.provider === "ecoledirecte";
      const p = ed ? "ecoledirecte" : "pronote";
      const imp = await db.query(
        `insert into public.grade_imports (user_id, source) values ($1, $2) returning id`,
        [id, p],
      );
      const importId = imp.rows[0].id;
      const subject = await db.query(
        `insert into public.subjects (user_id, name, import_id, external_id)
         values ($1, $3, $2, $4) returning id`,
        [id, importId, ed ? "Histoire-géographie" : "Physique-chimie", `${p}:subject:demo`],
      );
      await db.query(
        `insert into public.grades (user_id, subject_id, value, max_value, coefficient, graded_on, label, import_id, external_id)
         values ($1, $2, 15, 20, 2, current_date - 3, 'Contrôle optique', $3, $4 || ':grade:demo-1'),
                ($1, $2, 7, 10, 1, current_date - 1, 'Interrogation', $3, $4 || ':grade:demo-2')`,
        [id, subject.rows[0].id, importId, p],
      );
      await db.query(
        `insert into public.school_connections
           (user_id, provider, instance_url, username, account_kind, device_uuid, token_ciphertext, establishment, import_id, last_synced_at)
         values ($1, $3, $4, 'demonstration', 6, gen_random_uuid(),
                 'v1.not-a-token.made-by-the-test-server', 'Lycée de démonstration', $2, now() - interval '3 hours')`,
        [id, importId, p, ed ? "https://api.ecoledirecte.com/" : "https://demo.index-education.net/pronote/"],
      );
      return send(res, 200, { id, importId });
    }
    if (TEST_CLOCK && url.pathname === "/__test/school-links" && method === "POST") {
      // What the scheduled sync left on one person's links (D-112): never the encrypted credentials.
      const found = await db.query(
        `select c.provider, c.needs_relink, c.sync_claimed_at is not null as claimed, c.last_synced_at
           from public.school_connections c join public.profiles p on p.id = c.user_id
          where p.username = $1 order by c.provider`,
        [String(body?.username ?? "")],
      );
      return send(res, 200, { links: found.rows });
    }
    if (TEST_CLOCK && url.pathname === "/__test/recovery-link" && method === "POST") {
      // No e-mail is sent here: the test reads the link that Supabase would have e-mailed.
      const link = recoveryOutbox.get(String(body?.email ?? "").toLowerCase()) ?? null;
      return send(res, 200, { link });
    }
    if (url.pathname === "/health") return send(res, 200, { ok: true });
    return send(res, 404, { message: `Fake Supabase: ${method} ${url.pathname} not supported` });
  } catch (error) {
    const pgCode = error?.code;
    const status = error instanceof RestError ? error.status : (PG_STATUS[pgCode] ?? 400);
    if (!(error instanceof RestError))
      console.warn(`[fake-supabase] ${method} ${url.pathname}: ${error?.message}`);
    return send(res, status, {
      code: String(pgCode ?? "PGRST000"),
      message: error?.message ?? "Unknown error",
      details: error?.detail ?? null,
      hint: error?.hint ?? null,
    });
  }
});

const isNewData = DATA_DIR ? !existsSync(DATA_DIR) : true;
await migrate();
server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `[fake-supabase] FAKE Supabase (local dev/tests only) on http://127.0.0.1:${PORT}` +
      (DATA_DIR ? ` — data in ${DATA_DIR}${isNewData ? " (new)" : ""}` : " — in-memory"),
  );
});
