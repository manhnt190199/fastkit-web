/**
 * Phiên đăng nhập: token ngẫu nhiên trong cookie httpOnly "fk_sid"; CSDL chỉ lưu SHA-256 của token.
 * Hạn 30 ngày, tự gia hạn khi còn dùng (cập nhật tối đa 1 lần/giờ để đỡ ghi CSDL).
 */
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { DB } from '../db.ts';
import { now } from '../db.ts';
import { randomToken, sha256 } from './crypto.ts';

export const COOKIE = 'fk_sid';
export const SESSION_TTL = 30 * 24 * 3600 * 1000;
/** Phiên trang quản trị (host riêng): hết hạn sau 12 giờ không hoạt động. */
export const ADMIN_SESSION_TTL = 12 * 3600 * 1000;
export type SessionKind = 'site' | 'admin';
const TTL: Record<SessionKind, number> = { site: SESSION_TTL, admin: ADMIN_SESSION_TTL };
const TOUCH: Record<SessionKind, number> = { site: 3600 * 1000, admin: 5 * 60 * 1000 };

export interface UserRow {
  id: number;
  email: string;
  email_verified: number;
  password_hash: string | null;
  name: string;
  avatar_url: string | null;
  google_sub: string | null;
  role: 'user' | 'admin';
  plan: 'free' | 'pro';
  status: 'active' | 'disabled';
  locale: string;
  consent_version: string;
  consent_at: number;
  created_at: number;
  last_login_at: number | null;
  signup_method: string;
}

export interface SessionInfo {
  idHash: string;
  user: UserRow;
  /** true = request này vừa gia hạn phiên trên server → caller phải gửi lại cookie với Max-Age mới. */
  renewed: boolean;
}

export function createSession(db: DB, userId: number, ua: string, kind: SessionKind = 'site'): { token: string; expires: number } {
  const token = randomToken();
  const t = now();
  const expires = t + TTL[kind];
  db.prepare('INSERT INTO sessions (id_hash, user_id, created_at, expires_at, last_seen_at, ua, kind) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    sha256(token),
    userId,
    t,
    expires,
    t,
    ua.slice(0, 300),
    kind,
  );
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(t, userId);
  return { token, expires };
}

export function readSession(db: DB, token: string | undefined, kind: SessionKind = 'site'): SessionInfo | null {
  if (!token || token.length > 100) return null;
  const idHash = sha256(token);
  const row = db
    .prepare(
      'SELECT s.expires_at AS s_exp, s.last_seen_at AS s_seen, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ? AND s.kind = ?',
    )
    .get(idHash, kind) as (UserRow & { s_exp: number; s_seen: number }) | undefined;
  if (!row) return null;
  const t = now();
  if (row.s_exp <= t || row.status !== 'active') {
    db.prepare('DELETE FROM sessions WHERE id_hash = ?').run(idHash);
    return null;
  }
  const renewed = t - row.s_seen > TOUCH[kind];
  if (renewed) {
    db.prepare('UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE id_hash = ?').run(t, t + TTL[kind], idHash);
  }
  const { s_exp: _e, s_seen: _s, ...user } = row;
  return { idHash, user, renewed };
}

export const destroySession = (db: DB, idHash: string) => db.prepare('DELETE FROM sessions WHERE id_hash = ?').run(idHash);

/** Đăng xuất mọi thiết bị (trừ phiên đang dùng nếu có keep). */
export function destroyUserSessions(db: DB, userId: number, keepIdHash?: string) {
  if (keepIdHash) db.prepare('DELETE FROM sessions WHERE user_id = ? AND id_hash <> ?').run(userId, keepIdHash);
  else db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

export function setSessionCookie(c: Context, token: string, secure: boolean) {
  setCookie(c, COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure,
    maxAge: Math.floor(SESSION_TTL / 1000),
  });
}

export const clearSessionCookie = (c: Context, secure: boolean) => deleteCookie(c, COOKIE, { path: '/', secure });
export const sessionToken = (c: Context) => getCookie(c, COOKIE);

/** Dữ liệu người dùng trả cho client (không bao giờ trả password_hash, google_sub). */
export function publicUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    emailVerified: !!u.email_verified,
    name: u.name,
    avatarUrl: u.avatar_url,
    role: u.role,
    plan: u.plan,
    locale: u.locale,
    hasPassword: !!u.password_hash,
    hasGoogle: !!u.google_sub,
    createdAt: u.created_at,
  };
}
