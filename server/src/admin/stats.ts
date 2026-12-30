/** Truy vấn thống kê cho trang quản trị. Ngày theo giờ Việt Nam (cột events.day). */
import type { DB } from '../db.ts';
import { vnDay } from '../http.ts';
import type { DayPoint } from './chart.ts';

const DAY = 24 * 3600 * 1000;

export const RANGES = [1, 7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export const parseRange = (v: unknown, d: Range = 7): Range => {
  const n = Number(v);
  return (RANGES as readonly number[]).includes(n) ? (n as Range) : d;
};

/** Ngày đầu tiên của khoảng N ngày (gồm hôm nay). */
export const fromDay = (days: number, at = Date.now()) => vnDay(at - (days - 1) * DAY);

export function dayList(days: number, at = Date.now()): string[] {
  return Array.from({ length: days }, (_, i) => vnDay(at - (days - 1 - i) * DAY));
}

type Row = Record<string, number | string | null>;
const all = <T = Row>(db: DB, sql: string, ...p: (string | number)[]) => db.prepare(sql).all(...p) as T[];
const one = <T = Row>(db: DB, sql: string, ...p: (string | number)[]) => db.prepare(sql).get(...p) as T;

export function trafficKpis(db: DB, at = Date.now()) {
  const today = vnDay(at);
  const d7 = fromDay(7, at);
  const d30 = fromDay(30, at);
  const pv = (from: string) =>
    one<{ v: number; u: number }>(
      db,
      "SELECT COUNT(*) AS v, COUNT(DISTINCT day || visitor) AS u FROM events WHERE type = 'pageview' AND day >= ?",
      from,
    );
  return {
    today: pv(today),
    d7: pv(d7),
    d30: pv(d30),
    online: one<{ n: number }>(
      db,
      'SELECT COUNT(DISTINCT visitor) AS n FROM events WHERE ts >= ? AND day = ?',
      at - 5 * 60 * 1000,
      today,
    ).n,
    errors24h: one<{ n: number }>(
      db,
      "SELECT COUNT(*) AS n FROM events WHERE type = 'error' AND ts >= ?",
      at - DAY,
    ).n,
    actions7: one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM events WHERE type = 'tool' AND day >= ?", d7)
      .n,
  };
}

export function userKpis(db: DB, at = Date.now()) {
  return one<{
    total: number;
    verified: number;
    google: number;
    admins: number;
    disabled: number;
    pro: number;
    new7: number;
    active7: number;
  }>(
    db,
    `SELECT COUNT(*) AS total,
       SUM(email_verified) AS verified,
       SUM(google_sub IS NOT NULL) AS google,
       SUM(role = 'admin') AS admins,
       SUM(status = 'disabled') AS disabled,
       SUM(plan = 'pro') AS pro,
       SUM(created_at >= ?) AS new7,
       SUM(last_login_at >= ?) AS active7
     FROM users`,
    at - 7 * DAY,
    at - 7 * DAY,
  );
}

/** Lượt xem + khách theo ngày (khách = mã ẩn danh khác nhau trong ngày). */
export function dailyTraffic(db: DB, days: number, at = Date.now()): DayPoint[] {
  const rows = all<{ day: string; v: number; u: number }>(
    db,
    "SELECT day, COUNT(*) AS v, COUNT(DISTINCT visitor) AS u FROM events WHERE type = 'pageview' AND day >= ? GROUP BY day",
    fromDay(days, at),
  );
  const m = new Map(rows.map((r) => [r.day, r]));
  return dayList(days, at).map((day) => ({ day, a: m.get(day)?.v ?? 0, b: m.get(day)?.u ?? 0 }));
}

export function dailySignups(db: DB, days: number, at = Date.now()): DayPoint[] {
  const start = at - (days - 1) * DAY;
  const rows = all<{ created_at: number; last_login_at: number | null }>(
    db,
    'SELECT created_at, last_login_at FROM users WHERE created_at >= ? OR last_login_at >= ?',
    start - DAY,
    start - DAY,
  );
  const list = dayList(days, at);
  const idx = new Map(list.map((d, i) => [d, i]));
  const pts = list.map((day) => ({ day, a: 0, b: 0 }));
  for (const r of rows) {
    const i = idx.get(vnDay(r.created_at));
    if (i !== undefined) pts[i]!.a++;
    const j = r.last_login_at ? idx.get(vnDay(r.last_login_at)) : undefined;
    if (j !== undefined) pts[j]!.b++;
  }
  return pts;
}

/** Top theo 1 cột của pageview trong khoảng. */
export function topBy(
  db: DB,
  col: 'path' | 'ref' | 'device' | 'browser' | 'os' | 'locale',
  days: number,
  limit = 15,
  at = Date.now(),
) {
  const where = col === 'ref' ? "AND ref <> ''" : '';
  return all<{ k: string; v: number; u: number }>(
    db,
    `SELECT ${col} AS k, COUNT(*) AS v, COUNT(DISTINCT day || visitor) AS u FROM events
     WHERE type = 'pageview' AND day >= ? ${where} GROUP BY ${col} ORDER BY v DESC LIMIT ?`,
    fromDay(days, at),
    limit,
  );
}

/** Theo công cụ: lượt mở trang, khách, lượt tải/sao chép, lỗi. */
export function toolStats(db: DB, days: number, at = Date.now()) {
  return all<{
    tool: string;
    views: number;
    visitors: number;
    downloads: number;
    copies: number;
    errors: number;
  }>(
    db,
    `SELECT tool,
       SUM(type = 'pageview') AS views,
       COUNT(DISTINCT CASE WHEN type = 'pageview' THEN day || visitor END) AS visitors,
       SUM(type = 'tool' AND detail = 'download') AS downloads,
       SUM(type = 'tool' AND detail = 'copy') AS copies,
       SUM(type = 'error') AS errors
     FROM events WHERE tool <> '' AND day >= ? GROUP BY tool ORDER BY views DESC`,
    fromDay(days, at),
  );
}

export function errorGroups(db: DB, days: number, at = Date.now()) {
  return all<{
    detail: string;
    tool: string;
    n: number;
    visitors: number;
    last: number;
    path: string;
    browser: string;
  }>(
    db,
    `SELECT detail, tool, COUNT(*) AS n, COUNT(DISTINCT day || visitor) AS visitors, MAX(ts) AS last,
       MAX(path) AS path, MAX(browser) AS browser
     FROM events WHERE type = 'error' AND day >= ? GROUP BY detail, tool ORDER BY n DESC LIMIT 200`,
    fromDay(days, at),
  );
}

export function recentErrors(db: DB, limit = 50) {
  return all<{
    ts: number;
    path: string;
    tool: string;
    detail: string;
    browser: string;
    os: string;
    device: string;
  }>(
    db,
    "SELECT ts, path, tool, detail, browser, os, device FROM events WHERE type = 'error' ORDER BY ts DESC LIMIT ?",
    limit,
  );
}

/** Thời điểm 00:00 (giờ Việt Nam) của ngày chứa `at`. */
export const dayStart = (at = Date.now()) => Date.parse(`${vnDay(at)}T00:00:00+07:00`);

/** Lượt xem + khách (mã ẩn danh theo ngày) trong [from, to). */
export function pvBetween(db: DB, from: number, to: number) {
  return one<{ v: number; u: number }>(
    db,
    "SELECT COUNT(*) AS v, COUNT(DISTINCT day || visitor) AS u FROM events WHERE type = 'pageview' AND ts >= ? AND ts < ?",
    from,
    to,
  );
}

export function countBetween(db: DB, type: 'pageview' | 'tool' | 'error', from: number, to: number) {
  return one<{ n: number }>(
    db,
    'SELECT COUNT(*) AS n FROM events WHERE type = ? AND ts >= ? AND ts < ?',
    type,
    from,
    to,
  ).n;
}

/** Lượt xem theo giờ (0–23) của ngày bắt đầu tại `start`. */
export function hourly(db: DB, start: number): number[] {
  const out = Array.from({ length: 24 }, () => 0);
  const rows = all<{ h: number; n: number }>(
    db,
    "SELECT CAST((ts - ?) / 3600000 AS INTEGER) AS h, COUNT(*) AS n FROM events WHERE type = 'pageview' AND ts >= ? AND ts < ? GROUP BY h",
    start,
    start,
    start + DAY,
  );
  for (const r of rows) if (r.h >= 0 && r.h < 24) out[r.h] = r.n;
  return out;
}

/** Chuỗi theo ngày cho biểu đồ nhỏ: lượt xem, khách, thao tác, lỗi. */
export function dailyCounts(db: DB, days: number, at = Date.now()) {
  const rows = all<{ day: string; pv: number; uv: number; tool: number; err: number }>(
    db,
    `SELECT day, SUM(type = 'pageview') AS pv, COUNT(DISTINCT CASE WHEN type = 'pageview' THEN visitor END) AS uv,
       SUM(type = 'tool') AS tool, SUM(type = 'error') AS err
     FROM events WHERE day >= ? GROUP BY day`,
    fromDay(days, at),
  );
  const m = new Map(rows.map((r) => [r.day, r]));
  return dayList(days, at).map((day) => ({
    day,
    pv: m.get(day)?.pv ?? 0,
    uv: m.get(day)?.uv ?? 0,
    tool: m.get(day)?.tool ?? 0,
    err: m.get(day)?.err ?? 0,
  }));
}

/** Hoạt động gần đây từ nhật ký bảo mật (đăng ký, đăng nhập, thao tác quản trị…). */
export function recentActivity(db: DB, limit = 12) {
  return all<{
    ts: number;
    action: string;
    target: string;
    detail: string;
    actor: string | null;
    actor_id: number | null;
  }>(
    db,
    `SELECT a.ts, a.action, a.target, a.detail, a.actor_id, u.email AS actor
     FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.ts DESC LIMIT ?`,
    limit,
  );
}

// ───────── Theo một ngày cụ thể (YYYY-MM-DD, giờ Việt Nam) ─────────

/** Ngày cũ nhất còn dữ liệu thống kê. */
export function firstDay(db: DB): string | null {
  return one<{ d: string | null }>(db, 'SELECT MIN(day) AS d FROM events').d;
}

/** Tổng trong [from, to): lượt xem, khách (mã ẩn danh theo ngày), thao tác, lỗi, đăng ký, đăng nhập. */
export function rangeTotals(db: DB, from: number, to: number) {
  const ev = one<{ pv: number; uv: number; tool: number; err: number }>(
    db,
    `SELECT COALESCE(SUM(type = 'pageview'), 0) AS pv, COUNT(DISTINCT CASE WHEN type = 'pageview' THEN day || visitor END) AS uv,
       COALESCE(SUM(type = 'tool'), 0) AS tool, COALESCE(SUM(type = 'error'), 0) AS err
     FROM events WHERE ts >= ? AND ts < ?`,
    from,
    to,
  );
  const signups = one<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM users WHERE created_at >= ? AND created_at < ?', from, to).n;
  const logins = one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM audit_log WHERE action = 'user.login' AND ts >= ? AND ts < ?", from, to).n;
  return { ...ev, signups, logins };
}

/** Chuỗi theo bucket [start + i·step, start + (i+1)·step), i = 0…n-1. */
export function seriesBuckets(db: DB, start: number, step: number, n: number) {
  const end = start + step * n;
  const z = () => Array.from({ length: n }, () => 0);
  const out = { pv: z(), uv: z(), tool: z(), err: z(), signups: z(), logins: z() };
  const ok = (b: number) => Number.isInteger(b) && b >= 0 && b < n;
  for (const r of all<{ b: number; pv: number; uv: number; tool: number; err: number }>(
    db,
    `SELECT CAST((ts - ?) / ? AS INTEGER) AS b, SUM(type = 'pageview') AS pv, COUNT(DISTINCT CASE WHEN type = 'pageview' THEN day || visitor END) AS uv,
       SUM(type = 'tool') AS tool, SUM(type = 'error') AS err
     FROM events WHERE ts >= ? AND ts < ? GROUP BY b`,
    start,
    step,
    start,
    end,
  )) {
    if (!ok(r.b)) continue;
    out.pv[r.b] = r.pv;
    out.uv[r.b] = r.uv;
    out.tool[r.b] = r.tool;
    out.err[r.b] = r.err;
  }
  for (const r of all<{ b: number; n: number }>(db, 'SELECT CAST((created_at - ?) / ? AS INTEGER) AS b, COUNT(*) AS n FROM users WHERE created_at >= ? AND created_at < ? GROUP BY b', start, step, start, end)) {
    if (ok(r.b)) out.signups[r.b] = r.n;
  }
  for (const r of all<{ b: number; n: number }>(
    db,
    "SELECT CAST((ts - ?) / ? AS INTEGER) AS b, COUNT(*) AS n FROM audit_log WHERE action = 'user.login' AND ts >= ? AND ts < ? GROUP BY b",
    start,
    step,
    start,
    end,
  )) {
    if (ok(r.b)) out.logins[r.b] = r.n;
  }
  return out;
}

export function topRange(db: DB, col: 'path' | 'ref' | 'device' | 'browser' | 'os' | 'locale', from: number, to: number, limit = 10) {
  const where = col === 'ref' ? "AND ref <> ''" : '';
  return all<{ k: string; v: number; u: number }>(
    db,
    `SELECT ${col} AS k, COUNT(*) AS v, COUNT(DISTINCT day || visitor) AS u FROM events
     WHERE type = 'pageview' AND ts >= ? AND ts < ? ${where} GROUP BY ${col} ORDER BY v DESC LIMIT ?`,
    from,
    to,
    limit,
  );
}

export function toolStatsRange(db: DB, from: number, to: number, limit = 10) {
  return all<{ tool: string; views: number; done: number; errors: number }>(
    db,
    `SELECT tool, SUM(type = 'pageview') AS views, SUM(type = 'tool') AS done, SUM(type = 'error') AS errors
     FROM events WHERE tool <> '' AND ts >= ? AND ts < ? GROUP BY tool ORDER BY views DESC LIMIT ?`,
    from,
    to,
    limit,
  );
}

export function errorGroupsRange(db: DB, from: number, to: number, limit = 20) {
  return all<{ detail: string; tool: string; n: number; visitors: number; last: number; path: string; browser: string }>(
    db,
    `SELECT detail, tool, COUNT(*) AS n, COUNT(DISTINCT day || visitor) AS visitors, MAX(ts) AS last, MAX(path) AS path, MAX(browser) AS browser
     FROM events WHERE type = 'error' AND ts >= ? AND ts < ? GROUP BY detail, tool ORDER BY n DESC LIMIT ?`,
    from,
    to,
    limit,
  );
}
