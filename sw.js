// Funcionamiento sin conexión y actualizaciones. SUBE LA VERSIÓN en cada cambio que se publique: los archivos se sirven siempre de la copia guardada
// y solo se renuevan todos juntos al cambiar V. Así, con mala cobertura, nunca se mezclan dos versiones.
const V = 'ajedrez-36';
const LOCAL = location.hostname === 'localhost'; // al desarrollar se pide siempre el archivo recién cambiado
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/store.js', 'js/engine.js', 'js/board.js', 'js/games.js', 'js/why.js', 'js/refute.js', 'js/drift.js', 'js/path.js', 'js/repertoire.js', 'js/studies.js', 'js/mastery.js', 'js/mastery-w.js', 'js/mastery-b.js', 'js/plans.js', 'js/model-games.js', 'js/masters.js', 'data/maestras.json', 'js/train.js', 'js/report.js', 'js/mixed.js', 'data/sinpista.json', 'js/endings.js', 'js/puzzles.js', 'js/openings.js', 'data/aperturas.json', 'data/problemas.json',
  'vendor/chess.js', 'vendor/pieces.svg', 'vendor/stockfish.js', 'vendor/stockfish.wasm', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V), hit = await c.match(e.request, { ignoreSearch: true });
    if (hit && (!LOCAL || u.pathname.includes('/vendor/'))) return hit;
    let saved; const net = fetch(e.request).then(r => { if (r.ok) saved = c.put(e.request, r.clone()); return r; });
    e.waitUntil(net.then(() => saved).catch(() => {})); // que no se corte a medio guardar
    if (!hit) return net;
    // Con mala cobertura no se espera más de 2,5 s
    return Promise.race([net.then(r => r.ok ? r : hit).catch(() => hit), new Promise(r => setTimeout(() => r(hit), 2500))]);
  })());
});
