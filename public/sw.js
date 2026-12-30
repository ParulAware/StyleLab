/* Lets StyleLab open without a connection. Pages come from the network first, so updates always arrive. */
const CACHE = "stylelab-1";
const PAGES = ["/", "/explore", "/closet", "/try-on", "/looks", "/planner", "/collections", "/stylist", "/profile"];

async function keepPage(cache, path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) return;
  await cache.put(path, res.clone());
  const files = new Set((await res.text()).match(/\/_next\/static\/[^"'\\\s)<>]+/g) ?? []);
  await Promise.all([...files].map(async (f) => { if (!(await cache.match(f))) await cache.add(f).catch(() => {}); }));
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PAGES.map((p) => keepPage(c, p).catch(() => {})))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(request);
        if (res.ok) e.waitUntil(cache.put(url.pathname, res.clone()));
        return res;
      } catch {
        return (await cache.match(url.pathname)) ?? (await cache.match("/")) ?? Response.error();
      }
    })());
    return;
  }

  // Built files never change under the same name, so the saved copy is always right.
  const fixed = url.pathname.startsWith("/_next/static/");
  if (!fixed && !/^\/(closet|models|ort|tryons|icons)\/./.test(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(url.pathname);
    if (fixed && saved) return saved;
    const fresh = fetch(request).then((res) => { if (res.status === 200) e.waitUntil(cache.put(url.pathname, res.clone())); return res; });
    // The list of ready-made try-ons should be current; other pictures can show the saved copy and refresh quietly.
    if (saved && !url.pathname.endsWith(".json")) { e.waitUntil(fresh.catch(() => {})); return saved; }
    return fresh.catch(() => saved ?? Response.error());
  })());
});
