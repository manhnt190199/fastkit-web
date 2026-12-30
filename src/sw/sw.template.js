/* global __PRECACHE__ */
/* FastKit service worker — sinh bởi scripts/postbuild.mjs. KHÔNG sửa dist/sw.js bằng tay.
 * Chiến lược:
 *  - /_astro/* (tên file có hash, bất biến): cache-first.
 *  - Trang HTML: network-first (timeout 4 giây) → bản đã lưu → trang chủ đã lưu (offline).
 *  - File khác cùng origin (ảnh OG, icon, pdf.js vendor): stale-while-revalidate.
 *  - KHÔNG cache file của người dùng (không đi qua fetch). Chỉ xử lý request GET cùng origin.
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const STATIC = `fk-static-${VERSION}`;
const PAGES = `fk-pages-${VERSION}`;
const ASSETS = 'fk-assets';
const MAX_ASSETS = 300;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC, PAGES, ASSETS]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

async function trim(cacheName, max) {
  const c = await caches.open(cacheName);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === 'basic') {
    const c = await caches.open(ASSETS);
    await c.put(req, res.clone());
    trim(ASSETS, MAX_ASSETS);
  }
  return res;
}

async function networkFirstPage(req) {
  const c = await caches.open(PAGES);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000)),
    ]);
    if (res.ok && res.type === 'basic' && !res.redirected) await c.put(req, res.clone());
    return res;
  } catch {
    const hit = (await c.match(req)) || (await caches.match(req));
    if (hit) return hit;
    const lang = new URL(req.url).pathname.startsWith('/en') ? '/en' : '/';
    return (await caches.match(lang)) || Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const c = await caches.open(STATIC);
  const hit = await c.match(req);
  const update = fetch(req)
    .then((res) => {
      if (res.ok && res.type === 'basic') c.put(req, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || update;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js' || url.pathname === '/healthz') return;
  // API và trang quản trị: luôn đi thẳng tới máy chủ, không bao giờ cache (dữ liệu tài khoản).
  if (url.pathname.startsWith('/api/') || url.pathname === '/quan-tri' || url.pathname.startsWith('/quan-tri/')) return;
  // LibreOffice WASM (~250 MB): để trình duyệt tự cache qua HTTP (immutable), không nhét vào Cache Storage.
  if (url.pathname.startsWith('/vendor/libreoffice/')) return;
  if (url.pathname.startsWith('/_astro/')) {
    event.respondWith(cacheFirst(req));
  } else if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(networkFirstPage(req));
  } else {
    event.respondWith(staleWhileRevalidate(req));
  }
});
