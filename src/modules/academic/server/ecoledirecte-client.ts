import "server-only";
import { ED_OK, ED_SECURITY_QUESTION, type EdCredentials, type EdFa } from "../domain/ecoledirecte";

/**
 * The only place Revio talks to École Directe (D-111): its website's API, no official one. Requests go to
 * https://api.ecoledirecte.com only (no redirect followed), 15 s and 5 MB at most. Checked against the real server on
 * 28/12/2026 up to the login answer (GTK cookie, then code 505 for a wrong password); the security question and the
 * grades follow the community documentation of the API, unverified without a real account.
 */

const BASE = "https://api.ecoledirecte.com/v3/";
/** The website version École Directe expects (an old one can be refused, code 517). */
const VERSION = "4.75.0";
const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const MAX_BYTES = 5 * 1024 * 1024;

export class EdError extends Error {
  constructor(readonly code: number | null) {
    super(`École Directe answered ${code ?? "nothing usable"}`);
    this.name = "EdError";
  }
}

/** Cookies and the GTK header of one École Directe session (never stored). */
export type EdSession = { cookies: string; gtk: string | null; token: string };

type EdAnswer = { code: number; token: string; data: unknown };

async function call(
  path: string,
  init: { body?: unknown; session?: Partial<EdSession>; method?: "GET" | "POST" },
): Promise<{ answer: EdAnswer | null; setCookies: string[] }> {
  const url = new URL(path, BASE);
  url.searchParams.set("v", VERSION);
  if (url.origin !== "https://api.ecoledirecte.com") throw new EdError(null);
  const headers: Record<string, string> = { "User-Agent": UA };
  if (init.session?.cookies) headers.Cookie = init.session.cookies;
  if (init.session?.gtk) headers["X-Gtk"] = init.session.gtk;
  if (init.session?.token) headers["X-Token"] = init.session.token;
  let body: string | undefined;
  if (init.method !== "GET") {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = `data=${encodeURIComponent(JSON.stringify(init.body ?? {}))}`;
  }
  const res = await fetch(url.href, {
    method: init.method ?? "POST",
    headers,
    body,
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new EdError(null);
  let answer: EdAnswer | null = null;
  try {
    const json = JSON.parse(text) as { code?: unknown; token?: unknown; data?: unknown };
    if (typeof json.code === "number")
      answer = { code: json.code, token: typeof json.token === "string" ? json.token : "", data: json.data };
  } catch {
    answer = null;
  }
  return { answer, setCookies: res.headers.getSetCookie() };
}

const jar = (setCookies: string[], previous = "") => {
  const all = new Map(
    previous
      .split("; ")
      .filter(Boolean)
      .map((c) => [c.split("=")[0]!, c] as const),
  );
  for (const c of setCookies) {
    const pair = c.split(";")[0]!;
    all.set(pair.split("=")[0]!, pair);
  }
  return [...all.values()].join("; ");
};

export type EdLogin =
  | { kind: "ok"; session: EdSession; accountId: string; establishment: string | null }
  | { kind: "question"; session: EdSession };

/** Logs in. With `fa` (the security answer kept earlier), École Directe does not ask its question again. */
export async function edLogin(creds: EdCredentials, fa?: EdFa): Promise<EdLogin> {
  const first = await call("login.awp?gtk=1", { method: "GET" });
  const cookies = jar(first.setCookies);
  const gtk = cookies
    .split("; ")
    .find((c) => c.startsWith("GTK="))
    ?.slice(4);
  const session: EdSession = { cookies, gtk: gtk ?? null, token: "" };
  const { answer, setCookies } = await call("login.awp", {
    session,
    body: {
      identifiant: creds.identifiant,
      motdepasse: creds.motdepasse,
      isReLogin: false,
      uuid: "",
      fa: fa ? [fa] : [],
    },
  });
  if (!answer) throw new EdError(null);
  const next: EdSession = { ...session, cookies: jar(setCookies, cookies), token: answer.token };
  if (answer.code === ED_SECURITY_QUESTION && answer.token) return { kind: "question", session: next };
  if (answer.code !== ED_OK || !answer.token) throw new EdError(answer.code);
  const accounts = (
    answer.data as { accounts?: { id?: unknown; typeCompte?: unknown; nomEtablissement?: unknown }[] }
  )?.accounts;
  const student = accounts?.find((a) => a.typeCompte === "E") ?? accounts?.[0];
  if (!student || (typeof student.id !== "number" && typeof student.id !== "string")) throw new EdError(null);
  return {
    kind: "ok",
    session: next,
    accountId: String(student.id),
    establishment:
      typeof student.nomEtablissement === "string" ? student.nomEtablissement.slice(0, 120) : null,
  };
}

/** The security question (still encoded: `parseEdQuestion` reads it). */
export async function edQuestion(session: EdSession): Promise<unknown> {
  const { answer } = await call("connexion/doubleauth.awp?verbe=get", { session, body: {} });
  if (!answer || answer.code !== ED_OK) throw new EdError(answer?.code ?? null);
  return answer.data;
}

/** Sends the chosen answer (its raw value); École Directe gives back what to send at the next logins. */
export async function edAnswer(session: EdSession, choice: string): Promise<EdFa> {
  const { answer } = await call("connexion/doubleauth.awp?verbe=post", { session, body: { choix: choice } });
  const data = answer?.data as { cn?: unknown; cv?: unknown } | undefined;
  if (!answer || answer.code !== ED_OK || typeof data?.cn !== "string" || typeof data.cv !== "string")
    throw new EdError(answer?.code ?? null);
  return { cn: data.cn, cv: data.cv };
}

/** The grades of the current school year (raw: `parseEdGrades` reads them). */
export async function edGrades(session: EdSession, accountId: string): Promise<unknown> {
  if (!/^\d{1,12}$/.test(accountId)) throw new EdError(null);
  const { answer } = await call(`eleves/${accountId}/notes.awp?verbe=get`, {
    session,
    body: { anneeScolaire: "" },
  });
  if (!answer || answer.code !== ED_OK) throw new EdError(answer?.code ?? null);
  return answer.data;
}
