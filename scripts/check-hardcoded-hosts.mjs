/**
 * Báo lỗi nếu mã nguồn hardcode domain/IP của site (thay vì dùng PUBLIC_SITE_URL trong .env).
 *  - Bất kỳ "fastkit.vn" nào
 *  - Địa chỉ IPv4 (trừ 127.0.0.1, 0.0.0.0)
 *  - URL http(s):// tới domain không nằm trong scripts/allowed-hosts.json
 * Quét: src/, public/ (trừ vendor), scripts/, server/, astro.config.mjs. Không quét .env*, docs/, deploy/.
 * Luôn cho phép tên/IP dành riêng cho tài liệu & test: *.test, example.com/.org/.net (+ subdomain) — RFC 2606/6761,
 * IP 192.0.2.x, 198.51.100.x, 203.0.113.x — RFC 5737.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const ROOT = process.cwd();
const allowed = new Set(JSON.parse(await readFile(join(ROOT, 'scripts/allowed-hosts.json'), 'utf8')).hosts);
const TEXT_EXT = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.astro', '.md', '.mdx', '.json', '.css', '.html', '.svg', '.txt', '.xml', '.webmanifest', '.yaml', '.yml']);
const SKIP_DIRS = new Set(['node_modules', 'dist', '.astro', 'vendor', '.git']);
const SELF = 'scripts/check-hardcoded-hosts.mjs';

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (TEXT_EXT.has(extname(e.name))) out.push(p);
  }
  return out;
}

const targets = [
  ...(await walk(join(ROOT, 'src'))),
  ...(await walk(join(ROOT, 'public'))),
  ...(await walk(join(ROOT, 'scripts'))),
  ...(await walk(join(ROOT, 'server'))),
  join(ROOT, 'astro.config.mjs'),
];
const reservedHost = (h) => /(^|\.)example\.(com|org|net)$/.test(h) || /\.test$/.test(h);
const reservedIp = (ip) => /^(192\.0\.2|198\.51\.100|203\.0\.113)\./.test(ip);
const problems = [];

for (const f of targets) {
  const r = relative(ROOT, f);
  if (r === SELF || r === 'scripts/allowed-hosts.json') continue;
  const lines = (await readFile(f, 'utf8')).split('\n');
  lines.forEach((line, i) => {
    const at = `${r}:${i + 1}`;
    if (/fastkit\.vn/i.test(line)) problems.push(`${at}  hardcode "fastkit.vn" — dùng PUBLIC_SITE_URL`);
    for (const m of line.matchAll(/(?<![\d.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d.])/g)) {
      const ip = m[0];
      if (ip === '127.0.0.1' || ip === '0.0.0.0' || reservedIp(ip)) continue;
      if (m.slice(1).some((x) => Number(x) > 255)) continue;
      // Số tiền kiểu VN (1.250.000.000) có nhóm số 0 đứng đầu — IP thật không viết như vậy
      if (m.slice(1).some((x) => x.length > 1 && x.startsWith('0'))) continue;
      problems.push(`${at}  địa chỉ IP "${ip}"`);
    }
    for (const m of line.matchAll(/https?:\/\/([a-z0-9.-]+)(?::\d+)?/gi)) {
      const host = m[1].toLowerCase();
      if (!host.includes('.') && host !== 'localhost') continue; // chữ giữ chỗ như "http://IP" trong comment
      if (!allowed.has(host) && !reservedHost(host)) problems.push(`${at}  domain "${host}" chưa có trong scripts/allowed-hosts.json`);
    }
  });
}

if (problems.length) {
  console.error(`✗ check-hardcoded-hosts: ${problems.length} vi phạm`);
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}
console.log(`✓ check-hardcoded-hosts: ${targets.length} file, không hardcode domain/IP`);
