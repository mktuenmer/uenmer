/* Service worker de la versión web UENMER: recibe las notificaciones push (iPhone agregado a inicio y navegadores). */
const BASE = self.location.pathname.replace(/\/sw\.js$/, ""); // "/uenmer" o "" (raíz)

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "UENMER", body: e.data ? e.data.text() : "" }; }
  const titulo = d.title || "UENMER";
  e.waitUntil(
    self.registration.showNotification(titulo, {
      body: d.body || "",
      icon: BASE + "/icon-192.png",
      badge: BASE + "/icon-192.png",
      tag: d.data && d.data.id ? String(d.data.id) : undefined,
      data: d.data || {},
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const ruta = (e.notification.data && e.notification.data.ruta) || "/";
  const destino = BASE + (ruta.startsWith("/") ? ruta : "/" + ruta);
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const v of ventanas) {
      if (v.url.includes(BASE)) {
        await v.focus();
        try { const r = await v.navigate(destino); if (r) return; } catch { /* iPhone: navigate no disponible */ }
        break;
      }
    }
    await self.clients.openWindow(destino);
  })());
});
