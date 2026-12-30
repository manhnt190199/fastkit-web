/** Kiểu dùng chung cho các route + tiện ích đọc JSON / trả lỗi. */
import type { Context, MiddlewareHandler } from 'hono';
import type { Config } from './config.ts';
import type { DB } from './db.ts';
import { now } from './db.ts';
import type { Mailer } from './lib/mail.ts';
import type { RateLimiter } from './lib/ratelimit.ts';
import type { SessionInfo } from './lib/session.ts';

export interface Deps {
  db: DB;
  cfg: Config;
  mailer: Mailer;
  /** Thay được trong test (gọi Google). */
  fetch: typeof fetch;
  log: (msg: string) => void;
}

export interface Limiters {
  [name: string]: RateLimiter;
}

export type AppEnv = {
  Variables: {
    session: SessionInfo | null;
    ip: string;
    ua: string;
    /** Body form đã đọc (trang quản trị, sau khi kiểm tra CSRF). */
    form: Record<string, string | File>;
  };
};

export type Ctx = Context<AppEnv>;

export const fail = (c: Ctx, status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 500, code: string) =>
  c.json({ error: code }, status);

/** Đọc body JSON: bắt buộc Content-Type application/json, tối đa maxBytes. Lỗi → null. */
export async function readJson(c: Ctx, maxBytes = 16 * 1024): Promise<Record<string, unknown> | null> {
  if (!/^application\/json\b/i.test(c.req.header('content-type') ?? '')) return null;
  const text = await c.req.text();
  if (text.length > maxBytes) return null;
  try {
    const v: unknown = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Chỉ cho người đã đăng nhập. */
export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!c.get('session')) return fail(c, 401, 'UNAUTHENTICATED');
  await next();
};

export function audit(db: DB, actorId: number | null, action: string, target = '', detail = '') {
  db.prepare('INSERT INTO audit_log (ts, actor_id, action, target, detail) VALUES (?, ?, ?, ?, ?)').run(
    now(),
    actorId,
    action,
    target.slice(0, 200),
    detail.slice(0, 500),
  );
}

/** Ngày theo giờ Việt Nam (UTC+7) dạng YYYY-MM-DD — dùng cho thống kê và muối theo ngày. */
export const vnDay = (ts = Date.now()) => new Date(ts + 7 * 3600 * 1000).toISOString().slice(0, 10);
