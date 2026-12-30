/** Tài khoản của tôi: đồng bộ yêu thích/gần đây, hồ sơ, đổi mật khẩu, xuất dữ liệu, xoá tài khoản. */
import { Hono } from 'hono';
import { now } from '../db.ts';
import { audit, fail, readJson, requireUser, type AppEnv, type Deps } from '../http.ts';
import { hashPassword, verifyPassword } from '../lib/crypto.ts';
import { RateLimiter } from '../lib/ratelimit.ts';
import { clearSessionCookie, destroyUserSessions, publicUser, type UserRow } from '../lib/session.ts';
import { uaSummary } from '../lib/ua.ts';
import { checkPassword, cleanIdList, cleanLocale, cleanName } from '../lib/validate.ts';

export const MAX_FAVORITES = 60;
export const MAX_RECENT = 24;

const parseList = (s: string): string[] => {
  try {
    const v: unknown = JSON.parse(s);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

export function meRoutes(deps: Deps) {
  const { db, cfg } = deps;
  const rl = { password: new RateLimiter(10, 3600 * 1000), del: new RateLimiter(10, 3600 * 1000) };
  const app = new Hono<AppEnv>();
  app.use('*', requireUser);
  const me = (c: { get(k: 'session'): AppEnv['Variables']['session'] }) => c.get('session')!.user;

  const getData = (userId: number) => {
    const r = db.prepare('SELECT favorites, recent, updated_at FROM user_data WHERE user_id = ?').get(userId) as
      | { favorites: string; recent: string; updated_at: number }
      | undefined;
    return r
      ? { favorites: parseList(r.favorites), recent: parseList(r.recent), updatedAt: r.updated_at }
      : { favorites: [], recent: [], updatedAt: 0 };
  };

  app.get('/data', (c) => c.json(getData(me(c).id)));

  app.put('/data', async (c) => {
    const b = await readJson(c);
    const favorites = cleanIdList(b?.favorites, MAX_FAVORITES);
    const recent = cleanIdList(b?.recent, MAX_RECENT);
    if (!favorites || !recent) return fail(c, 400, 'BAD_REQUEST');
    const t = now();
    db.prepare(
      `INSERT INTO user_data (user_id, favorites, recent, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET favorites = excluded.favorites, recent = excluded.recent, updated_at = excluded.updated_at`,
    ).run(me(c).id, JSON.stringify(favorites), JSON.stringify(recent), t);
    return c.json({ favorites, recent, updatedAt: t });
  });

  app.patch('/', async (c) => {
    const b = await readJson(c);
    if (!b) return fail(c, 400, 'BAD_REQUEST');
    const u = me(c);
    const name = 'name' in b ? cleanName(b.name) : u.name;
    const locale = 'locale' in b ? cleanLocale(b.locale) : u.locale;
    db.prepare('UPDATE users SET name = ?, locale = ? WHERE id = ?').run(name, locale, u.id);
    return c.json({ user: publicUser({ ...u, name, locale }) });
  });

  /** Đổi (hoặc đặt lần đầu — tài khoản Google) mật khẩu. Đăng xuất các thiết bị khác. */
  app.post('/password', async (c) => {
    const s = c.get('session')!;
    const u = s.user;
    if (!rl.password.take(String(u.id))) return fail(c, 429, 'RATE_LIMITED');
    const b = await readJson(c);
    if (!b) return fail(c, 400, 'BAD_REQUEST');
    if (u.password_hash) {
      const cur = typeof b.current === 'string' ? b.current.slice(0, 200) : '';
      if (!(await verifyPassword(cur, u.password_hash))) return fail(c, 403, 'WRONG_PASSWORD');
    }
    const pwErr = checkPassword(b.password, u.email);
    if (pwErr) return fail(c, 400, pwErr);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(b.password as string), u.id);
    // Link đặt lại mật khẩu đã gửi trước đó không còn dùng được sau khi đổi mật khẩu.
    db.prepare("DELETE FROM email_tokens WHERE user_id = ? AND kind = 'reset' AND used_at IS NULL").run(u.id);
    destroyUserSessions(db, u.id, s.idHash);
    audit(db, u.id, 'user.change_password', `#${u.id}`);
    return c.json({ ok: true });
  });

  app.get('/sessions', (c) => {
    const s = c.get('session')!;
    const rows = db
      .prepare(
        'SELECT id_hash, created_at, last_seen_at, ua, kind FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY last_seen_at DESC',
      )
      .all(s.user.id, now()) as { id_hash: string; created_at: number; last_seen_at: number; ua: string; kind: string }[];
    return c.json({
      sessions: rows.map((r) => ({
        current: r.id_hash === s.idHash,
        createdAt: r.created_at,
        lastSeenAt: r.last_seen_at,
        device: uaSummary(r.ua) + (r.kind === 'admin' ? ' · quản trị' : ''),
      })),
    });
  });

  app.post('/logout-others', (c) => {
    const s = c.get('session')!;
    destroyUserSessions(db, s.user.id, s.idHash);
    audit(db, s.user.id, 'user.logout_others', `#${s.user.id}`);
    return c.json({ ok: true });
  });

  /** Quyền truy cập dữ liệu cá nhân: tải toàn bộ dữ liệu của tôi (JSON). */
  app.get('/export', (c) => {
    const u = me(c);
    const sessions = db
      .prepare('SELECT created_at, last_seen_at, ua FROM sessions WHERE user_id = ?')
      .all(u.id) as { created_at: number; last_seen_at: number; ua: string }[];
    const body = {
      exportedAt: new Date().toISOString(),
      account: {
        email: u.email,
        emailVerified: !!u.email_verified,
        name: u.name,
        avatarUrl: u.avatar_url,
        linkedGoogle: !!u.google_sub,
        hasPassword: !!u.password_hash,
        plan: u.plan,
        locale: u.locale,
        signupMethod: u.signup_method,
        consentVersion: u.consent_version,
        consentAt: new Date(u.consent_at).toISOString(),
        createdAt: new Date(u.created_at).toISOString(),
        lastLoginAt: u.last_login_at ? new Date(u.last_login_at).toISOString() : null,
      },
      data: getData(u.id),
      sessions: sessions.map((r) => ({
        createdAt: new Date(r.created_at).toISOString(),
        lastSeenAt: new Date(r.last_seen_at).toISOString(),
        userAgent: r.ua,
      })),
    };
    c.header('Content-Disposition', 'attachment; filename="fastkit-du-lieu-cua-toi.json"');
    return c.json(body);
  });

  /** Xoá tài khoản vĩnh viễn: phải gõ lại email; có mật khẩu thì nhập mật khẩu. */
  app.delete('/', async (c) => {
    const u: UserRow = me(c);
    if (!rl.del.take(String(u.id))) return fail(c, 429, 'RATE_LIMITED');
    const b = await readJson(c);
    if (!b) return fail(c, 400, 'BAD_REQUEST');
    if (typeof b.confirm !== 'string' || b.confirm.trim().toLowerCase() !== u.email.toLowerCase()) {
      return fail(c, 400, 'CONFIRM_MISMATCH');
    }
    if (u.password_hash) {
      const pw = typeof b.password === 'string' ? b.password.slice(0, 200) : '';
      if (!(await verifyPassword(pw, u.password_hash))) return fail(c, 403, 'WRONG_PASSWORD');
    }
    if (u.role === 'admin') {
      const admins = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active'").get() as { n: number };
      if (admins.n <= 1) return fail(c, 409, 'LAST_ADMIN');
    }
    // Xoá kèm phiên, token, dữ liệu đồng bộ (ON DELETE CASCADE). Thư trong hộp thư chờ gửi tới email này cũng xoá.
    db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
    db.prepare('DELETE FROM email_outbox WHERE to_addr = ?').run(u.email);
    audit(db, null, 'user.delete_self', `#${u.id}`);
    clearSessionCookie(c, cfg.cookieSecure);
    return c.json({ ok: true });
  });

  return app;
}
