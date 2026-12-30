/**
 * Đăng nhập bằng Google (OpenID Connect, authorization code + PKCE).
 * Chỉ hoạt động khi đã có tên miền + HTTPS và đặt GOOGLE_CLIENT_ID/SECRET trong /etc/fastkit/api.env
 * (Google không chấp nhận redirect URI là địa chỉ IP).
 *
 * id_token nhận TRỰC TIẾP từ endpoint token của Google qua TLS (không qua trình duyệt) nên theo
 * OIDC Core (phần xác thực ID Token, bước 6: nhận qua TLS từ token endpoint) có thể tin chữ ký; vẫn kiểm tra iss/aud/exp/nonce/email_verified.
 */
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { now, tx } from '../db.ts';
import { audit, type AppEnv, type Ctx, type Deps } from '../http.ts';
import { randomToken, sha256 } from '../lib/crypto.ts';
import { createSession, destroyUserSessions, setSessionCookie, type UserRow } from '../lib/session.ts';
import { cleanLocale, cleanName, safeReturnPath } from '../lib/validate.ts';
import { CONSENT_VERSION, page, type Locale } from '../pages.ts';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);
const STATE_COOKIE = 'fk_oauth';
const STATE_TTL = 10 * 60 * 1000;

interface IdClaims {
  iss?: string;
  aud?: string;
  sub?: string;
  exp?: number;
  nonce?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  picture?: string;
}

export function decodeJwtPayload(jwt: string): IdClaims | null {
  const part = jwt.split('.')[1];
  if (!part) return null;
  try {
    const v: unknown = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
    return v && typeof v === 'object' ? (v as IdClaims) : null;
  } catch {
    return null;
  }
}

