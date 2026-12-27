import "server-only";
import {
  AccessDeniedError,
  AccountDisabledError,
  BadCredentialsError,
  RateLimitedError,
  SecurityError,
  SessionExpiredError,
  SuspendedIPError,
  TabLocation,
  UnreachableError,
  createSessionHandle,
  gradesOverview,
  loginQrCode,
  loginToken,
  type SessionHandle,
} from "pawnote";
import { isPronoteUrl, type PronoteGradeInput, type PronoteQr } from "../domain/pronote";

/**
 * The only place Revio talks to Pronote (D-110), through the unofficial pawnote library. Every request goes through
 * `guardedFetch`: https on index-education.net only (redirects included), 15 s at most, 5 MB at most.
 */

type PawnoteRequest = {
  url: URL;
  method?: "GET" | "POST";
  content?: string;
  headers?: Record<string, string> | Headers;
  redirect?: "follow" | "manual";
};

const MAX_BYTES = 5 * 1024 * 1024;

async function guardedFetch(req: PawnoteRequest) {
  let url = new URL(req.url.href);
  for (let hop = 0; hop < 5; hop++) {
    if (!isPronoteUrl(url.href)) throw new UnreachableError(url.hostname);
    const res = await fetch(url.href, {
      method: req.method ?? "GET",
      headers: req.headers ?? {},
      body: req.content,
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location && req.redirect !== "manual") {
      url = new URL(location, url);
      continue;
    }
    let content = await res.text();
    if (content.length > MAX_BYTES) throw new UnreachableError(url.hostname);
    // PRONOTE 2026 writes « Start ({…});} catch » where pawnote 1.6.2 expects « Start ({…})} catch »: without this, the
    // login page is not read at all (checked on the demo server, PRONOTE 2026.2.9). Remove once pawnote reads it.
    if (/\/mobile\.[a-z]+\.html$/.test(url.pathname))
      content = content.replace(/\);\s*\}\s*catch/, ")} catch");
    return { status: res.status, content, headers: res.headers };
  }
  throw new UnreachableError(url.hostname);
}

/** What must be kept to resume the session: sealed before it is stored. */
export type PronoteSecret = { token: string; navigatorIdentifier?: string };

export type PronoteLogin = {
  session: SessionHandle;
  url: string;
  username: string;
  kind: number;
  secret: PronoteSecret;
};

function toLogin(session: SessionHandle, r: Awaited<ReturnType<typeof loginToken>>): PronoteLogin {
  return {
    session,
    url: r.url,
    username: r.username,
    kind: r.kind,
    secret: { token: r.token, navigatorIdentifier: r.navigatorIdentifier },
  };
}

/** First login, with the QR code of the Pronote mobile app and the 4-digit code chosen with it. */
export async function loginWithQr(qr: PronoteQr, pin: string, deviceUUID: string): Promise<PronoteLogin> {
  const session = createSessionHandle(guardedFetch);
  const refresh = await loginQrCode(session, { deviceUUID, pin, qr });
  if (!isPronoteUrl(refresh.url)) throw new UnreachableError("url");
  return toLogin(session, refresh);
}

/** Next logins: the token is replaced by a new one each time, which must be stored at once. */
export async function loginWithToken(input: {
  url: string;
  username: string;
  kind: number;
  deviceUUID: string;
  secret: PronoteSecret;
}): Promise<PronoteLogin> {
  if (!isPronoteUrl(input.url)) throw new UnreachableError("url");
  const session = createSessionHandle(guardedFetch);
  const refresh = await loginToken(session, {
    url: input.url,
    kind: input.kind as 6 | 7 | 8,
    username: input.username,
    token: input.secret.token,
    deviceUUID: input.deviceUUID,
    navigatorIdentifier: input.secret.navigatorIdentifier,
  });
  return toLogin(session, refresh);
}

const parisDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });

/**
 * The grades of every period of the year. `complete` is false when a period could not be read (then the sync removes
 * nothing).
 */
export async function readGrades(
  session: SessionHandle,
): Promise<{ grades: PronoteGradeInput[]; complete: boolean; establishment: string | null }> {
  const tab = session.userResource.tabs.get(TabLocation.Grades);
  if (!tab)
    return { grades: [], complete: false, establishment: session.userResource.establishmentName || null };
  const grades: PronoteGradeInput[] = [];
  let complete = true;
  for (const period of tab.periods) {
    try {
      const overview = await gradesOverview(session, period);
      for (const g of overview.grades) {
        grades.push({
          id: g.id,
          subject: { id: g.subject.id, name: g.subject.name },
          value: { kind: g.value.kind, points: g.value.points },
          outOf: { kind: g.outOf.kind, points: g.outOf.points },
          coefficient: g.coefficient,
          date: parisDay.format(g.date),
          comment: g.comment ?? "",
        });
      }
    } catch {
      complete = false;
    }
  }
  return { grades, complete, establishment: session.userResource.establishmentName?.slice(0, 120) || null };
}

/** A sentence for the person, never the raw error (it may hold technical details). */
export function pronoteErrorMessage(e: unknown): string {
  if (e instanceof BadCredentialsError || e instanceof SessionExpiredError)
    return "Pronote a refusé la connexion. Si le QR code a plus de 10 minutes ou si le code ne correspond pas, refais-en un.";
  if (e instanceof SecurityError)
    return "Pronote demande une étape de sécurité (code ou nouveau mot de passe). Fais-la dans Pronote, puis recommence.";
  if (e instanceof AccountDisabledError || e instanceof AccessDeniedError)
    return "Ce compte Pronote n'a pas accès aux notes.";
  if (e instanceof RateLimitedError || e instanceof SuspendedIPError)
    return "Pronote limite les connexions pour le moment. Réessaie plus tard.";
  if (e instanceof UnreachableError) return "Le serveur Pronote ne répond pas. Réessaie plus tard.";
  return "La synchronisation avec Pronote a échoué. Réessaie plus tard.";
}
