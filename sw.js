// =========================================================
// Service Worker: speichert die App auf dem Handy, damit sie offline läuft.
//
// WICHTIG: Bei JEDER Änderung (Code, Design oder Inhalte) die VERSION
// hochzählen, z. B. "v2" → "v3". Sonst zeigt das Handy weiter die alte Version.
// =========================================================

const VERSION = "v3";
const CACHE = `grammatico-${VERSION}`;

// Alle Dateien, die offline verfügbar sein sollen.
// Neue Datei angelegt? Hier eintragen.
const DATEIEN = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "manifest.webmanifest",
  "data/themen.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];

// Installieren: alle Dateien frisch vom Server holen und speichern
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(DATEIEN.map(u => new Request(u, { cache: "reload" }))))
  );
  // Beim allerersten Besuch gibt es nichts zu ersetzen → sofort aktiv werden.
  // Bei Updates wartet die neue Version, bis du auf „Neu laden“ tippst.
  if (!self.registration.active) self.skipWaiting();
});

// Aktivieren: alte Versionen löschen
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("grammatico-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Die Seite meldet: „Neu laden“ wurde getippt
self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

// Anfragen: zuerst aus dem Speicher, sonst aus dem Netz
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(async cache => {
      // Seitenaufrufe (auch mit #/thema/…) bekommen immer die index.html
      if (req.mode === "navigate") {
        return (await cache.match("index.html")) || fetch(req);
      }
      return (await cache.match(req, { ignoreSearch: true })) || fetch(req);
    })
  );
});
