/** Khung trang quản trị: menu trái (thu thành thanh ngang trên điện thoại) + thanh tiêu đề. */
import { html, raw, type SafeHtml } from './html.ts';
import { ADMIN_CSS } from './css.ts';
import { sha256 } from '../lib/crypto.ts';

export const ADMIN = '/quan-tri';
export const CSS_VERSION = sha256(ADMIN_CSS).slice(0, 10);

/** Icon nét (24×24), chỉ là chuỗi do code tạo → an toàn khi dùng raw(). */
const ICONS = {
  overview: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  tools: 'M21 8 12 3 3 8l9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  users: 'M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M13.5 7.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM21 20v-1.5a4 4 0 0 0-3-3.8M16 3.6a4 4 0 0 1 0 7.8',
  errors: 'M12 3 2 20h20L12 3zM12 10v4M12 17h.01',
  system: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
  audit: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5H5V6h5',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  user: 'M18 20v-1a5 5 0 0 0-5-5h-2a5 5 0 0 0-5 5v1M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  login: 'M15 3h4v18h-4M10 17l5-5-5-5M15 12H3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  calendar: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',
} as const;
export type IconName = keyof typeof ICONS;
export const icon = (name: IconName) => raw(`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`);

const NAV: { group: string; items: [string, string, IconName][] }[] = [
  {
    group: 'Giám sát',
    items: [
      ['', 'Tổng quan', 'overview'],
      ['/theo-ngay', 'Theo dõi', 'activity'],
      ['/cong-cu', 'Công cụ', 'tools'],
      ['/loi', 'Lỗi', 'errors'],
    ],
  },
  {
    group: 'Quản lý',
    items: [
      ['/nguoi-dung', 'Người dùng', 'users'],
      ['/hop-thu', 'Hộp thư', 'mail'],
      ['/nhat-ky', 'Nhật ký', 'audit'],
    ],
  },
  { group: 'Máy chủ', items: [['/he-thong', 'Hệ thống', 'system']] },
];

export function layout(opts: {
  title: string;
  active: string;
  who: string;
  body: SafeHtml;
  flash?: { ok: boolean; text: string } | null;
  logout?: SafeHtml | null;
  /** Địa chỉ site chính (khi quản trị chạy trên host riêng, link "Về site" phải là URL tuyệt đối). */
  siteUrl?: string;
  /** Dòng phụ dưới tiêu đề. */
  sub?: SafeHtml | string;
  /** Nút/điều khiển bên phải thanh tiêu đề. */
  actions?: SafeHtml | null;
  /** Tự tải lại trang sau N giây (thẻ meta, không cần JavaScript). */
  refresh?: number;
  /** Số lỗi 24 giờ — hiện cạnh mục "Lỗi" trong menu. */
  errorCount?: number;
}) {
  const errCount = opts.errorCount ? (opts.errorCount > 99 ? '99+' : String(opts.errorCount)) : '';
  return html`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
${opts.refresh ? html`<meta http-equiv="refresh" content="${opts.refresh}">` : ''}
<title>${opts.title} · Quản trị FastKit</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${ADMIN}/admin.css?v=${CSS_VERSION}">
</head>
<body>
<div class="shell">
<aside class="side">
  <a class="brand" href="${ADMIN}"><span class="logo">FK</span><span>FastKit<small>Quản trị</small></span></a>
  <nav class="snav" aria-label="Quản trị">${NAV.map(
    (g) => html`<p class="sh">${g.group}</p>${g.items.map(
      ([p, label, ic]) =>
        html`<a href="${ADMIN}${p}" ${opts.active === p ? html`aria-current="page"` : ''} title="${label}">${icon(ic)}<span class="t">${label}</span>${p === '/loi' && errCount ? html`<span class="cnt">${errCount}</span>` : ''}</a>`,
    )}`,
  )}</nav>
  <div class="sfoot">
    <span class="who">${opts.who}</span>
    <a href="${opts.siteUrl ?? ''}/">${icon('external')}Về site</a>
    ${opts.logout ?? ''}
  </div>
</aside>
<div class="content">
<header class="bar">
  <div><h1>${opts.title}</h1>${opts.sub ? html`<div class="sub">${opts.sub}</div>` : ''}</div>
  ${opts.actions ? html`<div class="bar-r">${opts.actions}</div>` : ''}
</header>
<main>
${opts.flash ? html`<p class="flash ${opts.flash.ok ? '' : 'e'}" role="status">${opts.flash.text}</p>` : ''}
${opts.body}
</main>
</div>
</div>
</body>
</html>`;
}

const nf = new Intl.NumberFormat('vi-VN');
export const num = (n: number | bigint | null | undefined) => nf.format(Number(n ?? 0));

const dtf = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' });
export const dt = (ts: number | null | undefined) => (ts ? dtf.format(new Date(ts)) : '—');
const tf = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const clock = (ts: number) => tf.format(new Date(ts));

/** "3 phút trước", "2 giờ trước"… */
export function ago(ts: number | null | undefined, at = Date.now()): string {
  if (!ts) return '—';
  const s = Math.max(0, Math.round((at - ts) / 1000));
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  return `${Math.floor(s / 86400)} ngày trước`;
}

export const bytes = (n: number) => {
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(i ? 1 : 0).replace('.', ',')} ${u[i]}`;
};

/** Trang đăng nhập quản trị (chỉ dùng khi quản trị chạy trên host riêng). Form thuần, không JavaScript. */
export function loginPage(opts: { returnTo: string; error: boolean }) {
  return html`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Đăng nhập · Quản trị FastKit</title>
<link rel="stylesheet" href="${ADMIN}/admin.css?v=${CSS_VERSION}">
</head>
<body class="lg">
<main class="login">
<form class="card" method="post" action="${ADMIN}/dang-nhap">
  <h1><span class="logo">FK</span>Quản trị FastKit</h1>
  ${opts.error ? html`<p class="flash e" role="alert">Email hoặc mật khẩu không đúng, tài khoản không có quyền quản trị, hoặc thử quá nhiều lần (đợi 15 phút).</p>` : ''}
  <input type="hidden" name="return" value="${opts.returnTo}">
  <label for="email">Email</label>
  <input id="email" type="email" name="email" autocomplete="username" required maxlength="254" autofocus>
  <label for="password">Mật khẩu</label>
  <input id="password" type="password" name="password" autocomplete="current-password" required maxlength="128">
  <button type="submit">Đăng nhập</button>
  <p class="muted small">Chỉ tài khoản quản trị. Phiên tự hết hạn sau 12 giờ không hoạt động.</p>
</form>
</main>
</body>
</html>`;
}
