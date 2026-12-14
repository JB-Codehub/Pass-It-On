/* Only opaque event IDs enter this worker. The destination performs a fresh authorization check. */
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
self.addEventListener("push", (event) => {
  let id;
  try {
    id = event.data?.json()?.id;
  } catch {}
  const valid = typeof id === "string" && uuid.test(id);
  event.waitUntil(
    self.registration.showNotification("Pass It On", {
      body: "You have a new update.",
      icon: "/assets/pwa/icon-192.png",
      tag: valid ? "pio-" + id : "pio-update",
      data: { id: valid ? id : null },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const id = event.notification.data?.id;
  const url = new URL("/notifications", self.location.origin);
  if (typeof id === "string" && uuid.test(id)) url.searchParams.set("open", id);
  event.waitUntil(
    (async () => {
      const existing = (
        await self.clients.matchAll({
          type: "window",
          includeUncontrolled: true,
        })
      )[0];
      if (existing) {
        const navigated = await existing.navigate(url.href).catch(() => null);
        if (navigated) {
          await navigated.focus();
          return;
        }
      }
      await self.clients.openWindow(url.href);
    })(),
  );
});
