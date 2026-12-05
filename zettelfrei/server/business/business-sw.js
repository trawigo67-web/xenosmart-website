// Mailcut Business: minimaler Service Worker (nur damit Android die App installieren kann; speichert nichts).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
