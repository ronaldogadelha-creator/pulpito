/* Arauto — funciona sem internet.
   Troque a versão abaixo sempre que publicar uma mudança. */
const VERSAO = "pulpito-v16";
const ARQUIVOS = [
  "./", "./index.html", "./jszip.min.js", "./manifest.webmanifest",
  "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-512-maskable.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;

  // a página em si: tenta a internet primeiro, para a versão nova chegar sempre
  const ehPagina = req.mode === "navigate" || /\/(index\.html)?$/.test(new URL(req.url).pathname);
  if (ehPagina) {
    e.respondWith(
      fetch(req, { cache: "no-cache" }).then(resp => {   // sem isso o navegador devolve a página velha que tem guardada
        if (resp && resp.ok) { const c = resp.clone(); caches.open(VERSAO).then(k => k.put("./index.html", c)); }
        return resp;
      }).catch(() => caches.match("./index.html").then(r => r || caches.match(req)))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(achado => {
      if (achado) return achado;
      return fetch(req).then(resp => {
        if (resp && resp.ok && new URL(req.url).origin === self.location.origin) {
          const copia = resp.clone();
          caches.open(VERSAO).then(c => c.put(req, copia));
        }
        return resp;
      }).catch(() => {
        if (req.mode === "navigate") return caches.match("./index.html");
        return new Response("", { status: 504, statusText: "sem conexão" });
      });
    })
  );
});
