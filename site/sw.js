/* Service worker do Acervo Carnaval: busca a versão nova na rede; se a rede demorar ou faltar, usa a cópia guardada. */
const V = "acervo-v450";
const SHELL = ["./", "index.html", "styles.css", "app.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "data/anos.json", "fonts/j-reto.woff2?v=3", "fonts/outfit-500.woff2", "fonts/outfit-700.woff2"];
const LIMITE_MS = 3500;
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.includes("/audio/") || u.pathname.includes("/quiz/") || e.request.headers.has("range") || u.origin !== location.origin) return;
  const doRede = () => fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); }
    return r;
  });
  /* dados que mudam durante a apuração: rede primeiro (com limite), cópia só se a rede falhar ou demorar */
  if (/aovivo|apuracao|palpite|noticias|streaming/.test(u.pathname)) {
    e.respondWith((async () => {
      const guardada = await caches.match(e.request), rede = doRede();
      if (!guardada) return rede;
      const lenta = new Promise(res => setTimeout(() => res(guardada), LIMITE_MS));
      return Promise.race([rede.catch(() => guardada), lenta]);
    })());
    return;
  }
  /* todo o resto: abre na hora com a cópia guardada e atualiza a cópia em segundo plano
     (antes esperava a rede até 3,5 s por arquivo, o que deixava a tela branca no celular) */
  e.respondWith((async () => {
    const guardada = await caches.match(e.request, { ignoreSearch: e.request.mode === "navigate" });
    const rede = doRede();
    if (guardada) { e.waitUntil(rede.catch(() => {})); return guardada; }
    return rede.catch(async () => e.request.mode === "navigate" ? (await caches.match("index.html")) : Response.error());
  })());
});
