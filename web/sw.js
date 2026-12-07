// Lazymc Studio offline cache for the web app (GitHub Pages, phones and tablets).
// desktop/build_app.py fills in VERSION (a hash of every file) and FILES, so any change to the app
// makes a new sw.js: the browser then fetches the new files in the background and uses them next launch.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = 'lazymc-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lazymc-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(answer(req));
});

async function answer(req) {
  const cache = await caches.open(CACHE);
  let res = await cache.match(req, {ignoreSearch: true});
  if (!res && req.mode === 'navigate') res = await cache.match('./');
  if (!res) return fetch(req);
  const range = req.headers.get('range');
  return range ? part(res, range) : res;
}

// Safari asks for video in byte ranges; answer those from the cached file too, or the intro would not play offline
async function part(res, range) {
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = 0, end = size - 1;
  if (m && m[1] !== '') { start = +m[1]; if (m[2] !== '') end = Math.min(+m[2], size - 1); }
  else if (m && m[2] !== '') start = Math.max(0, size - +m[2]);
  if (start > end) return new Response(null, {status: 416, headers: {'Content-Range': `bytes */${size}`}});
  return new Response(buf.slice(start, end + 1), {status: 206, headers: {
    'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
    'Content-Range': `bytes ${start}-${end}/${size}`,
    'Content-Length': String(end - start + 1),
    'Accept-Ranges': 'bytes',
  }});
}
