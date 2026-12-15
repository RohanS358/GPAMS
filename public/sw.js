// Offline shell: static assets are kept after first use; the public pages fall back to their last copy with no signal.
// Staff pages (desk, dashboard) and every /api call always go to the network and are never stored.
const C = "al-v1", PUBLIC = ["/", "/check", "/vault", "/price", "/lookup", "/free", "/report"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(PUBLIC)).catch(() => {})); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (u.pathname.startsWith("/_next/static/") || u.pathname.startsWith("/icon-")) {
    e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => { const c = res.clone(); caches.open(C).then((x) => x.put(r, c)); return res; })));
  } else if (r.mode === "navigate" && PUBLIC.includes(u.pathname)) {
    e.respondWith(fetch(r).then((res) => { const c = res.clone(); caches.open(C).then((x) => x.put(r, c)); return res; }).catch(() => caches.match(r).then((hit) => hit || caches.match("/check"))));
  }
});
