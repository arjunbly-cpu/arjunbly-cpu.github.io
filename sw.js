// Field CRM service worker. It keeps a copy of the website on the device, so
// Field CRM opens and works without an internet connection, and so it can be
// installed as an app (for example on Windows from the Microsoft Store).
//
// Pages are fetched fresh whenever the internet is available, which means a
// new upload of the website shows up right away; the saved copy is used when
// there is no connection or it is very slow. Images and other files come from
// the saved copy, which is refreshed in the background.
//
// "npm run build:site" fills in VERSION, a fingerprint of all the files, and
// FILES, the files saved on install. Every new build therefore installs a
// fresh copy and removes the old one.

const VERSION = 'ae0ebcbc3b18';
const FILES = ["./","index.html","privacy.html","terms.html","app.html","manifest.json","favicon.svg","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable-512.png","screen-wide-1.png","screen-narrow-1.png"];

const CACHE = `field-crm-${VERSION}`;
// How long to wait for the internet before using the saved copy of a page.
const PAGE_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        // One missing file must not stop the rest from being saved.
        Promise.all(FILES.map((file) => cache.add(new Request(file, { cache: 'reload' })).catch(() => null))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((name) => name.startsWith('field-crm-') && name !== CACHE).map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  // Other websites (maps, email links and so on) are left to the browser.
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? page(event) : file(event));
});

/** Save a good copy of `response` under `key`. */
async function keep(key, response) {
  if (!response.ok || response.redirected || response.type !== 'basic') return;
  const cache = await caches.open(CACHE);
  await cache.put(key, response);
}

function timeout(ms) {
  return new Promise((resolve, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}

/** Pages: the newest version from the internet, else the saved copy. */
async function page(event) {
  const key = event.request.url.split(/[?#]/)[0];
  // 'no-cache' asks the website whether the page changed, so new uploads appear at once.
  const network = fetch(key, { cache: 'no-cache', credentials: 'same-origin' });
  event.waitUntil(network.then((response) => keep(key, response.clone())).catch(() => {}));
  const saved = await caches.match(key);
  try {
    const response = await (saved ? Promise.race([network, timeout(PAGE_TIMEOUT_MS)]) : network);
    // Let the browser follow redirects itself, so the address stays right.
    if (response.redirected) return Response.redirect(response.url, 302);
    if (saved && response.status >= 500) return saved;
    return response;
  } catch {
    // Offline: the saved page, or else the welcome page.
    return saved || (await caches.match(new URL('./', self.registration.scope).href)) || Response.error();
  }
}

/** Other files: the saved copy straight away, refreshed in the background. */
async function file(event) {
  const { request } = event;
  const network = fetch(request);
  event.waitUntil(network.then((response) => keep(request, response.clone())).catch(() => {}));
  const saved = await caches.match(request);
  return saved || network;
}
