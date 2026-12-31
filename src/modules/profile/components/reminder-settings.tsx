"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { BellRing } from "lucide-react";
import { NotImplemented } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
import { hourLabel, REMINDER_HOURS, type DailyReminder } from "../domain/reminders";
import { savePushSubscription, saveReminder } from "../server/reminder-actions";

type Support = "unknown" | "ok" | "unsupported" | "denied";

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

const noSubscribe = () => () => {};

function readSupport(): Support {
  if (typeof window === "undefined") return "unknown";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission === "denied" ? "denied" : "ok";
}

/**
 * The daily reminder (D-131): one free web notification a day, at the chosen hour, only if the day is not validated
 * yet. Turning it on asks the browser for the permission, then remembers this browser (its public push keys only).
 */
export function ReminderSettings({
  reminder,
  vapidKey,
}: {
  reminder: DailyReminder;
  vapidKey: string | null;
}) {
  const [state, setState] = useState<DailyReminder>(reminder);
  const browserSupport = useSyncExternalStore(noSubscribe, readSupport, () => "unknown" as const);
  const [deniedNow, setDeniedNow] = useState(false);
  const support: Support = deniedNow ? "denied" : browserSupport;
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!vapidKey) {
    return (
      <NotImplemented feature="Les rappels quotidiens arrivent bientôt : les notifications ne sont pas encore activées sur Revio." />
    );
  }

  async function subscribeThisBrowser(key: string): Promise<string | null> {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      if (permission === "denied") setDeniedNow(true);
      return "Les notifications n'ont pas été autorisées.";
    }
    const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(key),
      }));
    const json = subscription.toJSON();
    const saved = await savePushSubscription({
      endpoint: json.endpoint ?? "",
      keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" },
    });
    return saved.ok ? null : saved.error.message;
  }

  function save(next: DailyReminder, withPermission: boolean) {
    setMessage(null);
    startTransition(async () => {
      if (withPermission && vapidKey) {
        try {
          const problem = await subscribeThisBrowser(vapidKey);
          if (problem) {
            setMessage(problem);
            return;
          }
        } catch {
          setMessage("Ce navigateur n'a pas pu activer les notifications.");
          return;
        }
      }
      const result = await saveReminder(next);
      if (!result.ok) {
        setMessage(result.error.message);
        return;
      }
      setState(result.data);
      setMessage(
        result.data.enabled ? `C'est noté : un rappel vers ${hourLabel(result.data.hour)}.` : "Rappel coupé.",
      );
    });
  }

  const blocked = support === "unsupported" || support === "denied";

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <BellRing className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <p className="text-sm text-revio-text-readable">
          Une notification par jour au plus, à l&apos;heure choisie, et seulement si tu n&apos;as pas encore
          révisé ce jour-là. Gratuit, et jamais tes notes dans le message. Une notification t&apos;arrive
          aussi quand un ami t&apos;invite en binôme.
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={state.enabled}
        disabled={pending || (blocked && !state.enabled)}
        onClick={() => save({ ...state, enabled: !state.enabled }, !state.enabled)}
        className="inline-flex min-h-11 items-center gap-3 [border-radius:18px_22px_16px_20px/20px_16px_22px_18px] border bg-card px-4 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
      >
        <span
          aria-hidden
          className={cn(
            "relative h-6 w-11 rounded-full transition-colors",
            state.enabled ? "bg-primary" : "bg-muted-foreground/40",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]",
              state.enabled ? "left-[1.375rem]" : "left-0.5",
            )}
          />
        </span>
        Rappel quotidien
      </button>

      <fieldset className="space-y-2" disabled={pending}>
        <legend className="text-sm font-semibold">Vers quelle heure ?</legend>
        <div role="radiogroup" aria-label="Heure du rappel" className="flex flex-wrap gap-2">
          {REMINDER_HOURS.map((hour) => (
            <button
              key={hour}
              type="button"
              role="radio"
              aria-checked={state.hour === hour}
              onClick={() => save({ ...state, hour }, false)}
              className={cn(
                "min-h-11 min-w-14 rounded-2xl border px-3 text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                state.hour === hour ? "border-primary bg-primary text-primary-foreground" : "bg-card",
              )}
            >
              {hourLabel(hour)}
            </button>
          ))}
        </div>
      </fieldset>

      {support === "unsupported" && (
        <p className="text-sm text-muted-foreground">
          Ce navigateur ne reçoit pas les notifications web. Sur iPhone, ajoute d&apos;abord Revio à
          l&apos;écran d&apos;accueil (Partager, puis « Sur l&apos;écran d&apos;accueil »).
        </p>
      )}
      {support === "denied" && (
        <p className="text-sm text-muted-foreground">
          Les notifications sont bloquées pour Revio dans ce navigateur : autorise-les dans ses réglages, puis
          reviens ici.
        </p>
      )}
      <p role="status" className="min-h-5 text-sm font-medium">
        {message}
      </p>
    </div>
  );
}
