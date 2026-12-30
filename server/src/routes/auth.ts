/** Đăng ký / đăng nhập bằng email + mật khẩu, xác nhận email, quên mật khẩu. */
import { Hono } from 'hono';
import { now, tx, type DB } from '../db.ts';
import { audit, fail, readJson, requireUser, type AppEnv, type Deps } from '../http.ts';
import { burnPasswordCheck, hashPassword, randomToken, sha256, verifyPassword } from '../lib/crypto.ts';
import { mailText } from '../lib/mail.ts';
import { LoginThrottle, RateLimiter } from '../lib/ratelimit.ts';
import {
  clearSessionCookie,
  createSession,
  destroySession,
  destroyUserSessions,
  publicUser,
  setSessionCookie,
  type UserRow,
} from '../lib/session.ts';
import { checkPassword, cleanLocale, cleanName, normalizeEmail } from '../lib/validate.ts';
import { CONSENT_VERSION, page, type Locale } from '../pages.ts';

const HOUR = 3600 * 1000;

export const findUserByEmail = (db: DB, email: string) =>
  db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;

/** Tạo token email (xoá token cũ cùng loại chưa dùng). Trả token gốc để đặt vào link. */
export function issueEmailToken(db: DB, userId: number, kind: 'verify' | 'reset', ttlMs: number): string {
  const token = randomToken();
  const t = now();
  tx(db, () => {
    db.prepare('DELETE FROM email_tokens WHERE user_id = ? AND kind = ? AND used_at IS NULL').run(userId, kind);
    db.prepare('INSERT INTO email_tokens (token_hash, user_id, kind, created_at, expires_at) VALUES (?, ?, ?, ?, ?)').run(
      sha256(token),
      userId,
      kind,
      t,
      t + ttlMs,
    );
  });
  return token;
}

/** Dùng token (1 lần). Trả user_id hoặc null nếu sai/hết hạn/đã dùng. */
function consumeEmailToken(db: DB, token: unknown, kind: 'verify' | 'reset'): number | null {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) return null;
  const h = sha256(token);
  const t = now();
  const row = db
    .prepare('SELECT user_id FROM email_tokens WHERE token_hash = ? AND kind = ? AND used_at IS NULL AND expires_at > ?')
    .get(h, kind, t) as { user_id: number } | undefined;
  if (!row) return null;
  const r = db.prepare('UPDATE email_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL').run(t, h);
  return r.changes === 1 ? row.user_id : null;
}

/** Link trong email: token đặt sau "#" → không bị gửi lên server hay ghi vào access log khi mở trang. */
const emailLink = (base: string, name: 'verifyEmail' | 'resetPassword', l: Locale, token: string) =>
  `${base}${page(name, l)}#token=${token}`;

/**
 * Tên dùng để chào trong email. Email CHƯA xác nhận → tên do bất kỳ ai gõ lúc đăng ký (có thể là lời dụ/URL lừa đảo
 * gửi tới địa chỉ của người khác) → không đưa vào thư, chỉ chào chung.
 */
export const mailGreetingName = (user: Pick<UserRow, 'name' | 'email_verified'>) => (user.email_verified ? user.name : '');

export async function sendVerifyEmail(deps: Deps, user: Pick<UserRow, 'id' | 'email' | 'name' | 'locale' | 'email_verified'>) {
  const l = cleanLocale(user.locale);
  const token = issueEmailToken(deps.db, user.id, 'verify', 24 * HOUR);
  const m = mailText.verify(l, mailGreetingName(user), emailLink(deps.cfg.publicBaseUrl, 'verifyEmail', l, token));
  await deps.mailer.send(user.email, m.subject, m.body);
}

