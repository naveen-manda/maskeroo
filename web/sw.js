// Network first, cached copy when offline. Only this site's own files are cached.
// The model is large and only changes with its version, so its cached copy is used first.
const CACHE = 'maskeroo-v20';
const MODEL = 'maskeroo-model-MODEL_VERSION'; // filled in by the build
const FILES = ['./', 'privacy.html', 'terms.html', 'licenses.html', 'main.js', 'model-worker.js', 'styles.css', 'manifest.webmanifest', 'icon.svg', 'mark.svg', 'icon-48.png', 'icon-192.png', 'fonts/geist.woff2', 'fonts/geist-mono.woff2'];
const MODEL_FILES = ['model/ort.js', 'model/weights.js'];

self.addEventListener('install', (e) => e.waitUntil(Promise.all([
  caches.open(CACHE).then((c) => c.addAll(FILES)),
  caches.open(MODEL).then((c) => c.addAll(MODEL_FILES)),
])));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((names) => Promise.all(names.filter((n) => n !== CACHE && n !== MODEL).map((n) => caches.delete(n))))));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const network = () => fetch(e.request).then((res) => {
    const copy = res.clone();
    if (res.ok) caches.open(url.pathname.includes('/model/') ? MODEL : CACHE).then((c) => c.put(e.request, copy));
    return res;
  });
  e.respondWith(url.pathname.includes('/model/')
    ? caches.open(MODEL).then((c) => c.match(e.request)).then((hit) => hit ?? network())
    : network().catch(() => caches.match(e.request, { ignoreSearch: true })));
});
