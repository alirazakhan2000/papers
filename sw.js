/* Keeps the app's own files so it opens offline. Raise V on each release. */
const V = 'mvpapers-26';
const FILES = ['./', 'app.css', 'config.js', 'papers.json', 'data.js', 'labs.js', 'questions.js', 'app.js', 'pdfjs/pdf.min.mjs', 'pdfjs/pdf.worker.min.mjs', 'manifest.webmanifest', 'logo.png', 'icons/icon-192.png', 'icons/icon-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mvpapers-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/my\/[^/]+\.pdf$/.test(new URL(e.request.url).pathname)) return e.respondWith(caches.open('mvmine').then(c => c.match(e.request.url)).then(r => r || new Response('This paper is not on this device.', { status: 404 })));
  /* Settings are read fresh when online, so a changed paper source shows up straight away */
  if (/\/config\.js$/.test(new URL(e.request.url).pathname)) return e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.open(V).then(c => c.match('config.js'))));
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request)).then(r => r || fetch(e.request)));
});
