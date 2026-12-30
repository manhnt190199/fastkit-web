/**
 * Kiểm tra bản build (dist/) trước khi deploy. Lỗi → exit 1 (deploy dừng).
 *  - 0 script nội tuyến (chỉ cho phép <script src> và khối dữ liệu application/ld+json, application/json)
 *  - 0 thẻ <style>, 0 thuộc tính style="", 0 thuộc tính on*="" (CSP)
 *  - Mỗi trang có đúng 1 <h1>, có <title> ≤ 60 ký tự, meta description ≤ 155 ký tự, <html lang>
 *  - Ảnh <img> có alt, width, height
 *  - staging: mọi trang noindex, robots.txt Disallow, KHÔNG có sitemap
 *    production: không trang nào noindex (trừ trang cố ý noindex: 404, trang tài khoản — <html data-noindex="intended">),
 *    có canonical https, sitemap tồn tại; trang cố ý noindex không được nằm trong sitemap
 *  - Không có source map, file .env, symlink
 *  - dist/sw.js chạy được trong node:vm (không còn token __PRECACHE__, không ném lỗi)
 */
import { readdir, readFile, lstat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { checkServiceWorker } from '../src/sw/build.mjs';

const DIST = join(process.cwd(), 'dist');

function readEnv() {
  const env = { ...process.env };
  for (const f of ['.env', '.env.production']) {
    const p = join(process.cwd(), f);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}
const env = readEnv();
const PROD = (env.SITE_ENV ?? '').trim() === 'production';

const errors = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    const st = await lstat(p);
    if (st.isSymbolicLink()) err(relative(DIST, p), 'là symlink');
    else if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const files = await walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));

for (const f of files) {
  const r = relative(DIST, f);
  if (/\.map(\.(gz|br))?$/.test(r)) err(r, 'source map không được deploy');
  if (/(^|\/)\.env/.test(r)) err(r, 'file .env trong dist');
}

const intendedPages = [];
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

for (const f of htmlFiles) {
  const r = relative(DIST, f);
  const html = await readFile(f, 'utf8');
  const is404 = /(^|\/)404\.html$/.test(r);
  const intendedNoindex = is404 || /<html[^>]*\sdata-noindex="intended"/.test(html);
  if (intendedNoindex) intendedPages.push(r);

  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    const type = (attrs.match(/\btype="([^"]*)"/i) ?? [])[1] ?? '';
    const hasSrc = /\bsrc="/i.test(attrs);
    if (/^application\/(ld\+)?json$/i.test(type)) {
      if (/<\/?script/i.test(m[2])) err(r, 'khối JSON chứa "<script"');
      continue;
    }
    if (!hasSrc) err(r, 'script nội tuyến (vi phạm CSP)');
    else if (m[2].trim()) err(r, 'script có src nhưng vẫn có nội dung');
    const src = (attrs.match(/\bsrc="([^"]*)"/i) ?? [])[1] ?? '';
    if (/^(https?:)?\/\//i.test(src)) err(r, `script từ domain ngoài: ${src}`);
  }
  if (/<style\b/i.test(html)) err(r, 'thẻ <style> nội tuyến (vi phạm CSP)');
  if (/\sstyle="/i.test(html)) err(r, 'thuộc tính style="" (vi phạm CSP)');
  if (/\son[a-z]+="/i.test(html)) err(r, 'thuộc tính sự kiện on*="" (vi phạm CSP)');
  if (/javascript:/i.test(html)) err(r, 'URL javascript:');
  for (const m of html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi))
    if (/href="(https?:)?\/\//i.test(m[0])) err(r, 'CSS từ domain ngoài');

  if (!/<html[^>]*\blang="(vi|en)"/.test(html)) err(r, 'thiếu <html lang>');
  const h1 = (html.match(/<h1[\s>]/gi) ?? []).length;
  if (h1 !== 1) err(r, `có ${h1} thẻ <h1> (cần đúng 1)`);
  const title = decode((html.match(/<title>([\s\S]*?)<\/title>/i) ?? [])[1] ?? '');
  if (!title) err(r, 'thiếu <title>');
  else if (title.length > 60) err(r, `title dài ${title.length} ký tự (> 60): "${title}"`);
  const desc = decode((html.match(/<meta name="description" content="([^"]*)"/i) ?? [])[1] ?? '');
  if (!desc) err(r, 'thiếu meta description');
  else if (desc.length > 155) err(r, `description dài ${desc.length} ký tự (> 155)`);

  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    if (!/\balt="/i.test(tag)) err(r, `ảnh thiếu alt: ${tag.slice(0, 80)}`);
    if (!/\bwidth="/i.test(tag) || !/\bheight="/i.test(tag)) err(r, `ảnh thiếu width/height: ${tag.slice(0, 80)}`);
  }

  const robots = (html.match(/<meta name="robots" content="([^"]*)"/i) ?? [])[1] ?? '';
  if (!PROD) {
    if (!/noindex/.test(robots)) err(r, 'staging nhưng thiếu noindex');
  } else if (!intendedNoindex) {
    if (/noindex/.test(robots)) err(r, 'production nhưng có noindex');
    const canon = (html.match(/<link rel="canonical" href="([^"]*)"/i) ?? [])[1] ?? '';
    if (!canon.startsWith('https://')) err(r, `canonical không phải https: "${canon}"`);
  }
}

const robotsTxt = existsSync(join(DIST, 'robots.txt')) ? readFileSync(join(DIST, 'robots.txt'), 'utf8') : '';
const hasSitemap = existsSync(join(DIST, 'sitemap.xml'));
if (!PROD) {
  if (!/Disallow:\s*\/\s*$/m.test(robotsTxt)) err('robots.txt', 'staging phải có "Disallow: /"');
  if (hasSitemap) err('sitemap.xml', 'staging không được có sitemap');
} else {
  if (/Disallow:\s*\/\s*$/m.test(robotsTxt)) err('robots.txt', 'production đang chặn toàn bộ');
  if (!hasSitemap) err('sitemap.xml', 'production thiếu sitemap');
  else {
    const sm = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    for (const r of intendedPages) {
      const p = '/' + r.replace(/\.html$/, '').replace(/(^|\/)index$/, '');
      if (sm.includes(`${p}</loc>`)) err('sitemap.xml', `chứa trang noindex ${p}`);
    }
  }
}
for (const need of ['index.html', '404.html', 'en/404.html', 'sw.js', 'manifest.webmanifest'])
  if (!existsSync(join(DIST, need))) err(need, 'thiếu file');

// Service worker phải chạy được (không còn token __PRECACHE__/__VERSION__, không ném lỗi, có đủ listener) — QA UI-1.
if (existsSync(join(DIST, 'sw.js')))
  for (const p of checkServiceWorker(readFileSync(join(DIST, 'sw.js'), 'utf8'))) err('sw.js', p);

if (errors.length) {
  console.error(`\n✗ verify-build: ${errors.length} lỗi`);
  for (const e of errors.slice(0, 100)) console.error('  - ' + e);
  process.exit(1);
}
console.log(`✓ verify-build: ${htmlFiles.length} trang HTML đạt (${PROD ? 'production' : 'staging'})`);
