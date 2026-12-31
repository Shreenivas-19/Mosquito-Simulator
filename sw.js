// Cache only this game's own assets. Keep other GitHub Pages projects untouched.
const prefix = 'mosquito-night-' + self.registration.scope + '-'
const name = prefix + '1.0.1'
const files = [
  './',
  './index.html',
  './game.js',
  './style.css',
  './assets/bedroom.webp',
  './assets/sunrise.webp',
  './assets/icon.svg',
  './assets/bangers-400.woff2',
  './assets/barlow-700.woff2',
  './assets/barlow-900.woff2',
  './assets/barlow-condensed-800.woff2',
  './assets/lilita-one-400.woff2',
]
const valid = new Set(files.map((p) => new URL(p, self.registration.scope).href))
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(name)
      .then((c) => c.addAll(files.map((p) => new Request(p, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(prefix) && k !== name).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  let url = new URL(event.request.url)
  url.search = ''
  if (!valid.has(url.href)) return
  event.respondWith(
    caches.open(name).then(async (c) => (await c.match(url.href)) || fetch(event.request)),
  )
})
