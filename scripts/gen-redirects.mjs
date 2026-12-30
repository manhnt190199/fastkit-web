/**
 * Sinh deploy/nginx/fastkit/redirects.map từ src/config/redirects.ts.
 *   node scripts/gen-redirects.mjs          → ghi file
 *   node scripts/gen-redirects.mjs --check  → chỉ kiểm tra file đang khớp (dùng trong `pnpm run check`)
 * Kiểm tra: đường dẫn an toàn (chỉ a-z 0-9 - /), không trùng, không chuỗi redirect (A→B→C), không vòng lặp,
 * đích phải là trang có thật trong dist/ nếu đã build.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const OUT = join(ROOT, 'deploy/nginx/fastkit/redirects.map');
const { REDIRECTS } = await import(join(ROOT, 'src/config/redirects.ts'));

const SAFE = /^\/(en\/)?[a-z0-9]+(-[a-z0-9]+)*$/;
const errors = [];
const froms = new Set();
for (const r of REDIRECTS) {
  if (!SAFE.test(r.from)) errors.push(`"from" không hợp lệ: ${r.from}`);
  if (!(r.to === '/' || r.to === '/en' || SAFE.test(r.to))) errors.push(`"to" không hợp lệ: ${r.to}`);
  if (r.from === r.to) errors.push(`redirect về chính nó: ${r.from}`);
  if (froms.has(r.from)) errors.push(`trùng "from": ${r.from}`);
  froms.add(r.from);
}
for (const r of REDIRECTS) {
  if (froms.has(r.to)) errors.push(`chuỗi redirect ${r.from} → ${r.to} → … (hãy trỏ thẳng tới đích cuối)`);
  const dist = join(ROOT, 'dist');
  if (existsSync(dist)) {
    const target = r.to === '/' ? 'index.html' : `${r.to.slice(1)}.html`;
    if (!existsSync(join(dist, target))) errors.push(`đích không tồn tại trong bản build: ${r.to}`);
    const src = `${r.from.slice(1)}.html`;
    if (existsSync(join(dist, src))) errors.push(`"from" vẫn là một trang đang tồn tại: ${r.from}`);
  }
}
if (errors.length) {
  console.error('✗ redirects:\n  - ' + errors.join('\n  - '));
  process.exit(1);
}

const body = [
  '# =============================================================================',
  '# FastKit — bảng redirect 301 cho slug đã đổi.',
  '# SINH TỰ ĐỘNG từ src/config/redirects.ts bằng `pnpm run gen:redirects`. KHÔNG sửa tay.',
  '# Định dạng mỗi dòng:   /slug-cu   /slug-moi;',
  '# =============================================================================',
  ...REDIRECTS.map((r) => `${r.from}    ${r.to};    # từ ${r.since}`),
  '',
].join('\n');

if (process.argv.includes('--check')) {
  const cur = existsSync(OUT) ? await readFile(OUT, 'utf8') : '';
  if (cur !== body) {
    console.error('✗ redirects.map chưa khớp src/config/redirects.ts — chạy: pnpm run gen:redirects');
    process.exit(1);
  }
  console.log(`✓ redirects.map khớp (${REDIRECTS.length} redirect)`);
} else {
  await writeFile(OUT, body);
  console.log(`[gen-redirects] ${REDIRECTS.length} redirect → deploy/nginx/fastkit/redirects.map`);
}
