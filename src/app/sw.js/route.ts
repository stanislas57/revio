// The service worker of the daily reminder (D-131): it only shows the notification and opens Revio on tap.
// No cache, no offline mode, no data kept on the device.
const SCRIPT = `
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  const title = data.title || "Revio";
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || "",
    icon: "/icon/192",
    tag: data.tag || "revio-daily-reminder",
    data: { url: data.url || "/accueil" },
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/accueil";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ("focus" in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
`;

export function GET() {
  return new Response(SCRIPT, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
      "Service-Worker-Allowed": "/",
    },
  });
}