export function googleRoutes(deps: Deps) {
  const { db, cfg } = deps;
  const app = new Hono<AppEnv>();
  const redirectUri = `${cfg.publicBaseUrl}/api/auth/google/callback`;

  const toLogin = (c: Ctx, l: Locale, error: string) => c.redirect(`${page('login', l)}?error=${error}`, 302);

  app.get('/start', (c) => {
    const l = cleanLocale(c.req.query('locale'));
    if (!cfg.google) return toLogin(c, l, 'GOOGLE_UNAVAILABLE');
    const state = randomToken();
    const verifier = randomToken(48);
    const nonce = randomToken(16);
    const returnTo = safeReturnPath(c.req.query('return'), page('account', l));
    const consent = c.req.query('consent') === '1' ? 1 : 0;
    db.prepare('DELETE FROM oauth_states WHERE created_at < ?').run(now() - STATE_TTL);
    db.prepare('INSERT INTO oauth_states (state, verifier, nonce, return_to, locale, consent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      state,
      verifier,
      nonce,
      returnTo,
      l,
      consent,
      now(),
    );
    // Gắn state với trình duyệt này (chống "login CSRF": kẻ xấu gửi link callback chứa code của họ).
    setCookie(c, STATE_COOKIE, state, {
      path: '/api/auth/google',
      httpOnly: true,
      sameSite: 'Lax',
      secure: cfg.cookieSecure,
      maxAge: STATE_TTL / 1000,
    });
    const q = new URLSearchParams({
      client_id: cfg.google.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: sha256(verifier),
      code_challenge_method: 'S256',
      prompt: 'select_account',
      hl: l,
    });
    return c.redirect(`${AUTH_URL}?${q.toString()}`, 302);
  });

  app.get('/callback', async (c) => {
    const state = c.req.query('state') ?? '';
    const cookieState = getCookie(c, STATE_COOKIE);
    deleteCookie(c, STATE_COOKIE, { path: '/api/auth/google', secure: cfg.cookieSecure });
    const row = state
      ? (db.prepare('SELECT * FROM oauth_states WHERE state = ?').get(state) as
          | { verifier: string; nonce: string; return_to: string; locale: string; consent: number; created_at: number }
          | undefined)
      : undefined;
    if (row) db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);
    const l = cleanLocale(row?.locale);
    if (!cfg.google) return toLogin(c, l, 'GOOGLE_UNAVAILABLE');
    if (!row || cookieState !== state || now() - row.created_at > STATE_TTL) return toLogin(c, l, 'GOOGLE_FAILED');
    if (c.req.query('error')) return toLogin(c, l, 'GOOGLE_CANCELLED');
    const code = c.req.query('code');
    if (!code) return toLogin(c, l, 'GOOGLE_FAILED');

    let claims: IdClaims | null = null;
    try {
      const res = await deps.fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: cfg.google.clientId,
          client_secret: cfg.google.clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
          code_verifier: row.verifier,
        }).toString(),
        signal: AbortSignal.timeout(10_000),
      });
      const json = (await res.json()) as { id_token?: string };
      if (res.ok && typeof json.id_token === 'string') claims = decodeJwtPayload(json.id_token);
      else deps.log(`[google] token endpoint ${res.status}`);
    } catch (e) {
      deps.log(`[google] lỗi gọi token endpoint: ${String(e)}`);
    }
    const verified = claims?.email_verified === true || claims?.email_verified === 'true';
    if (
      !claims ||
      !ISSUERS.has(claims.iss ?? '') ||
      claims.aud !== cfg.google.clientId ||
      typeof claims.sub !== 'string' ||
      !claims.sub ||
      typeof claims.exp !== 'number' ||
      claims.exp * 1000 < now() ||
      claims.nonce !== row.nonce ||
      typeof claims.email !== 'string' ||
      !verified
    ) {
      return toLogin(c, l, 'GOOGLE_FAILED');
    }
    const sub = claims.sub;
    const email = claims.email.trim().toLowerCase();
    const name = cleanName(claims.name);
    const avatar = typeof claims.picture === 'string' && /^https:\/\/[^\s"'<>]{1,500}$/.test(claims.picture) ? claims.picture : null;

    const result = tx(db, (): { userId: number } | { error: string } => {
      let user = db.prepare('SELECT * FROM users WHERE google_sub = ?').get(sub) as UserRow | undefined;
      if (!user) {
        const byEmail = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
        if (byEmail) {
          if (byEmail.google_sub) return { error: 'GOOGLE_FAILED' }; // email đã gắn tài khoản Google khác
          // Tài khoản bị khoá: từ chối TRƯỚC khi sửa gì (không xoá mật khẩu, không gắn Google, không đổi trạng thái xác nhận).
          if (byEmail.status !== 'active') return { error: 'ACCOUNT_DISABLED' };
          // Chống "chiếm trước tài khoản": nếu email CHƯA xác nhận thì mật khẩu cũ có thể do người khác đặt
          // → xoá mật khẩu và đăng xuất mọi phiên; Google đã chứng minh chủ sở hữu email.
          if (!byEmail.email_verified) {
            db.prepare('UPDATE users SET password_hash = NULL WHERE id = ?').run(byEmail.id);
            destroyUserSessions(db, byEmail.id);
          }
          db.prepare('UPDATE users SET google_sub = ?, email_verified = 1, avatar_url = COALESCE(avatar_url, ?), name = CASE WHEN name = \'\' THEN ? ELSE name END WHERE id = ?').run(
            sub,
            avatar,
            name,
            byEmail.id,
          );
          audit(db, byEmail.id, 'user.link_google', `#${byEmail.id}`);
          user = byEmail;
        } else {
          if (!row.consent) return { error: 'CONSENT_REQUIRED' };
          const t = now();
          const id = Number(
            db
              .prepare(
                `INSERT INTO users (email, email_verified, name, avatar_url, google_sub, locale, consent_version, consent_at, created_at, signup_method)
                 VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, 'google')`,
              )
              .run(email, name, avatar, sub, l, CONSENT_VERSION, t, t).lastInsertRowid,
          );
          audit(db, id, 'user.register', `#${id}`, 'google');
          return { userId: id };
        }
      }
      if (user.status !== 'active') return { error: 'ACCOUNT_DISABLED' };
      return { userId: user.id };
    });
    if ('error' in result) {
      if (result.error === 'CONSENT_REQUIRED') return c.redirect(`${page('register', l)}?error=CONSENT_REQUIRED`, 302);
      return toLogin(c, l, result.error);
    }
    const { token } = createSession(db, result.userId, c.get('ua'));
    setSessionCookie(c, token, cfg.cookieSecure);
    audit(db, result.userId, 'user.login', `#${result.userId}`, 'google');
    // Về trang đăng nhập: trang đó thấy đã có phiên → lưu gợi ý đăng nhập, gộp yêu thích, rồi chuyển tới return_to.
    return c.redirect(`${page('login', l)}?return=${encodeURIComponent(row.return_to)}`, 302);
  });

  return app;
}
