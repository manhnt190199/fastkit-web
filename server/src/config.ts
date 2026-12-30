/**
 * Cấu hình API — đọc TOÀN BỘ từ biến môi trường (file /etc/fastkit/api.env trên server, không nằm trong repo).
 * Không hardcode domain/IP: địa chỉ công khai của site lấy từ PUBLIC_BASE_URL.
 */
export interface Config {
  host: string;
  port: number;
  dbPath: string;
  /** VD http://<IP> (staging) hoặc https://<domain>. Dùng cho link trong email và redirect_uri của Google. */
  publicBaseUrl: string;
  /**
   * Địa chỉ riêng của trang quản trị, VD https://<host-quản-trị>. Để trống = trang quản trị chạy ngay trên
   * PUBLIC_BASE_URL/quan-tri và dùng chung phiên đăng nhập của site (chế độ staging/IP).
   * Có giá trị = quản trị CHỈ chạy trên host này, có trang đăng nhập + cookie riêng (phiên 12 giờ).
   */
  adminBaseUrl: string | null;
  /** Bật khi chạy HTTPS — cookie chỉ gửi qua HTTPS. */
  cookieSecure: boolean;
  google: { clientId: string; clientSecret: string } | null;
  /**
   * Máy chủ gửi thư. null = chỉ ghi email vào hộp thư chờ (xem trong trang quản trị).
   * Khai báo bằng SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS (khuyên dùng — mật khẩu không cần mã hoá URL)
   * hoặc SMTP_URL=smtp(s)://user:pass@host:port.
   */
  smtp: SmtpConfig | null;
  /** Mô tả ngắn để hiển thị (không có mật khẩu), VD "host:587 · user". */
  smtpLabel: string;
  /** Khác rỗng khi SMTP khai báo dở dang (VD có SMTP_HOST nhưng thiếu SMTP_PASS) — SMTP coi như tắt. */
  smtpProblem: string;
  mailFrom: string;
  /** Địa chỉ nhận thư trả lời (Reply-To). Rỗng = không đặt. */
  mailReplyTo: string;
  /** Không đếm truy cập khi trình duyệt gửi DNT/GPC. */
  respectDnt: boolean;
  /** Số ngày giữ sự kiện thống kê thô. */
  analyticsRetentionDays: number;
  /** Thư mục release web tĩnh (đọc phiên bản đang chạy cho trang quản trị). */
  webRoot: string;
}

export type SmtpConfig =
  | string
  | { host: string; port: number; secure: boolean; requireTLS: boolean; auth: { user: string; pass: string } };

const bool = (v: string | undefined, d: boolean) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(v));
const int = (v: string | undefined, d: number) => {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) ? n : d;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const publicBaseUrl = (env.PUBLIC_BASE_URL ?? '').replace(/\/+$/, '');
  if (!/^https?:\/\/[^/]+$/.test(publicBaseUrl)) {
    throw new Error('PUBLIC_BASE_URL chưa đặt hoặc sai dạng (VD: https://ten-mien, không có "/" cuối).');
  }
  const adminBaseUrl = (env.ADMIN_BASE_URL ?? '').trim().replace(/\/+$/, '');
  if (adminBaseUrl && !/^https?:\/\/[^/]+$/.test(adminBaseUrl)) {
    throw new Error('ADMIN_BASE_URL sai dạng (VD: https://<host-quản-trị>, không có "/" cuối).');
  }
  const smtpUser = env.SMTP_USER?.trim() ?? '';
  const smtp = loadSmtp(env, smtpUser);
  const gid = env.GOOGLE_CLIENT_ID?.trim();
  const gsecret = env.GOOGLE_CLIENT_SECRET?.trim();
  return {
    host: env.API_HOST || '127.0.0.1',
    port: int(env.API_PORT, 8787),
    dbPath: env.DB_PATH || '/var/lib/fastkit-api/fastkit.db',
    publicBaseUrl,
    adminBaseUrl: adminBaseUrl || null,
    cookieSecure: bool(env.COOKIE_SECURE, publicBaseUrl.startsWith('https://')),
    google: gid && gsecret ? { clientId: gid, clientSecret: gsecret } : null,
    ...smtp,
    mailFrom: env.MAIL_FROM?.trim() || (smtpUser ? `FastKit <${smtpUser}>` : 'FastKit <no-reply@localhost>'),
    mailReplyTo: env.MAIL_REPLY_TO?.trim() ?? '',
    respectDnt: bool(env.ANALYTICS_RESPECT_DNT, true),
    analyticsRetentionDays: int(env.ANALYTICS_RETENTION_DAYS, 400),
    webRoot: env.WEB_ROOT || '/srv/fastkit/current',
  };
}

function loadSmtp(env: NodeJS.ProcessEnv, user: string): Pick<Config, 'smtp' | 'smtpLabel' | 'smtpProblem'> {
  const url = env.SMTP_URL?.trim();
  if (url) {
    if (!/^smtps?:\/\//.test(url)) throw new Error('SMTP_URL sai dạng (phải bắt đầu bằng smtp:// hoặc smtps://).');
    return { smtp: url, smtpLabel: 'SMTP_URL', smtpProblem: '' };
  }
  const host = env.SMTP_HOST?.trim() ?? '';
  if (!host) return { smtp: null, smtpLabel: '', smtpProblem: '' };
  if (!/^[a-z0-9.-]+$/i.test(host)) throw new Error('SMTP_HOST sai dạng (chỉ tên máy chủ, VD smtp.nha-cung-cap).');
  const port = int(env.SMTP_PORT, 587);
  if (port < 1 || port > 65535) throw new Error('SMTP_PORT sai.');
  const pass = env.SMTP_PASS ?? '';
  const label = `${host}:${port}${user ? ` · ${user}` : ''}`;
  if (!user || !pass) return { smtp: null, smtpLabel: label, smtpProblem: `thiếu ${!user ? 'SMTP_USER' : 'SMTP_PASS'}` };
  // 465 = TLS ngay từ đầu; cổng khác (587) = STARTTLS và BẮT BUỘC nâng cấp TLS (không gửi mật khẩu qua kênh trần).
  const secure = port === 465;
  return { smtp: { host, port, secure, requireTLS: !secure, auth: { user, pass } }, smtpLabel: label, smtpProblem: '' };
}
