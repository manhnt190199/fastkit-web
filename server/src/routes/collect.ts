/**
 * Bộ thu thống kê KHÔNG cookie: POST /api/e (navigator.sendBeacon, text/plain).
 * - Không lưu IP, không gắn với tài khoản. visitor = băm(muối của ngày + IP + User-Agent) → chỉ đếm được
 *   "khách khác nhau trong 1 ngày"; muối của ngày cũ bị xoá nên không thể nối khách qua các ngày.
 * - Bỏ qua bot; tôn trọng Do Not Track / Global Privacy Control (cấu hình ANALYTICS_RESPECT_DNT).
 */
import { Hono } from 'hono';
import type { DB } from '../db.ts';
import { vnDay, type AppEnv, type Deps } from '../http.ts';
import { randomToken, sha256hex } from '../lib/crypto.ts';
import { RateLimiter } from '../lib/ratelimit.ts';
import { isBot, parseUa } from '../lib/ua.ts';

const MAX_BODY = 2048;
const TYPES = new Set(['pageview', 'tool', 'error']);

export function saltFor(db: DB, day: string): string {
  const r = db.prepare('SELECT salt FROM daily_salts WHERE day = ?').get(day) as { salt: string } | undefined;
  if (r) return r.salt;
  const salt = randomToken();
  db.prepare('INSERT OR IGNORE INTO daily_salts (day, salt) VALUES (?, ?)').run(day, salt);
  return (db.prepare('SELECT salt FROM daily_salts WHERE day = ?').get(day) as { salt: string }).salt;
}

/** Đường dẫn trang: bỏ query/hash (có thể chứa dữ liệu riêng), chỉ giữ ký tự an toàn; "//host" (link sang site khác) bị loại. */
export function cleanPath(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const p = v.split(/[?#]/)[0]!.slice(0, 200);
  return /^\/(?!\/)[A-Za-z0-9._~\-/%]*$/.test(p) ? p : null;
}

/** Nguồn giới thiệu: chỉ giữ tên miền (bỏ đường dẫn/query). Trùng site mình → rỗng. */
export function cleanRef(v: unknown, ownHost: string): string {
  if (typeof v !== 'string' || !v) return '';
  try {
    const u = new URL(v);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    const h = u.hostname.toLowerCase().replace(/^www\./, '');
    return h === ownHost.replace(/^www\./, '') ? '' : h.slice(0, 100);
  } catch {
    return '';
  }
}

const cleanText = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim().slice(0, max) : '';

export function collectRoutes(deps: Deps) {
  const { db, cfg } = deps;
  const ownHost = new URL(cfg.publicBaseUrl).hostname.toLowerCase();
  const rl = new RateLimiter(300, 10 * 60 * 1000);
  const ins = db.prepare(
    'INSERT INTO events (ts, day, type, path, ref, visitor, device, browser, os, locale, tool, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  );
  const app = new Hono<AppEnv>();

  app.post('/', async (c) => {
    const done = () => c.body(null, 204);
    const ua = c.get('ua');
    if (isBot(ua)) return done();
    if (cfg.respectDnt && (c.req.header('dnt') === '1' || c.req.header('sec-gpc') === '1')) return done();
    if (!rl.take(c.get('ip'))) return done();
    const text = await c.req.text();
    if (text.length > MAX_BODY) return c.body(null, 413);
    let b: Record<string, unknown>;
    try {
      const v: unknown = JSON.parse(text);
      if (!v || typeof v !== 'object' || Array.isArray(v)) return c.body(null, 400);
      b = v as Record<string, unknown>;
    } catch {
      return c.body(null, 400);
    }
    const type = typeof b.t === 'string' && TYPES.has(b.t) ? b.t : null;
    const path = cleanPath(b.p);
    if (!type || !path) return c.body(null, 400);
    const tool = typeof b.tool === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(b.tool) ? b.tool : '';
    const detail =
      type === 'error'
        ? cleanText(b.d, 300)
        : type === 'tool' && typeof b.d === 'string' && /^[a-z0-9_-]{1,32}$/.test(b.d)
          ? b.d
          : '';
    // "Script error." là lỗi bị trình duyệt che (mã do app Facebook/Zalo… chèn vào): không có gì để sửa → bỏ.
    // Bản JS mới đã tự lọc; dòng này chặn nốt từ các tab còn chạy bản cũ.
    if (type === 'error' && /^Error: Script error\.?$/.test(detail)) return done();
    // Lỗi ví MetaMask (extension trình duyệt) từ tab còn chạy bản JS cũ — FastKit không dùng ví nào.
    if (type === 'error' && /MetaMask/i.test(detail)) return done();
    const ts = Date.now();
    const day = vnDay(ts);
    const visitor = sha256hex(`${saltFor(db, day)}|${c.get('ip')}|${ua}`).slice(0, 16);
    const { device, browser, os } = parseUa(ua);
    const locale = /^\/en(?:\/|$)/.test(path) ? 'en' : 'vi';
    ins.run(ts, day, type, path, type === 'pageview' ? cleanRef(b.r, ownHost) : '', visitor, device, browser, os, locale, tool, detail);
    return done();
  });

  return { app, limiter: rl };
}
