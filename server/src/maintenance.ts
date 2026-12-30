/** Dọn dẹp định kỳ (main.ts gọi mỗi giờ): phiên/token hết hạn, muối thống kê cũ, sự kiện quá hạn lưu. */
import type { Config } from './config.ts';
import { now, type DB } from './db.ts';
import { vnDay } from './http.ts';

const DAY = 24 * 3600 * 1000;

export function cleanup(db: DB, cfg: Config, at = now()) {
  const r = {
    sessions: db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(at).changes,
    tokens: db.prepare('DELETE FROM email_tokens WHERE expires_at <= ?').run(at - 7 * DAY).changes,
    oauth: db.prepare('DELETE FROM oauth_states WHERE created_at <= ?').run(at - 3600 * 1000).changes,
    // Muối của ngày trước bị xoá → không thể tính lại visitor hash của ngày cũ từ IP.
    salts: db.prepare('DELETE FROM daily_salts WHERE day < ?').run(vnDay(at)).changes,
    events: db.prepare('DELETE FROM events WHERE ts < ?').run(at - cfg.analyticsRetentionDays * DAY).changes,
    outbox: db.prepare('DELETE FROM email_outbox WHERE ts < ?').run(at - 90 * DAY).changes,
    // Nhật ký bảo mật giữ 12 tháng (đã công bố trong Chính sách quyền riêng tư).
    audit: db.prepare('DELETE FROM audit_log WHERE ts < ?').run(at - 365 * DAY).changes,
  };
  return r;
}
