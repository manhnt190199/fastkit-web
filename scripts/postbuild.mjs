/**
 * Chạy sau `astro build`:
 *  1. Sinh dist/sw.js (service worker) với danh sách precache + phiên bản theo nội dung build.
 *  2. Nén trước .gz và .br cho file văn bản (Nginx gzip_static/brotli_static phục vụ trực tiếp).
 */
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { renderServiceWorker, PRECACHE_FONT_RE } from '../src/sw/build.mjs';

const DIST = join(process.cwd(), 'dist');

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const files = (await walk(DIST)).filter((f) => !/\.(gz|br)$/.test(f));
const rel = (f) => '/' + relative(DIST, f).split('\\').join('/');

// ── 1. Service worker ──
const hash = createHash('sha256');
for (const f of files.sort()) {
  hash.update(rel(f));
  hash.update(await readFile(f));
}
const version = hash.digest('hex').slice(0, 12);

const homeHtml = await readFile(join(DIST, 'index.html'), 'utf8');
const enHtml = await readFile(join(DIST, 'en.html'), 'utf8');
// Asset trang chủ cần (CSS, JS khung, font vi/latin) — lấy từ chính HTML đã build
const assetRefs = new Set();
for (const html of [homeHtml, enHtml])
  for (const m of html.matchAll(/(?:href|src)="(\/_astro\/[^"]+)"/g)) assetRefs.add(m[1]);
const css = files.filter((f) => f.endsWith('.css')).map(rel);
const precache = [
  '/',
  '/en',
  '/favicon.svg',
  '/theme-init.js',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  ...assetRefs,
  ...css,
  // Font giao diện (Inter variable, woff2) — subset tiếng Việt + Latin, các độ đậm dùng trên trang
  ...files.map(rel).filter((p) => PRECACHE_FONT_RE.test(p)),
];
const template = await readFile(join(process.cwd(), 'src/sw/sw.template.js'), 'utf8');
// renderServiceWorker tự chạy thử sw.js trong node:vm → build dừng nếu sw.js hỏng (QA UI-1).
const sw = renderServiceWorker(template, version, precache);
await writeFile(join(DIST, 'sw.js'), sw);
files.push(join(DIST, 'sw.js'));
console.log(`[postbuild] sw.js v${version}, precache ${new Set(precache).size} files`);

// ── 2. Nén trước ──
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.xml', '.txt', '.webmanifest', '.wasm', '.bcmap', '.pfb', '.ttf', '.icc']);
let n = 0;
let saved = 0;
for (const f of files) {
  if (!COMPRESSIBLE.has(extname(f))) continue;
  const { size } = await stat(f);
  if (size < 1024) continue;
  const data = await readFile(f);
  const gz = gzipSync(data, { level: 9 });
  const br = brotliCompressSync(data, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: data.length },
  });
  if (gz.length < size) await writeFile(f + '.gz', gz);
  if (br.length < size) await writeFile(f + '.br', br);
  saved += size - br.length;
  n++;
}
console.log(`[postbuild] nén trước ${n} file (brotli tiết kiệm ${(saved / 1024 / 1024).toFixed(1)} MB)`);
