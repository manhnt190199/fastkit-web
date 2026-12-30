/**
 * SQLite (node:sqlite có sẵn trong Node ≥ 22 — không cần cài máy chủ CSDL hay module native).
 * Migration đánh số theo PRAGMA user_version; chỉ THÊM migration mới, không sửa migration cũ.
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export type DB = DatabaseSync;

const MIGRATIONS: string[] = [
  // 1 — nền tảng: người dùng, phiên, token email, dữ liệu đồng bộ, thống kê, nhật ký, hộp thư
  `
  CREATE TABLE users (
    id              INTEGER PRIMARY KEY,
    email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email_verified  INTEGER NOT NULL DEFAULT 0,
    password_hash   TEXT,
    name            TEXT NOT NULL DEFAULT '',
    avatar_url      TEXT,
    google_sub      TEXT UNIQUE,
    role            TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
    plan            TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro')),
    status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
    locale          TEXT NOT NULL DEFAULT 'vi',
    consent_version TEXT NOT NULL,
    consent_at      INTEGER NOT NULL,
    created_at      INTEGER NOT NULL,
    last_login_at   INTEGER,
    signup_method   TEXT NOT NULL CHECK (signup_method IN ('password','google','cli'))
  );
  CREATE INDEX users_created ON users(created_at);

  CREATE TABLE sessions (
    id_hash      TEXT PRIMARY KEY,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at   INTEGER NOT NULL,
    expires_at   INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    ua           TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX sessions_user ON sessions(user_id);
  CREATE INDEX sessions_seen ON sessions(last_seen_at);

  CREATE TABLE email_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL CHECK (kind IN ('verify','reset')),
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at    INTEGER
  );
  CREATE INDEX email_tokens_user ON email_tokens(user_id, kind);

  CREATE TABLE oauth_states (
    state      TEXT PRIMARY KEY,
    verifier   TEXT NOT NULL,
    nonce      TEXT NOT NULL,
    return_to  TEXT NOT NULL,
    locale     TEXT NOT NULL DEFAULT 'vi',
    consent    INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE user_data (
    user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    favorites  TEXT NOT NULL DEFAULT '[]',
    recent     TEXT NOT NULL DEFAULT '[]',
    updated_at INTEGER NOT NULL
  );

  -- Thống kê ẩn danh: KHÔNG lưu IP, KHÔNG gắn với tài khoản. visitor = băm(muối theo ngày + IP + UA), muối bị xoá hằng ngày.
  CREATE TABLE events (
    id      INTEGER PRIMARY KEY,
    ts      INTEGER NOT NULL,
    day     TEXT NOT NULL,
    type    TEXT NOT NULL CHECK (type IN ('pageview','tool','error')),
    path    TEXT NOT NULL,
    ref     TEXT NOT NULL DEFAULT '',
    visitor TEXT NOT NULL,
    device  TEXT NOT NULL DEFAULT '',
    browser TEXT NOT NULL DEFAULT '',
    os      TEXT NOT NULL DEFAULT '',
    locale  TEXT NOT NULL DEFAULT '',
    tool    TEXT NOT NULL DEFAULT '',
    detail  TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX events_day_type ON events(day, type);
  CREATE INDEX events_ts ON events(ts);

  CREATE TABLE daily_salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);

  CREATE TABLE audit_log (
    id       INTEGER PRIMARY KEY,
    ts       INTEGER NOT NULL,
    actor_id INTEGER,
    action   TEXT NOT NULL,
    target   TEXT NOT NULL DEFAULT '',
    detail   TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX audit_ts ON audit_log(ts);

  CREATE TABLE email_outbox (
    id         INTEGER PRIMARY KEY,
    ts         INTEGER NOT NULL,
    to_addr    TEXT NOT NULL,
    subject    TEXT NOT NULL,
    body       TEXT NOT NULL,
    status     TEXT NOT NULL CHECK (status IN ('queued','sent','failed','logged')),
    error      TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX outbox_ts ON email_outbox(ts);
  `,
  // 2 — phiên đăng nhập trang quản trị (host riêng, cookie riêng) tách khỏi phiên của site
  `
  ALTER TABLE sessions ADD COLUMN kind TEXT NOT NULL DEFAULT 'site' CHECK (kind IN ('site','admin'));
  `,
];

export function openDb(path: string): DB {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;`);
  migrate(db);
  return db;
}

export function migrate(db: DB): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let v = row.user_version; v < MIGRATIONS.length; v++) {
    db.exec('BEGIN');
    try {
      db.exec(MIGRATIONS[v]!);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
}

/** Chạy fn trong 1 transaction. */
export function tx<T>(db: DB, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export const now = () => Date.now();
