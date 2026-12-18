/* Service worker do Acervo Carnaval: busca a versão nova na rede; se a rede demorar ou faltar, usa a cópia guardada. */
const V = "acervo-v162";
const SHELL = ["./", "index.html", "styles.css", "app.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "data/anos.json", "fonts/j-reto.woff2?v=3"];
const LIMITE_MS = 3500;
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.includes("/audio/") || e.request.headers.has("range") || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const rede = fetch(e.request, { cache: "no-cache" }).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); }
      return r;
    });
    const guardada = await caches.match(e.request);
    if (!guardada) return rede.catch(() => e.request.mode === "navigate" ? caches.match("index.html") : Response.error());
    const lenta = new Promise(res => setTimeout(() => res(guardada), LIMITE_MS));
    return Promise.race([rede.catch(() => guardada), lenta]);
  })());
});
