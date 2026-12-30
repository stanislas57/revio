/**
 * The end of a planned session (D-140): a short vibration where the phone allows it and, when Revio is in the
 * background with notifications already allowed (the daily reminder), one notification that opens the session.
 * It asks for nothing and sends nothing: a browser that freezes a locked page shows « C'est l'heure ! » on return.
 */
export function signalTimeUp(sessionId: string): void {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {}
  if (document.visibilityState !== "hidden") return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  void navigator.serviceWorker
    ?.getRegistration("/")
    .then((registration) =>
      registration?.showNotification("C'est l'heure !", {
        body: "Ta séance est finie : termine-la pour récolter ton arbre.",
        icon: "/icon/192",
        tag: `revio-session-${sessionId}`,
        data: { url: "/focus" },
      }),
    )
    .catch(() => {});
}
