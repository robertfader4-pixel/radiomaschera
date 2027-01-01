/* Radio Maschera, service worker: la pagina si apre subito e anche con poca rete.
 * L'audio non passa di qui: è una diretta e serve internet. */
const V = "maschera-v1", BASE = ["./", "manifest.webmanifest", "app/icona-192.png", "art/natalia/1.webp"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
// la cache è condivisa con le altre radio dello stesso indirizzo: cancelliamo solo le nostre versioni vecchie
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("maschera-") && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || /\.(mp3|m4a|ogg)$/.test(u.pathname) || r.headers.has("range")) return;
  const save = x => { if (x.ok && x.status === 200) { const c = x.clone(); e.waitUntil(caches.open(V).then(k => k.put(r, c)).catch(() => { })); } return x; };
  const net = fetch(r).then(save);
  if (/\/(art|app)\//.test(u.pathname)) { // immagini: prima la copia salvata, poi si aggiorna da sola
    e.waitUntil(net.catch(() => { }));
    e.respondWith(caches.open(V).then(c => c.match(r)).then(x => x || net));
  } else e.respondWith(net.catch(() => caches.open(V).then(c => c.match(r, { ignoreSearch: true })).then(x => x || (r.mode === "navigate" ? caches.open(V).then(c => c.match("./")) : Response.error()))));
});
