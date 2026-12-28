// Sin conexión: guarda una copia de todo el juego. Con red usa siempre lo más
// nuevo; si la red falla o tarda, usa la copia. No hay versiones que cambiar.
const COPIA = 'lluviaformas';
const ARCHIVOS = [
  './', 'index.html', 'estilo.css', 'juego.js', 'logica.js', 'efectos.js', 'sonido.js', 'pie.js', 'manifest.webmanifest',
  'img/corazon.png', 'img/estrella.png', 'img/gema.png', 'img/triangulo.png', 'img/circulo.png', 'img/cuadrado.png',
  'img/roca1.png', 'img/icono-180.png', 'img/icono-192.png', 'img/icono-512.png',
];
self.addEventListener('install', (ev) => {
  self.skipWaiting();
  ev.waitUntil(caches.open(COPIA).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

async function responder(ev) {
  const copia = await caches.open(COPIA);
  const guardada = await copia.match(ev.request, { ignoreSearch: true });
  const red = fetch(ev.request.url, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok && guardada) await copia.put(ev.request.url.split('?')[0], r.clone());
    return r;
  });
  if (!guardada) return red;
  ev.waitUntil(red.catch(() => {}));
  const tarde = new Promise((listo) => setTimeout(listo, 3000, guardada));
  return Promise.race([red.then((r) => (r.ok ? r : guardada)), tarde]).catch(() => guardada);
}
self.addEventListener('fetch', (ev) => {
  if (ev.request.method === 'GET' && new URL(ev.request.url).origin === location.origin) ev.respondWith(responder(ev));
});
