/**
 * Sinh và kiểm tra service worker (dùng chung cho scripts/postbuild.mjs, scripts/verify-build.mjs và unit test).
 *
 * Bài học (QA 2026-12, UI-1): `.replace('__PRECACHE__', …)` chỉ thay lần xuất hiện ĐẦU TIÊN — nằm trong chú thích
 * `/* global __PRECACHE__ *\/` — nên `const PRECACHE = __PRECACHE__;` còn nguyên → sw.js ném ReferenceError, không
 * bao giờ cài được. Vì vậy: thay đúng câu gán, xoá chú thích, và verify-build chạy thử sw.js trong node:vm.
 */
import vm from 'node:vm';

const VERSION_SRC = "const VERSION = '__VERSION__';";
const PRECACHE_SRC = 'const PRECACHE = __PRECACHE__;';

/** Ghép phiên bản + danh sách precache vào template. Ném lỗi nếu template không còn đúng dạng. */
export function renderServiceWorker(template, version, precache) {
  if (!template.includes(VERSION_SRC)) throw new Error(`sw.template.js: thiếu dòng ${VERSION_SRC}`);
  if (!template.includes(PRECACHE_SRC)) throw new Error(`sw.template.js: thiếu dòng ${PRECACHE_SRC}`);
  const out = template
    .replace(/^\/\* global __PRECACHE__ \*\/\r?\n/m, '')
    .replace(VERSION_SRC, () => `const VERSION = ${JSON.stringify(version)};`)
    .replace(PRECACHE_SRC, () => `const PRECACHE = ${JSON.stringify([...new Set(precache)], null, 2)};`);
  const problems = checkServiceWorker(out);
  if (problems.length) throw new Error(`sw.js sinh ra không hợp lệ: ${problems.join('; ')}`);
  return out;
}

/**
 * Chạy thử sw.js trong sandbox (giả lập `self`, `caches`, `fetch`). Trả danh sách lỗi (rỗng = đạt):
 * còn token __VERSION__/__PRECACHE__, ném lỗi khi chạy, thiếu listener install/activate/fetch, PRECACHE không phải mảng.
 */
export function checkServiceWorker(code) {
  const problems = [];
  for (const token of ['__PRECACHE__', '__VERSION__']) if (code.includes(token)) problems.push(`còn token ${token}`);
  const listeners = new Set();
  const self = {
    addEventListener: (type) => listeners.add(type),
    location: { origin: 'https://example.com' },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
  };
  const sandbox = { self, caches: {}, fetch: async () => {}, URL, Response: {}, setTimeout, console };
  try {
    vm.runInNewContext(`${code}\n;globalThis.__fkPrecache = typeof PRECACHE === 'undefined' ? undefined : PRECACHE;`, sandbox, {
      filename: 'sw.js',
      timeout: 1000,
    });
  } catch (e) {
    problems.push(`chạy sw.js lỗi: ${e?.name ?? 'Error'}: ${e?.message ?? e}`);
    return problems;
  }
  for (const type of ['install', 'activate', 'fetch']) if (!listeners.has(type)) problems.push(`thiếu listener "${type}"`);
  const pre = sandbox.__fkPrecache;
  if (!Array.isArray(pre) || !pre.length || !pre.every((x) => typeof x === 'string' && x.startsWith('/')))
    problems.push('PRECACHE không phải mảng đường dẫn hợp lệ');
  return problems;
}

/** Font giao diện (Inter variable, subset vi + latin) cần precache cho trang offline. */
export const PRECACHE_FONT_RE = /inter-(vietnamese|latin)-wght-normal\.[^.]+\.woff2$/;
