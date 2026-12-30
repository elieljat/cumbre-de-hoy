// MAPA lo llena la persona con "Guardar el mapa". Guarda la app completa para usarla sin señal. Subir VERSION al publicar cambios.
const VERSION = 'cumbre-7', MAPA = 'cumbre-mapa-1';
const ARCHIVOS = ['./', 'index.html', 'app.css', 'app.js', 'datos.js', 'historias.js', 'tramos.js', 'mapa.js', 'mapa-lista.json', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cumbre-') && k !== VERSION && k !== MAPA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(x => { if (e.request.mode === 'navigate') return caches.match('index.html'); throw x; })));
});