export function authRoutes(deps: Deps) {
  const { db, cfg } = deps;
  const rl = {
    registerIp: new RateLimiter(10, HOUR),
    // Chỉ đếm lần SAI: 10 lần / (email, IP), 30 lần / IP, 50 lần / email trong 15 phút.
    login: new LoginThrottle({ pair: 10, ip: 30, email: 50, windowMs: 15 * 60 * 1000 }),
    forgotIp: new RateLimiter(10, HOUR),
    forgotEmail: new RateLimiter(3, HOUR),
    resendUser: new RateLimiter(3, HOUR),
    tokenIp: new RateLimiter(30, HOUR),
  };
  const app = new Hono<AppEnv>();

  const startSession = (c: Parameters<typeof setSessionCookie>[0], userId: number, ua: string) => {
    const { token } = createSession(db, userId, ua);
    setSessionCookie(c, token, cfg.cookieSecure);
  };

  app.get('/me', (c) => {
    const s = c.get('session');
    return c.json({ user: s ? publicUser(s.user) : null, google: !!cfg.google });
  });

  app.post('/register', async (c) => {
    if (!rl.registerIp.take(c.get('ip'))) return fail(c, 429, 'RATE_LIMITED');
    const b = await readJson(c);
    if (!b) return fail(c, 400, 'BAD_REQUEST');
    const email = normalizeEmail(b.email);
    if (!email) return fail(c, 400, 'EMAIL_INVALID');
    const pwErr = checkPassword(b.password, email);
    if (pwErr) return fail(c, 400, pwErr);
    if (b.consent !== true) return fail(c, 400, 'CONSENT_REQUIRED');
    if (findUserByEmail(db, email)) return fail(c, 409, 'EMAIL_TAKEN');
    const name = cleanName(b.name);
    const locale = cleanLocale(b.locale);
    const hash = await hashPassword(b.password as string);
    const t = now();
    let id: number;
    try {
      id = Number(
        db
          .prepare(
            `INSERT INTO users (email, password_hash, name, locale, consent_version, consent_at, created_at, signup_method)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'password')`,
          )
          .run(email, hash, name, locale, CONSENT_VERSION, t, t).lastInsertRowid,
      );
    } catch {
      return fail(c, 409, 'EMAIL_TAKEN'); // 2 request đăng ký cùng lúc
    }
    audit(db, id, 'user.register', `#${id}`, 'password');
    startSession(c, id, c.get('ua'));
    await sendVerifyEmail(deps, { id, email, name, locale, email_verified: 0 });
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow;
    return c.json({ user: publicUser(user) }, 201);
  });

  app.post('/login', async (c) => {
    const b = await readJson(c);
    if (!b) return fail(c, 400, 'BAD_REQUEST');
    const email = normalizeEmail(b.email);
    const pw = typeof b.password === 'string' ? b.password.slice(0, 200) : '';
    if (!email || !pw) return fail(c, 400, 'INVALID_CREDENTIALS');
    const ip = c.get('ip');
    if (rl.login.limited(email, ip)) return fail(c, 429, 'RATE_LIMITED');
    const user = findUserByEmail(db, email);
    if (!user?.password_hash) {
      await burnPasswordCheck(pw);
      rl.login.fail(email, ip);
      return fail(c, 401, 'INVALID_CREDENTIALS');
    }
    if (!(await verifyPassword(pw, user.password_hash))) {
      rl.login.fail(email, ip);
      audit(db, null, 'login.failed', `#${user.id}`);
      return fail(c, 401, 'INVALID_CREDENTIALS');
    }
    rl.login.success(email, ip);
    if (user.status !== 'active') return fail(c, 403, 'ACCOUNT_DISABLED');
    startSession(c, user.id, c.get('ua'));
    audit(db, user.id, 'user.login', `#${user.id}`, 'password');
    return c.json({ user: publicUser(user) });
  });

  app.post('/logout', (c) => {
    const s = c.get('session');
    if (s) destroySession(db, s.idHash);
    clearSessionCookie(c, cfg.cookieSecure);
    return c.json({ ok: true });
  });

  app.post('/verify-email', async (c) => {
    if (!rl.tokenIp.take(c.get('ip'))) return fail(c, 429, 'RATE_LIMITED');
    const b = await readJson(c);
    const userId = consumeEmailToken(db, b?.token, 'verify');
    if (!userId) return fail(c, 400, 'TOKEN_INVALID');
    db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(userId);
    audit(db, userId, 'user.verify_email', `#${userId}`);
    return c.json({ ok: true });
  });

  app.post('/resend-verification', requireUser, async (c) => {
    const u = c.get('session')!.user;
    if (u.email_verified) return c.json({ ok: true, alreadyVerified: true });
    if (!rl.resendUser.take(String(u.id))) return fail(c, 429, 'RATE_LIMITED');
    await sendVerifyEmail(deps, u);
    return c.json({ ok: true });
  });

  // Luôn trả ok (không tiết lộ email có tồn tại hay không). Gửi thư chạy nền để thời gian phản hồi như nhau.
  app.post('/forgot', async (c) => {
    if (!rl.forgotIp.take(c.get('ip'))) return fail(c, 429, 'RATE_LIMITED');
    const b = await readJson(c);
    const email = normalizeEmail(b?.email);
    if (!email) return fail(c, 400, 'EMAIL_INVALID');
    const user = findUserByEmail(db, email);
    if (user && user.status === 'active' && rl.forgotEmail.take(email)) {
      const l = cleanLocale(b?.locale ?? user.locale);
      const token = issueEmailToken(db, user.id, 'reset', HOUR);
      const m = mailText.reset(l, mailGreetingName(user), emailLink(cfg.publicBaseUrl, 'resetPassword', l, token));
      void deps.mailer.send(user.email, m.subject, m.body).catch((e: unknown) => deps.log(`[forgot] ${String(e)}`));
      audit(db, null, 'user.forgot', `#${user.id}`);
    }
    return c.json({ ok: true });
  });

  app.post('/reset', async (c) => {
    if (!rl.tokenIp.take(c.get('ip'))) return fail(c, 429, 'RATE_LIMITED');
    const b = await readJson(c);
    if (!b) return fail(c, 400, 'BAD_REQUEST');
    // Kiểm tra mật khẩu trước khi tiêu token (để người dùng sửa lại được nếu mật khẩu yếu).
    if (typeof b.token !== 'string') return fail(c, 400, 'TOKEN_INVALID');
    const peek = db
      .prepare(
        `SELECT u.* FROM email_tokens t JOIN users u ON u.id = t.user_id
         WHERE t.token_hash = ? AND t.kind = 'reset' AND t.used_at IS NULL AND t.expires_at > ?`,
      )
      .get(sha256(b.token), now()) as UserRow | undefined;
    if (!peek || peek.status !== 'active') return fail(c, 400, 'TOKEN_INVALID');
    const pwErr = checkPassword(b.password, peek.email);
    if (pwErr) return fail(c, 400, pwErr);
    const userId = consumeEmailToken(db, b.token, 'reset');
    if (userId !== peek.id) return fail(c, 400, 'TOKEN_INVALID');
    const hash = await hashPassword(b.password as string);
    // Mở được email = chứng minh sở hữu email → coi như đã xác nhận. Đăng xuất mọi thiết bị cũ.
    db.prepare('UPDATE users SET password_hash = ?, email_verified = 1 WHERE id = ?').run(hash, userId);
    destroyUserSessions(db, userId);
    audit(db, userId, 'user.reset_password', `#${userId}`);
    startSession(c, userId, c.get('ua'));
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as UserRow;
    return c.json({ user: publicUser(user) });
  });

  return { app, limiters: rl };
}
