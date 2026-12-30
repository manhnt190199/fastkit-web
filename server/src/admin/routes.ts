/**
 * Trang quản trị /quan-tri — HTML dựng sẵn phía server, KHÔNG có JavaScript (CSP script-src 'self' vẫn giữ nguyên).
 * Chỉ tài khoản role=admin, status=active. Thao tác thay đổi dữ liệu: form POST + token CSRF + kiểm tra Origin (app.ts).
 * Không hiển thị số liệu giả: mọi con số đọc trực tiếp từ CSDL; chưa có dữ liệu thì ghi "Chưa có dữ liệu".
 */
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { readFileSync, statSync } from 'node:fs';
import { cpus, hostname, loadavg, uptime } from 'node:os';
import { TOOLS, CATEGORIES } from '../../../src/tools/registry.ts';
import { ADMIN_PATH } from '../../../src/config/account-paths.ts';
import { now } from '../db.ts';
import { audit, type AppEnv, type Ctx, type Deps } from '../http.ts';
import { burnPasswordCheck, sha256, verifyPassword } from '../lib/crypto.ts';
import { LoginThrottle, RateLimiter } from '../lib/ratelimit.ts';
import { ADMIN_SESSION_TTL, createSession, destroySession, destroyUserSessions, readSession, type UserRow } from '../lib/session.ts';
import { normalizeEmail, safeReturnPath } from '../lib/validate.ts';
import { uaSummary } from '../lib/ua.ts';
import { sendVerifyEmail } from '../routes/auth.ts';
import { mailText } from '../lib/mail.ts';
import { page } from '../pages.ts';
import { ADMIN_CSS } from './css.ts';
import { barLineChart, delta, hourChart, ratioBar, sparkline, splitBar } from './chart.ts';
import {
  DAY,
  HOUR,
  PRESETS,
  STEPS,
  STEP_KEYS,
  STEP_LABEL,
  bucketsOf,
  fmtDay,
  fmtFull,
  isStepKey,
  isoVn,
  pickStep,
  resolveRange,
  statPanel,
  timeChart,
  vnMidnight,
  type Series,
  type Tone,
} from './timeseries.ts';
import { backups, healthChecks, memory, webRelease, worst } from './health.ts';
import { html, type SafeHtml } from './html.ts';
import { ADMIN, ago, bytes, clock, dt, icon, layout, loginPage, num, type IconName } from './layout.ts';
import {
  RANGES,
  countBetween,
  dailyCounts,
  dailySignups,
  dayStart,
  errorGroupsRange,
  firstDay,
  rangeTotals,
  seriesBuckets,
  toolStatsRange,
  topRange,
  hourly,
  pvBetween,
  recentActivity,
  dailyTraffic,
  errorGroups,
  parseRange,
  recentErrors,
  toolStats,
  topBy,
  trafficKpis,
  userKpis,
  type Range,
} from './stats.ts';

const STARTED = Date.now();
const TOOL_NAME = new Map(TOOLS.map((t) => [t.id, t.name.vi]));
const CAT_NAME = new Map(CATEGORIES.map((c) => [c.id, c.name.vi]));
const toolName = (id: string) => TOOL_NAME.get(id) ?? id;
const PAGE_SIZE = 50;
/** Trang tối đa cho danh sách (giữ OFFSET trong giới hạn số nguyên của SQLite). */
const MAX_PAGE = 100_000;
const pageParam = (v: string | undefined) => Math.min(MAX_PAGE, Math.max(1, Number.parseInt(v ?? '1', 10) || 1));

const FLASH: Record<string, [boolean, string]> = {
  role: [true, 'Đã đổi quyền.'],
  plan: [true, 'Đã đổi gói.'],
  status: [true, 'Đã đổi trạng thái.'],
  logout: [true, 'Đã đăng xuất mọi thiết bị của người dùng này.'],
  verify: [true, 'Đã gửi lại email xác nhận (xem Hộp thư nếu chưa cấu hình SMTP).'],
  already_verified: [false, 'Email này đã được xác nhận — không gửi lại.'],
  verify_limited: [false, 'Đã gửi lại quá nhiều lần cho người dùng này, thử lại sau 1 giờ.'],
  deleted: [true, 'Đã xoá người dùng.'],
  last_admin: [false, 'Không thể: đây là quản trị viên đang hoạt động cuối cùng.'],
  confirm: [false, 'Email xác nhận không khớp — chưa xoá.'],
  csrf: [false, 'Phiên làm việc đã đổi, hãy tải lại trang rồi thử lại.'],
  bad: [false, 'Giá trị không hợp lệ.'],
  mail_sent: [true, 'Đã gửi thư thử — kiểm tra hộp thư của bạn (cả mục Spam).'],
  mail_failed: [false, 'Gửi thư thử THẤT BẠI — xem lỗi ở mục Hộp thư.'],
  mail_logged: [false, 'SMTP chưa bật: thư thử chỉ được lưu ở Hộp thư, không gửi đi.'],
};

/** Chỉ đường dẫn nội bộ mới thành link ("//host" là link sang site khác). Dữ liệu cũ trong CSDL có thể còn dạng đó. */
const isLocalPath = (p: string) => /^\/(?![/\\])/.test(p);

/** Tự làm mới trang (giây). */
const REFRESH_OPTS: [number, string][] = [
  [0, 'Tắt'],
  [30, '30 giây'],
  [60, '1 phút'],
  [300, '5 phút'],
];

const csrfFor = (idHash: string) => sha256(`${idHash}:admin-csrf`).slice(0, 32);

function rangeTabs(path: string, current: Range, extra = ''): SafeHtml {
  const label: Record<Range, string> = { 1: 'Hôm nay', 7: '7 ngày', 30: '30 ngày', 90: '90 ngày' };
  return html`<nav class="tabs" aria-label="Khoảng thời gian">${RANGES.map(
    (r) => html`<a href="${ADMIN}${path}?days=${r}${extra}" aria-current="${r === current ? 'true' : 'false'}">${label[r]}</a>`,
  )}</nav>`;
}

function topTable(title: string, rows: { k: string; v: number; u: number }[], fmtKey: (k: string) => SafeHtml | string = (k) => k) {
  const max = Math.max(0, ...rows.map((r) => r.v));
  return html`<section class="card"><h2>${title}</h2>${
    rows.length
      ? html`<div class="scroll"><table><thead><tr><th></th><th class="n">Lượt xem</th><th class="n">Khách</th></tr></thead><tbody>${rows.map(
          (r) => html`<tr><td class="wrap">${fmtKey(r.k) || html`<span class="muted">(trống)</span>`}${ratioBar(r.v, max)}</td><td class="n">${num(r.v)}</td><td class="n">${num(r.u)}</td></tr>`,
        )}</tbody></table></div>`
      : html`<p class="muted">Chưa có dữ liệu.</p>`
  }</section>`;
}

const kpi = (label: string, value: string, sub: SafeHtml | string = '') =>
  html`<div class="card kpi"><div class="l">${label}</div><div class="v">${value}</div>${sub ? html`<div class="s">${sub}</div>` : ''}</div>`;

const roleBadge = (u: Pick<UserRow, 'role' | 'status' | 'plan'>) =>
  html`${u.role === 'admin' ? html`<span class="badge admin">admin</span> ` : ''}${u.status === 'disabled' ? html`<span class="badge disabled">đã khoá</span> ` : ''}${u.plan === 'pro' ? html`<span class="badge pro">pro</span>` : ''}`;

export function adminRoutes(deps: Deps) {
  const { db, cfg } = deps;
  const app = new Hono<AppEnv>();
  const allowIps = (process.env.ADMIN_ALLOW_IPS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // ── Chế độ host riêng (ADMIN_BASE_URL, VD https://<host-quản-trị>) ──
  const adminHost = cfg.adminBaseUrl ? new URL(cfg.adminBaseUrl).host.toLowerCase() : null;
  // Tiền tố __Host-: trình duyệt chỉ nhận cookie khi Secure, Path=/, không có Domain → không subdomain nào ghi đè được.
  const ADMIN_COOKIE = cfg.cookieSecure ? '__Host-fk_admin' : 'fk_admin';
  // Chỉ đếm lần đăng nhập quản trị SAI: 8 lần / (email, IP), 20 lần / IP, 50 lần / email trong 15 phút.
  const loginRl = new LoginThrottle({ pair: 8, ip: 20, email: 50, windowMs: 15 * 60 * 1000 });
  const verifyRl = new RateLimiter(3, 3600 * 1000);
  const adminCookie = (c: Ctx, token: string) =>
    setCookie(c, ADMIN_COOKIE, token, {
      path: '/',
      httpOnly: true,
      secure: cfg.cookieSecure,
      sameSite: 'Strict',
      maxAge: ADMIN_SESSION_TTL / 1000,
    });

  app.use('*', async (c, next) => {
    c.header('X-Robots-Tag', 'noindex, nofollow');
    if (allowIps.length && !allowIps.includes(c.get('ip'))) return c.text('Forbidden', 403);
    if (adminHost) {
      if (new URL(c.req.url).host.toLowerCase() !== adminHost) {
        // Vào /quan-tri từ site chính → chuyển sang host quản trị (không mang theo query).
        return c.redirect(`${cfg.adminBaseUrl}${c.req.method === 'GET' ? c.req.path : ADMIN}`, 302);
      }
      // Host quản trị chỉ dùng phiên quản trị (cookie riêng), không bao giờ dùng phiên của site.
      const token = getCookie(c, ADMIN_COOKIE);
      const s = readSession(db, token, 'admin');
      c.set('session', s);
      await next();
      // Phiên vừa được gia hạn trên server → gia hạn cả cookie (hết hạn sau 12 giờ KHÔNG hoạt động),
      // trừ khi route vừa đặt/xoá cookie quản trị (đăng nhập, đăng xuất).
      if (s?.renewed && token && !(c.res.headers.get('set-cookie') ?? '').includes(`${ADMIN_COOKIE}=`)) adminCookie(c, token);
      return;
    }
    await next();
  });

  if (adminHost) {
    app.get('/dang-nhap', (c) => {
      if (c.get('session')?.user.role === 'admin') return c.redirect(ADMIN, 302);
      const ret = safeReturnPath(c.req.query('return'), ADMIN);
      return c.html(loginPage({ returnTo: ret.startsWith(ADMIN) ? ret : ADMIN, error: c.req.query('err') === '1' }).value);
    });

    app.post('/dang-nhap', async (c) => {
      const b = await c.req.parseBody();
      const email = normalizeEmail(b.email);
      const pw = typeof b.password === 'string' ? b.password.slice(0, 200) : '';
      const ret = safeReturnPath(b.return, ADMIN);
      const back = (code: string) => c.redirect(`${ADMIN}/dang-nhap?err=${code}&return=${encodeURIComponent(ret)}`, 303);
      if (!email || !pw) return back('1');
      const ip = c.get('ip');
      if (loginRl.limited(email, ip)) {
        audit(db, null, 'admin.login_limited', email.slice(0, 3) + '…');
        return back('1');
      }
      const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
      if (!u?.password_hash) {
        await burnPasswordCheck(pw);
        loginRl.fail(email, ip);
        return back('1');
      }
      const ok = await verifyPassword(pw, u.password_hash);
      if (!ok || u.role !== 'admin' || u.status !== 'active') {
        loginRl.fail(email, ip);
        audit(db, null, 'admin.login_failed', `#${u.id}`, ok ? 'không phải admin / bị khoá' : 'sai mật khẩu');
        return back('1');
      }
      loginRl.success(email, ip);
      const { token } = createSession(db, u.id, c.get('ua'), 'admin');
      adminCookie(c, token);
      audit(db, u.id, 'admin.login', `#${u.id}`);
      return c.redirect(ret.startsWith(ADMIN) ? ret : ADMIN, 303);
    });

    app.post('/dang-xuat', (c) => {
      const s = c.get('session');
      if (s) destroySession(db, s.idHash);
      deleteCookie(c, ADMIN_COOKIE, { path: '/', secure: cfg.cookieSecure });
      return c.redirect(`${ADMIN}/dang-nhap`, 303);
    });
  }

  app.get('/admin.css', (c) => {
    c.header('Content-Type', 'text/css; charset=utf-8');
    return c.body(ADMIN_CSS);
  });

  // Chỉ quản trị viên. Chưa đăng nhập → trang đăng nhập của site rồi quay lại đây.
  app.use('*', async (c, next) => {
    const s = c.get('session');
    if (!s) {
      const to = adminHost ? `${ADMIN}/dang-nhap` : page('login', 'vi');
      return c.redirect(`${to}?return=${encodeURIComponent(c.req.path)}`, 302);
    }
    if (s.user.role !== 'admin') {
      return c.html(
        layout({
          title: 'Không có quyền',
          active: '-',
          who: s.user.email,
          body: html`<div class="card"><p>Tài khoản ${s.user.email} không phải quản trị viên.</p><p><a href="/">Về trang chủ</a></p></div>`,
        }).value,
        403,
      );
    }
    if (c.req.method === 'POST') {
      const body = await c.req.parseBody();
      if (body.csrf !== csrfFor(s.idHash)) return c.redirect(`${ADMIN}?err=csrf`, 303);
      c.set('form', body as Record<string, string | File>);
    }
    await next();
  });

  const me = (c: Ctx) => c.get('session')!;
  const form = (c: Ctx) => c.get('form') ?? {};
  const flash = (c: Ctx) => {
    const k = c.req.query('ok') ?? c.req.query('err') ?? '';
    const f = FLASH[k];
    return f ? { ok: f[0], text: f[1] } : null;
  };
  const logoutForm = (c: Ctx) =>
    adminHost ? html`<form class="inline" method="post" action="${ADMIN}/dang-xuat"><input type="hidden" name="csrf" value="${csrfFor(me(c).idHash)}"><button>Đăng xuất</button></form>` : null;
  const render = (c: Ctx, title: string, active: string, body: SafeHtml, extra: { sub?: SafeHtml | string; actions?: SafeHtml; refresh?: number } = {}) =>
    c.html(
      layout({
        title,
        active,
        who: me(c).user.email,
        body,
        flash: flash(c),
        logout: logoutForm(c),
        siteUrl: cfg.publicBaseUrl,
        errorCount: countBetween(db, 'error', Date.now() - 86_400_000, Date.now()),
        ...extra,
      }).value,
    );
  const csrfInput = (c: Ctx) => html`<input type="hidden" name="csrf" value="${csrfFor(me(c).idHash)}">`;

  // ───────────── Tổng quan ─────────────
  const ACT: Record<string, [string, 'ok' | 'info' | 'warn' | 'err', IconName]> = {
    'user.register': ['Đăng ký tài khoản mới', 'ok', 'user'],
    'user.login': ['Đăng nhập', 'info', 'login'],
    'user.verify_email': ['Xác nhận email', 'ok', 'user'],
    'user.link_google': ['Liên kết Google', 'info', 'user'],
    'user.forgot': ['Yêu cầu đặt lại mật khẩu', 'info', 'shield'],
    'user.reset_password': ['Đặt lại mật khẩu', 'info', 'shield'],
    'user.change_password': ['Đổi mật khẩu', 'info', 'shield'],
    'user.logout_others': ['Đăng xuất thiết bị khác', 'info', 'shield'],
    'user.delete_self': ['Tự xoá tài khoản', 'err', 'user'],
    'login.failed': ['Đăng nhập sai mật khẩu', 'warn', 'shield'],
    'admin.login': ['Quản trị viên đăng nhập', 'info', 'shield'],
    'admin.login_failed': ['Đăng nhập quản trị thất bại', 'warn', 'shield'],
    'admin.login_limited': ['Chặn đăng nhập quản trị (thử quá nhiều)', 'err', 'shield'],
    'admin.delete_user': ['Quản trị viên xoá người dùng', 'err', 'users'],
    'admin.set_role': ['Đổi quyền người dùng', 'info', 'users'],
    'admin.set_plan': ['Đổi gói người dùng', 'info', 'users'],
    'admin.set_status': ['Đổi trạng thái người dùng', 'warn', 'users'],
    'admin.logout_user': ['Đăng xuất người dùng', 'info', 'users'],
    'admin.resend_verify': ['Gửi lại email xác nhận', 'info', 'mail'],
    'admin.test_mail': ['Gửi thư thử', 'info', 'mail'],
    'admin.view_mail': ['Xem thư trong Hộp thư', 'info', 'mail'],
  };
  const feedItem = (a: { ts: number; action: string; target: string; detail: string; actor: string | null }) => {
    const [label, tone, ic] = ACT[a.action] ?? [a.action, 'info', 'activity'];
    const id = /^#(\d+)$/.exec(a.target)?.[1];
    const who = a.actor ?? (id ? a.target : a.target || '');
    return html`<li><span class="ico ${tone}">${icon(ic)}</span><div class="m"><div>${label}${a.detail ? html` <span class="muted">· ${a.detail}</span>` : ''}</div>
      <div class="muted small">${id ? html`<a href="${ADMIN}/nguoi-dung/${id}">${who}</a>` : who}</div></div><time>${ago(a.ts)}</time></li>`;
  };

  app.get('/', async (c) => {
    const days = parseRange(c.req.query('days'));
    const live = c.req.query('live') === '1';
    const at = Date.now();
    const DAYMS = 86_400_000;
    const k = trafficKpis(db, at);
    const u = userKpis(db, at);
    const start = dayStart(at);
    const yToNow = pvBetween(db, start - DAYMS, at - DAYMS);
    const w7 = pvBetween(db, at - 7 * DAYMS, at);
    const w7p = pvBetween(db, at - 14 * DAYMS, at - 7 * DAYMS);
    const act7 = countBetween(db, 'tool', at - 7 * DAYMS, at);
    const act7p = countBetween(db, 'tool', at - 14 * DAYMS, at - 7 * DAYMS);
    const err24p = countBetween(db, 'error', at - 2 * DAYMS, at - DAYMS);
    const series14 = dailyCounts(db, 14, at);
    const signups = dailySignups(db, 14, at);
    const checks = await healthChecks(cfg, { startedAt: STARTED, errors24h: k.errors24h });
    const overall = worst(checks);
    const problems = checks.filter((x) => x.level === 'warn' || x.level === 'crit');
    const chartDays = days < 14 ? 14 : days;
    const series = dailyTraffic(db, chartDays, at);
    const hourNow = Math.min(23, Math.floor((at - start) / 3_600_000));
    const tools = toolStats(db, days, at).slice(0, 8);
    const toolMax = Math.max(0, ...tools.map((t) => t.views));
    const errs = recentErrors(db, 5);
    const activity = recentActivity(db, 10);
    const split = (col: 'device' | 'browser' | 'os' | 'locale', name: (k: string) => string = (x) => x || '(không rõ)') =>
      splitBar(topBy(db, col, days, 20, at).map((r) => ({ label: name(r.k), v: r.v })));
    const kpiCard = (label: SafeHtml | string, value: string, sub: SafeHtml | string, spark: SafeHtml = html``) =>
      html`<div class="card kpi"><div class="l">${label}</div><div class="v">${value}</div><div class="s">${sub}</div>${spark}</div>`;
    const overallText = { ok: 'Mọi thứ ổn định', warn: `${problems.length} mục cần chú ý`, crit: 'Có sự cố cần xử lý', off: '' }[overall];
    const rangeLabel: Record<Range, string> = { 1: 'hôm nay', 7: '7 ngày', 30: '30 ngày', 90: '90 ngày' };

    const actions = html`<a class="pill ${overall}" href="${ADMIN}/he-thong"><span class="dot ${overall}"></span>${overallText}</a>
      <a class="btn secondary sm ${live ? 'on' : ''}" href="${ADMIN}?days=${days}${live ? '' : '&live=1'}" title="${live ? 'Tắt tự làm mới' : 'Tự tải lại mỗi 60 giây'}">${icon('refresh')}${live ? 'Tự làm mới: bật' : 'Tự làm mới'}</a>`;

    const body = html`
      ${problems.length ? html`<ul class="alerts">${problems.map((p) => html`<li class="${p.level}"><span class="dot ${p.level}"></span><div><b>${p.label}:</b> ${p.alert ?? p.value}</div></li>`)}</ul>` : ''}
      <div class="kpis">
        ${kpiCard(html`<span class="live-dot"></span>Đang xem`, num(k.online), 'khách trong 5 phút qua')}
        ${kpiCard('Lượt xem hôm nay', num(k.today.v), html`${delta(k.today.v, yToNow.v)} so với hôm qua cùng giờ`, sparkline(series14.map((d) => d.pv)))}
        ${kpiCard('Khách hôm nay', num(k.today.u), html`${delta(k.today.u, yToNow.u)} so với hôm qua cùng giờ`, sparkline(series14.map((d) => d.uv)))}
        ${kpiCard('Lượt xem 7 ngày', num(w7.v), html`${delta(w7.v, w7p.v)} so với 7 ngày trước`, sparkline(series14.map((d) => d.pv)))}
        ${kpiCard('Thao tác 7 ngày', num(act7), html`${delta(act7, act7p)} tải về / sao chép`, sparkline(series14.map((d) => d.tool)))}
        ${kpiCard('Người dùng', num(u.total), html`<span class="delta ${u.new7 ? 'up' : 'flat'}">+${num(u.new7)}</span> trong 7 ngày`, sparkline(signups.map((d) => d.a)))}
        ${kpiCard('Lỗi 24 giờ', num(k.errors24h), html`${delta(k.errors24h, err24p, true)} so với 24 giờ trước`, sparkline(series14.map((d) => d.err), true))}
      </div>

      <div class="grid g-main">
        <div class="stack">
          <section class="card"><div class="ch"><h2>Hôm nay theo giờ</h2><a class="r" href="${ADMIN}/theo-ngay">Theo dõi chi tiết →</a></div>${hourChart(hourly(db, start), hourly(db, start - DAYMS), hourNow)}</section>
          <section class="card"><div class="ch"><h2>Lượt xem & khách theo ngày</h2><span class="r">${chartDays} ngày</span></div>${barLineChart(series, { a: 'Lượt xem', b: 'Khách' })}
            <details><summary>Xem dạng bảng</summary><div class="scroll"><table><thead><tr><th>Ngày</th><th class="n">Lượt xem</th><th class="n">Khách</th></tr></thead><tbody>${[...series]
              .reverse()
              .map((p) => html`<tr><td>${p.day}</td><td class="n">${num(p.a)}</td><td class="n">${num(p.b)}</td></tr>`)}</tbody></table></div></details>
          </section>
        </div>
        <div class="stack">
          <section class="card"><div class="ch"><h2>Hoạt động gần đây</h2><a class="r" href="${ADMIN}/nhat-ky">Nhật ký →</a></div>${
            activity.length ? html`<ul class="feed">${activity.map(feedItem)}</ul>` : html`<p class="muted">Chưa có hoạt động.</p>`
          }</section>
          <section class="card"><div class="ch"><h2>Lỗi gần nhất</h2><a class="r" href="${ADMIN}/loi">Tất cả →</a></div>${
            errs.length
              ? html`<ul class="feed">${errs.map(
                  (e) => html`<li><span class="ico err">${icon('errors')}</span><div class="m"><div><code>${e.detail}</code></div><div class="muted small">${e.path} · ${e.browser} · ${e.os}</div></div><time>${ago(e.ts)}</time></li>`,
                )}</ul>`
              : html`<p class="ok">Không có lỗi nào.</p>`
          }</section>
        </div>
      </div>

      <p class="sec">Trạng thái hệ thống</p>
      <div class="health">${checks.map(
        (x) => html`<div class="hc ${x.level}"><span class="dot ${x.level}"></span><div><div class="k">${x.label}</div><div class="val">${x.value}</div><div class="h">${x.hint}</div></div></div>`,
      )}</div>

      <p class="sec">Phân tích · ${rangeLabel[days]}</p>
      ${rangeTabs('', days, live ? '&live=1' : '')}
      <div class="grid g3">
        <section class="card"><div class="ch"><h2>Công cụ dùng nhiều</h2><a class="r" href="${ADMIN}/cong-cu?days=${days}">Tất cả →</a></div>${
          tools.length
            ? html`<div class="scroll"><table><thead><tr><th>Công cụ</th><th class="n">Lượt mở</th><th class="n">Tải/chép</th></tr></thead><tbody>${tools.map(
                (t) => html`<tr><td>${toolName(t.tool)}${ratioBar(t.views, toolMax)}</td><td class="n">${num(t.views)}</td><td class="n">${num(t.downloads + t.copies)}</td></tr>`,
              )}</tbody></table></div>`
            : html`<p class="muted">Chưa có dữ liệu.</p>`
        }</section>
        ${topTable('Trang xem nhiều', topBy(db, 'path', days, 8, at), (p) => (isLocalPath(p) ? html`<a href="${cfg.publicBaseUrl}${p}">${p}</a>` : p))}
        ${topTable('Nguồn giới thiệu', topBy(db, 'ref', days, 8, at))}
        <section class="card"><h2>Thiết bị</h2>${split('device', (x) => ({ desktop: 'Máy tính', mobile: 'Điện thoại', tablet: 'Máy tính bảng' })[x] ?? (x || '(không rõ)'))}</section>
        <section class="card"><h2>Trình duyệt</h2>${split('browser')}</section>
        <section class="card"><h2>Hệ điều hành</h2>${split('os')}</section>
        <section class="card"><h2>Ngôn ngữ trang</h2>${split('locale', (x) => (x === 'en' ? 'English' : 'Tiếng Việt'))}</section>
      </div>
      <p class="note">"Khách" = mã ẩn danh khác nhau trong một ngày (không cookie, không lưu IP); nhiều ngày thì cộng dồn từng ngày nên một người quay lại nhiều ngày được tính nhiều lần. Không tính bot và trình duyệt bật Do Not Track/GPC. Số liệu đọc trực tiếp từ CSDL.</p>`;
    return render(c, 'Tổng quan', '', body, {
      sub: html`Cập nhật lúc ${clock(at)}${live ? ' · tự tải lại mỗi 60 giây' : ''}`,
      actions,
      refresh: live ? 60 : undefined,
    });
  });

  // ───────────── Theo ngày ─────────────
  // ───────────── Theo dõi (kiểu Grafana: chọn khoảng thời gian, biểu đồ theo thời gian) ─────────────
  app.get('/theo-ngay', (c) => {
    const at = Date.now();
    const q = c.req.query();
    const rg = resolveRange({ r: q.r, from: q.from, to: q.to, d: q.d }, at, cfg.analyticsRetentionDays);
    const span = rg.to - rg.from;
    const wantStep = isStepKey(q.step) ? q.step : undefined;
    const stepKey = pickStep(span, wantStep);
    const step = STEPS[stepKey];
    const { start, n } = bucketsOf(rg.from, rg.to, step);
    const cmp = q.cmp !== '0';
    const rf = REFRESH_OPTS.some(([v]) => v === Number(q.rf)) ? Number(q.rf) : 0;
    const until = Math.min(rg.to, at);
    const live = rg.from <= at && at < rg.to + step;

    // URL giữ nguyên các lựa chọn hiện tại, chỉ đổi phần được truyền vào.
    type St = { r?: string; from?: number; to?: number; step?: string; cmp?: boolean; rf?: number };
    const cur: St = rg.key === 'custom' ? { from: rg.from, to: rg.to } : { r: rg.key };
    const url = (o: St = {}) => {
      const p = new URLSearchParams();
      const range = o.r !== undefined || o.from !== undefined ? o : cur;
      if (range.r) p.set('r', range.r);
      else if (range.from !== undefined && range.to !== undefined) {
        if (range.from === vnMidnight(at) && range.to - range.from === DAY) p.set('r', 'today');
        else {
          p.set('from', isoVn(range.from));
          p.set('to', isoVn(range.to));
        }
      }
      // Đổi khoảng → bước gộp về tự động.
      const st = o.step ?? (o.r !== undefined || o.from !== undefined ? undefined : wantStep);
      if (st && st !== 'auto') p.set('step', st);
      if (!(o.cmp ?? cmp)) p.set('cmp', '0');
      const r = o.rf ?? rf;
      if (r) p.set('rf', String(r));
      const s = p.toString();
      return `${ADMIN}/theo-ngay${s ? `?${s}` : ''}`;
    };
    const zoom = (s: number, e: number) => url({ from: s, to: e });

    const data = seriesBuckets(db, start, step, n);
    const prev = cmp ? seriesBuckets(db, start - rg.shift, step, n) : null;
    const tot = rangeTotals(db, rg.from, until);
    const totPrev = rangeTotals(db, rg.from - rg.shift, until - rg.shift);
    const upToNow = (arr: number[]) => arr.map((v, i) => (start + i * step > at ? null : v));
    const S = {
      pv: upToNow(data.pv),
      uv: upToNow(data.uv),
      tool: upToNow(data.tool),
      err: upToNow(data.err),
      signups: upToNow(data.signups),
      logins: upToNow(data.logins),
    };
    const prevName = rg.key === 'today' ? 'Hôm qua' : 'Kỳ trước';
    const prevLabel = live && rg.to > at ? (rg.key === 'today' ? 'so với hôm qua cùng giờ' : 'so với kỳ trước cùng thời điểm') : 'so với kỳ trước';
    const prevSeries = (arr: number[] | undefined): Series[] => (arr ? [{ name: prevName, tone: 'm', values: arr, dashed: true }] : []);
    const stepNote = html`gộp theo ${STEP_LABEL[stepKey]}${step >= HOUR ? ' · bấm vào biểu đồ để phóng to' : ''}`;

    // ── Thanh chọn thời gian (góc phải) ──
    const back = { from: rg.from - rg.shift, to: rg.to - rg.shift };
    const fwdFrom = rg.from + rg.shift;
    const canFwd = fwdFrom < at;
    const fwd = { from: fwdFrom, to: rg.to + rg.shift };
    const wider = { from: rg.from - span, to: rg.to };
    const actions = html`<div class="tp">
      <a class="btn secondary sm" href="${url(back)}" title="Lùi một khoảng" aria-label="Lùi một khoảng">‹</a>
      <details class="dd"><summary class="btn secondary sm" title="Chọn khoảng thời gian">${icon('calendar')}${rg.label}</summary>
        <div class="menu">
          <div><div class="mh">Khoảng nhanh</div><nav class="qr">${PRESETS.map(([k, l]) => html`<a href="${url({ r: k })}" aria-current="${rg.key === k ? 'true' : 'false'}">${l}</a>`)}</nav></div>
          <form method="get" action="${ADMIN}/theo-ngay">
            <div class="mh">Khoảng tuỳ chọn</div>
            <label>Từ<input type="text" name="from" value="${fmtFull(rg.from)}" placeholder="dd/mm/yyyy hh:mm" inputmode="numeric" autocomplete="off"></label>
            <label>Đến<input type="text" name="to" value="${fmtFull(rg.to)}" placeholder="dd/mm/yyyy hh:mm" inputmode="numeric" autocomplete="off"></label>
            ${cmp ? '' : html`<input type="hidden" name="cmp" value="0">`}${rf ? html`<input type="hidden" name="rf" value="${rf}">` : ''}
            <p class="note">Chỉ nhập ngày (VD 14/12/2026) = cả ngày đó.</p>
            <button class="sm">Áp dụng</button>
          </form>
        </div>
      </details>
      <a class="btn secondary sm ${canFwd ? '' : 'dis'}" href="${canFwd ? url(fwd) : '#'}" title="Tiến một khoảng" aria-label="Tiến một khoảng">›</a>
      <a class="btn secondary sm" href="${url(wider)}" title="Xem dài gấp đôi (thêm phần trước đó)">Thu nhỏ</a>
      <details class="dd"><summary class="btn secondary sm ${rf ? 'on' : ''}" title="Tự làm mới">${icon('refresh')}${rf ? REFRESH_OPTS.find(([v]) => v === rf)![1] : 'Tắt'}</summary>
        <div class="menu narrow"><div class="mh">Tự làm mới trang</div><nav class="qr one">${REFRESH_OPTS.map(([v, l]) => html`<a href="${url({ rf: v })}" aria-current="${rf === v ? 'true' : 'false'}">${l}</a>`)}</nav></div>
      </details>
    </div>`;

    // ── Gộp theo / so sánh ──
    const stepChoices = STEP_KEYS.filter((k) => STEPS[k] <= span && span / STEPS[k] <= 1500);
    const controls = html`<div class="dbar">
      <span class="muted small">Gộp theo</span>
      <nav class="seg" aria-label="Gộp theo">
        <a href="${url({ step: 'auto' })}" aria-current="${wantStep ? 'false' : 'true'}">Tự động${wantStep ? '' : ` (${STEP_LABEL[stepKey]})`}</a>
        ${stepChoices.map((k) => html`<a href="${url({ step: k })}" aria-current="${wantStep === k && stepKey === k ? 'true' : 'false'}">${STEP_LABEL[k]}</a>`)}
      </nav>
      <span class="muted small">So sánh ${prevName.toLowerCase()}</span>
      <nav class="seg" aria-label="So sánh kỳ trước"><a href="${url({ cmp: true })}" aria-current="${cmp ? 'true' : 'false'}">Bật</a><a href="${url({ cmp: false })}" aria-current="${cmp ? 'false' : 'true'}">Tắt</a></nav>
      ${rg.invalid ? html`<span class="warn small">Khoảng thời gian không hợp lệ — đang xem Hôm nay.</span>` : ''}
    </div>`;

    const stat = (label: string, k: keyof typeof S & keyof typeof tot, tone: Tone, lower = false) =>
      statPanel({ label, value: tot[k], prev: totPrev[k], prevLabel, spark: S[k], tone, lowerIsBetter: lower });
    const chart = (series: Series[], label: string, height?: number) => timeChart({ start, step, n, now: at, series, zoom, label, height });

    // Bảng theo ngày (khi khoảng dài từ 2 ngày)
    const dayFrom = vnMidnight(rg.from);
    const nDays = Math.ceil((Math.min(rg.to, vnMidnight(at) + DAY) - dayFrom) / DAY);
    let dayTable: SafeHtml | string = '';
    if (nDays >= 2) {
      const d = seriesBuckets(db, dayFrom - DAY, DAY, nDays + 1); // thêm 1 ngày trước để tính ±
      const rows = Array.from({ length: nDays }, (_, i) => {
        const j = i + 1;
        return { ts: dayFrom + i * DAY, pv: d.pv[j]!, prevPv: d.pv[j - 1]!, uv: d.uv[j]!, tool: d.tool[j]!, err: d.err[j]!, signups: d.signups[j]! };
      })
        .filter((r) => r.ts <= at)
        .reverse();
      const mx = Math.max(0, ...rows.map((r) => r.pv));
      const today = vnMidnight(at);
      dayTable = html`<p class="sec">Từng ngày</p>
        <section class="card"><div class="scroll"><table>
          <thead><tr><th>Ngày</th><th class="n">Lượt xem</th><th class="n">± hôm trước</th><th class="n">Khách</th><th class="n">Thao tác</th><th class="n">Lỗi</th><th class="n">Đăng ký</th></tr></thead>
          <tbody>${rows.map(
            (r) => html`<tr><td><a href="${url({ from: r.ts, to: r.ts + DAY })}">${fmtDay(r.ts)}</a>${ratioBar(r.pv, mx)}</td>
              <td class="n">${num(r.pv)}</td><td class="n">${r.ts === today ? html`<span class="muted small">đang diễn ra</span>` : delta(r.pv, r.prevPv)}</td><td class="n">${num(r.uv)}</td><td class="n">${num(r.tool)}</td>
              <td class="n ${r.err ? 'err' : ''}">${num(r.err)}</td><td class="n">${num(r.signups)}</td></tr>`,
          )}</tbody></table></div><p class="note">Bấm vào ngày để xem chi tiết theo giờ.</p></section>`;
    }

    const tools = toolStatsRange(db, rg.from, until);
    const toolMax = Math.max(0, ...tools.map((t) => t.views));
    const errs = errorGroupsRange(db, rg.from, until);
    const first = firstDay(db);

    const body = html`
      ${controls}
      <div class="stats">
        ${stat('Lượt xem', 'pv', 'g')}
        ${stat('Khách', 'uv', 'b')}
        ${stat('Thao tác công cụ', 'tool', 'y')}
        ${stat('Lỗi', 'err', 'r', true)}
        ${stat('Đăng ký mới', 'signups', 'p')}
        ${stat('Lượt đăng nhập', 'logins', 'o')}
      </div>

      <section class="card panel"><div class="ph"><h2>Lượt truy cập</h2><span class="r">${stepNote}</span></div>
        ${chart([{ name: 'Lượt xem', tone: 'g', kind: 'area', values: S.pv, total: num(tot.pv) }, { name: 'Khách', tone: 'b', values: S.uv, total: num(tot.uv) }, ...prevSeries(prev?.pv)], 'Lượt xem và khách theo thời gian', 280)}
      </section>
      <div class="grid g2 mt-l">
        <section class="card panel"><div class="ph"><h2>Thao tác công cụ</h2><span class="r">tải xuống, sao chép…</span></div>
          ${chart([{ name: 'Thao tác', tone: 'y', kind: 'area', values: S.tool, total: num(tot.tool) }, ...prevSeries(prev?.tool)], 'Thao tác công cụ theo thời gian', 220)}
        </section>
        <section class="card panel"><div class="ph"><h2>Lỗi</h2><a class="r" href="${ADMIN}/loi">Xem trang Lỗi →</a></div>
          ${chart([{ name: 'Lỗi', tone: 'r', kind: 'bar', values: S.err, total: num(tot.err) }, ...prevSeries(prev?.err)], 'Số lỗi theo thời gian', 220)}
        </section>
        <section class="card panel"><div class="ph"><h2>Tài khoản</h2></div>
          ${chart([{ name: 'Đăng ký', tone: 'p', kind: 'bar', values: S.signups, total: num(tot.signups) }, { name: 'Đăng nhập', tone: 'o', values: S.logins, total: num(tot.logins) }], 'Đăng ký và đăng nhập theo thời gian', 220)}
        </section>
        <section class="card panel"><h2>Thiết bị</h2>${splitBar(topRange(db, 'device', rg.from, until).map((r) => ({ label: ({ desktop: 'Máy tính', mobile: 'Điện thoại', tablet: 'Máy tính bảng' })[r.k] ?? (r.k || '(không rõ)'), v: r.v })))}
          <h2 class="mt">Trình duyệt</h2>${splitBar(topRange(db, 'browser', rg.from, until).map((r) => ({ label: r.k || '(không rõ)', v: r.v })))}</section>
      </div>

      <p class="sec">Chi tiết · ${rg.label}</p>
      <div class="grid g3">
        <section class="card"><h2>Công cụ</h2>${
          tools.length
            ? html`<div class="scroll"><table><thead><tr><th>Công cụ</th><th class="n">Mở</th><th class="n">Tải/chép</th></tr></thead><tbody>${tools.map(
                (t) => html`<tr><td>${toolName(t.tool)}${ratioBar(t.views, toolMax)}</td><td class="n">${num(t.views)}</td><td class="n">${num(t.done)}</td></tr>`,
              )}</tbody></table></div>`
            : html`<p class="muted">Không có lượt dùng công cụ.</p>`
        }</section>
        ${topTable('Trang xem nhiều', topRange(db, 'path', rg.from, until), (p) => (isLocalPath(p) ? html`<a href="${cfg.publicBaseUrl}${p}">${p}</a>` : p))}
        ${topTable('Nguồn giới thiệu', topRange(db, 'ref', rg.from, until))}
      </div>

      <section class="card mt-l"><div class="ch"><h2>Lỗi trong khoảng</h2><span class="r">${num(tot.err)} lỗi</span></div>${
        errs.length
          ? html`<div class="scroll"><table><thead><tr><th>Lỗi</th><th>Công cụ</th><th class="n">Số lần</th><th class="n">Khách</th><th>Gần nhất</th></tr></thead><tbody>${errs.map(
              (g) => html`<tr><td class="wrap"><code>${g.detail || '(trống)'}</code><div class="muted small">${g.path} · ${g.browser}</div></td><td>${g.tool ? toolName(g.tool) : '—'}</td><td class="n">${num(g.n)}</td><td class="n">${num(g.visitors)}</td><td>${dt(g.last)}</td></tr>`,
            )}</tbody></table></div>`
          : html`<p class="ok">Không có lỗi nào trong khoảng này.</p>`
      }</section>
      ${dayTable}
      <p class="note">Giờ Việt Nam. "Khách" = mã ẩn danh khác nhau trong từng ngày (khoảng nhiều ngày thì cộng theo ngày). Đường đứt = ${prevName.toLowerCase()}. Dữ liệu giữ ${cfg.analyticsRetentionDays} ngày${first ? `, có từ ${first.slice(8)}/${first.slice(5, 7)}/${first.slice(0, 4)}` : ''}.</p>`;
    const sub = html`${rg.key === 'custom' ? '' : html`${fmtFull(rg.from)} – ${live ? 'bây giờ' : fmtFull(rg.to)} · `}cập nhật lúc ${clock(at)}${rf ? ` · tự làm mới mỗi ${REFRESH_OPTS.find(([v]) => v === rf)![1]}` : ''}`;
    return render(c, 'Theo dõi', '/theo-ngay', body, { sub, actions, refresh: rf || undefined });
  });

  // ───────────── Công cụ ─────────────
  app.get('/cong-cu', (c) => {
    const days = parseRange(c.req.query('days'), 30);
    const stats = new Map(toolStats(db, days).map((t) => [t.tool, t]));
    const rows = TOOLS.map((t) => ({ t, s: stats.get(t.id) })).sort((a, b) => (b.s?.views ?? 0) - (a.s?.views ?? 0));
    const max = Math.max(0, ...rows.map((r) => r.s?.views ?? 0));
    const body = html`${rangeTabs('/cong-cu', days)}
      <section class="card"><div class="scroll"><table>
        <thead><tr><th>Công cụ</th><th>Danh mục</th><th class="n">Lượt mở</th><th class="n">Khách</th><th class="n">Tải về</th><th class="n">Sao chép</th><th class="n">Tỉ lệ hoàn tất</th><th class="n">Lỗi</th></tr></thead>
        <tbody>${rows.map(({ t, s }) => {
          const done = (s?.downloads ?? 0) + (s?.copies ?? 0);
          const rate = s?.views ? `${Math.round((Math.min(done, s.views) / s.views) * 100)}%` : '—';
          return html`<tr><td>${t.name.vi} <span class="muted small">${t.id}</span>${ratioBar(s?.views ?? 0, max)}</td><td>${CAT_NAME.get(t.category) ?? t.category}</td>
            <td class="n">${num(s?.views)}</td><td class="n">${num(s?.visitors)}</td><td class="n">${num(s?.downloads)}</td><td class="n">${num(s?.copies)}</td><td class="n">${rate}</td>
            <td class="n ${s?.errors ? 'err' : ''}">${num(s?.errors)}</td></tr>`;
        })}</tbody></table></div>
        <p class="muted small">Tỉ lệ hoàn tất ≈ (tải về + sao chép) / lượt mở; mỗi loại thao tác tính tối đa 1 lần / 10 giây / trang. ${TOOLS.length} công cụ trong registry.</p>
      </section>`;
    return render(c, 'Công cụ', '/cong-cu', body);
  });

  // ───────────── Người dùng ─────────────
  app.get('/nguoi-dung', (c) => {
    const q = (c.req.query('q') ?? '').trim().slice(0, 100);
    const role = ['admin', 'user'].includes(c.req.query('role') ?? '') ? c.req.query('role')! : '';
    const status = ['active', 'disabled'].includes(c.req.query('status') ?? '') ? c.req.query('status')! : '';
    const p = pageParam(c.req.query('page'));
    const where: string[] = [];
    const args: (string | number)[] = [];
    if (q) {
      where.push("(email LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\')");
      const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
      args.push(like, like);
    }
    if (role) {
      where.push('role = ?');
      args.push(role);
    }
    if (status) {
      where.push('status = ?');
      args.push(status);
    }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM users ${w}`).get(...args) as { n: number }).n;
    const rows = db
      .prepare(`SELECT * FROM users ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(...args, PAGE_SIZE, (p - 1) * PAGE_SIZE) as unknown as UserRow[];
    const u = userKpis(db);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const qs = (n: number) => `?q=${encodeURIComponent(q)}&role=${role}&status=${status}&page=${n}`;
    const body = html`
      <div class="kpis">
        ${kpi('Tổng tài khoản', num(u.total))}
        ${kpi('Đã xác nhận email', num(u.verified))}
        ${kpi('Đăng nhập Google', num(u.google))}
        ${kpi('Mới 7 ngày', num(u.new7))}
        ${kpi('Đăng nhập 7 ngày', num(u.active7))}
        ${kpi('Gói Pro', num(u.pro))}
        ${kpi('Quản trị / bị khoá', `${num(u.admins)} / ${num(u.disabled)}`)}
      </div>
      <div class="stack"><section class="card"><h2>Đăng ký mới & đăng nhập theo ngày (30 ngày)</h2>${barLineChart(dailySignups(db, 30), { a: 'Đăng ký mới', b: 'Có đăng nhập' })}</section>
      <section class="card">
        <form class="inline" method="get" action="${ADMIN}/nguoi-dung">
          <input type="search" name="q" value="${q}" placeholder="Tìm email hoặc tên" aria-label="Tìm">
          <select name="role" aria-label="Quyền"><option value="">Mọi quyền</option><option value="admin" ${role === 'admin' ? html`selected` : ''}>admin</option><option value="user" ${role === 'user' ? html`selected` : ''}>user</option></select>
          <select name="status" aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="active" ${status === 'active' ? html`selected` : ''}>Hoạt động</option><option value="disabled" ${status === 'disabled' ? html`selected` : ''}>Đã khoá</option></select>
          <button type="submit">Lọc</button>
        </form>
        <p class="muted small">${num(total)} tài khoản</p>
        ${
          rows.length
            ? html`<div class="scroll"><table><thead><tr><th>#</th><th>Email</th><th>Tên</th><th>Cách đăng ký</th><th></th><th>Tạo lúc</th><th>Đăng nhập gần nhất</th></tr></thead><tbody>${rows.map(
                (r) => html`<tr><td class="n">${r.id}</td><td class="wrap"><a href="${ADMIN}/nguoi-dung/${r.id}">${r.email}</a> ${r.email_verified ? html`<span class="ok small">✓</span>` : html`<span class="warn small">chưa xác nhận</span>`}</td>
                  <td class="wrap">${r.name}</td><td>${r.signup_method}${r.google_sub && r.signup_method !== 'google' ? ' + google' : ''}</td><td>${roleBadge(r)}</td><td>${dt(r.created_at)}</td><td>${ago(r.last_login_at)}</td></tr>`,
              )}</tbody></table></div>`
            : html`<p class="muted">Không có tài khoản nào.</p>`
        }
        ${pages > 1 ? html`<div class="pager">${p > 1 ? html`<a class="btn secondary" href="${ADMIN}/nguoi-dung${qs(p - 1)}">← Trước</a>` : ''}<span class="muted">Trang ${p}/${pages}</span>${p < pages ? html`<a class="btn secondary" href="${ADMIN}/nguoi-dung${qs(p + 1)}">Sau →</a>` : ''}</div>` : ''}
      </section></div>`;
    return render(c, 'Người dùng', '/nguoi-dung', body);
  });

  const getUser = (id: string) =>
    /^\d{1,12}$/.test(id) ? (db.prepare('SELECT * FROM users WHERE id = ?').get(Number(id)) as UserRow | undefined) : undefined;
  const activeAdmins = () =>
    (db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active'").get() as { n: number }).n;
  const isLastAdmin = (u: UserRow) => u.role === 'admin' && u.status === 'active' && activeAdmins() <= 1;

  app.get('/nguoi-dung/:id', (c) => {
    const u = getUser(c.req.param('id'));
    if (!u) return render(c, 'Không tìm thấy', '/nguoi-dung', html`<p>Không có người dùng này. <a href="${ADMIN}/nguoi-dung">Danh sách</a></p>`);
    const sessions = db
      .prepare('SELECT created_at, last_seen_at, ua FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY last_seen_at DESC')
      .all(u.id, now()) as { created_at: number; last_seen_at: number; ua: string }[];
    const data = db.prepare('SELECT favorites, recent, updated_at FROM user_data WHERE user_id = ?').get(u.id) as
      | { favorites: string; recent: string; updated_at: number }
      | undefined;
    const list = (s: string | undefined) => {
      try {
        const v: unknown = JSON.parse(s ?? '[]');
        return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
      } catch {
        return [];
      }
    };
    const logs = db
      .prepare('SELECT ts, action, detail, actor_id FROM audit_log WHERE target = ? ORDER BY ts DESC LIMIT 30')
      .all(`#${u.id}`) as { ts: number; action: string; detail: string; actor_id: number | null }[];
    const base = `${ADMIN}/nguoi-dung/${u.id}`;
    const cs = csrfInput(c);
    const body = html`
      <p><a href="${ADMIN}/nguoi-dung">← Danh sách người dùng</a></p>
      <div class="grid g2">
        <section class="card"><h2>${u.email} ${roleBadge(u)}</h2>
          <dl class="kv">
            <dt>Mã số</dt><dd>#${u.id}</dd>
            <dt>Tên</dt><dd>${u.name || '—'}</dd>
            <dt>Email</dt><dd>${u.email_verified ? html`<span class="ok">đã xác nhận</span>` : html`<span class="warn">chưa xác nhận</span>`}</dd>
            <dt>Đăng ký bằng</dt><dd>${u.signup_method}${u.google_sub ? ' · đã liên kết Google' : ''}${u.password_hash ? ' · có mật khẩu' : ' · không có mật khẩu'}</dd>
            <dt>Ngôn ngữ</dt><dd>${u.locale}</dd>
            <dt>Tạo lúc</dt><dd>${dt(u.created_at)}</dd>
            <dt>Đăng nhập gần nhất</dt><dd>${dt(u.last_login_at)} (${ago(u.last_login_at)})</dd>
            <dt>Đồng ý điều khoản</dt><dd>bản ${u.consent_version} lúc ${dt(u.consent_at)}</dd>
            <dt>Yêu thích</dt><dd>${list(data?.favorites).map(toolName).join(', ') || '—'}</dd>
            <dt>Dùng gần đây</dt><dd>${list(data?.recent).map(toolName).join(', ') || '—'}</dd>
          </dl>
        </section>
        <section class="card"><h2>Thao tác</h2>
          <div class="form-stack">
          <form class="inline" method="post" action="${base}/role">${cs}<label>Quyền <select name="role"><option value="user" ${u.role === 'user' ? html`selected` : ''}>user</option><option value="admin" ${u.role === 'admin' ? html`selected` : ''}>admin</option></select></label><button class="secondary">Lưu</button></form>
          <form class="inline" method="post" action="${base}/plan">${cs}<label>Gói <select name="plan"><option value="free" ${u.plan === 'free' ? html`selected` : ''}>Miễn phí</option><option value="pro" ${u.plan === 'pro' ? html`selected` : ''}>Pro</option></select></label><button class="secondary">Lưu</button></form>
          <form class="inline" method="post" action="${base}/status">${cs}<label>Trạng thái <select name="status"><option value="active" ${u.status === 'active' ? html`selected` : ''}>Hoạt động</option><option value="disabled" ${u.status === 'disabled' ? html`selected` : ''}>Khoá (đăng xuất ngay)</option></select></label><button class="secondary">Lưu</button></form>
          <form class="inline" method="post" action="${base}/logout">${cs}<button class="secondary">Đăng xuất mọi thiết bị (${sessions.length})</button></form>
          ${u.email_verified ? '' : html`<form class="inline" method="post" action="${base}/verify">${cs}<button class="secondary">Gửi lại email xác nhận</button></form>`}
          </div>
          <hr>
          <form class="inline" method="post" action="${base}/delete">${cs}<input type="email" name="confirm" placeholder="Gõ lại email để xoá" aria-label="Xác nhận email" required><button class="danger">Xoá vĩnh viễn</button></form>
          <p class="muted small">Xoá: mất tài khoản, phiên, dữ liệu đồng bộ, thư trong hộp thư chờ. Không thể hoàn tác.</p>
        </section>
        <section class="card"><h2>Phiên đăng nhập còn hạn</h2>${
          sessions.length
            ? html`<table><tbody>${sessions.map((s) => html`<tr><td>${uaSummary(s.ua)}</td><td>tạo ${dt(s.created_at)}</td><td>${ago(s.last_seen_at)}</td></tr>`)}</tbody></table>`
            : html`<p class="muted">Không có.</p>`
        }</section>
        <section class="card"><h2>Nhật ký liên quan</h2>${
          logs.length
            ? html`<table><tbody>${logs.map((l) => html`<tr><td>${dt(l.ts)}</td><td>${l.action}</td><td class="muted">${l.detail}${l.actor_id && l.actor_id !== u.id ? ` (bởi #${l.actor_id})` : ''}</td></tr>`)}</tbody></table>`
            : html`<p class="muted">Không có.</p>`
        }</section>
      </div>`;
    return render(c, `Người dùng #${u.id}`, '/nguoi-dung', body);
  });

  const back = (c: Ctx, id: number, key: string, ok = true) => c.redirect(`${ADMIN}/nguoi-dung/${id}?${ok ? 'ok' : 'err'}=${key}`, 303);

  app.post('/nguoi-dung/:id/:action', async (c) => {
    const u = getUser(c.req.param('id'));
    if (!u) return c.redirect(`${ADMIN}/nguoi-dung`, 303);
    const actor = me(c).user.id;
    const f = form(c);
    const action = c.req.param('action');
    switch (action) {
      case 'role': {
        const v = f.role;
        if (v !== 'admin' && v !== 'user') return back(c, u.id, 'bad', false);
        if (v === 'user' && isLastAdmin(u)) return back(c, u.id, 'last_admin', false);
        db.prepare('UPDATE users SET role = ? WHERE id = ?').run(v, u.id);
        audit(db, actor, 'admin.set_role', `#${u.id}`, v);
        return back(c, u.id, 'role');
      }
      case 'plan': {
        const v = f.plan;
        if (v !== 'free' && v !== 'pro') return back(c, u.id, 'bad', false);
        db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(v, u.id);
        audit(db, actor, 'admin.set_plan', `#${u.id}`, v);
        return back(c, u.id, 'plan');
      }
      case 'status': {
        const v = f.status;
        if (v !== 'active' && v !== 'disabled') return back(c, u.id, 'bad', false);
        if (v === 'disabled' && isLastAdmin(u)) return back(c, u.id, 'last_admin', false);
        db.prepare('UPDATE users SET status = ? WHERE id = ?').run(v, u.id);
        if (v === 'disabled') destroyUserSessions(db, u.id);
        audit(db, actor, 'admin.set_status', `#${u.id}`, v);
        return back(c, u.id, 'status');
      }
      case 'logout':
        destroyUserSessions(db, u.id);
        audit(db, actor, 'admin.logout_user', `#${u.id}`);
        return back(c, u.id, 'logout');
      case 'verify':
        if (u.email_verified) return back(c, u.id, 'already_verified', false);
        if (!verifyRl.take(String(u.id))) return back(c, u.id, 'verify_limited', false);
        await sendVerifyEmail(deps, u);
        audit(db, actor, 'admin.resend_verify', `#${u.id}`);
        return back(c, u.id, 'verify');
      case 'delete': {
        if (typeof f.confirm !== 'string' || f.confirm.trim().toLowerCase() !== u.email.toLowerCase()) return back(c, u.id, 'confirm', false);
        if (isLastAdmin(u)) return back(c, u.id, 'last_admin', false);
        db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
        db.prepare('DELETE FROM email_outbox WHERE to_addr = ?').run(u.email);
        audit(db, actor, 'admin.delete_user', `#${u.id}`);
        return c.redirect(`${ADMIN}/nguoi-dung?ok=deleted`, 303);
      }
      default:
        return c.redirect(`${ADMIN}/nguoi-dung/${u.id}`, 303);
    }
  });

  // ───────────── Lỗi phía trình duyệt ─────────────
  app.get('/loi', (c) => {
    const days = parseRange(c.req.query('days'), 7);
    const groups = errorGroups(db, days);
    const recent = recentErrors(db, 50);
    const at = Date.now();
    const e24 = countBetween(db, 'error', at - 86_400_000, at);
    const e24p = countBetween(db, 'error', at - 2 * 86_400_000, at - 86_400_000);
    const e7 = countBetween(db, 'error', at - 7 * 86_400_000, at);
    const daily = dailyCounts(db, 14, at);
    const affected = groups.reduce((a, g) => a + g.visitors, 0);
    const body = html`<div class="kpis">
        ${kpi('Lỗi 24 giờ', num(e24), html`${delta(e24, e24p, true)} so với 24 giờ trước`)}
        ${kpi('Lỗi 7 ngày', num(e7))}
        ${kpi('Nhóm lỗi', num(groups.length), 'trong khoảng đang xem')}
        ${kpi('Lượt khách gặp lỗi', num(affected), 'cộng theo nhóm lỗi')}
        <div class="card kpi"><div class="l">14 ngày qua</div>${sparkline(daily.map((d) => d.err), true)}<div class="s">số lỗi mỗi ngày</div></div>
      </div>
      ${rangeTabs('/loi', days)}
      <div class="stack"><section class="card"><h2>Nhóm lỗi</h2>${
        groups.length
          ? html`<div class="scroll"><table><thead><tr><th>Lỗi</th><th>Công cụ</th><th class="n">Số lần</th><th class="n">Khách</th><th>Gần nhất</th></tr></thead><tbody>${groups.map(
              (g) => html`<tr><td class="wrap"><code>${g.detail || '(trống)'}</code><div class="muted small">${g.path} · ${g.browser}</div></td><td>${g.tool ? toolName(g.tool) : '—'}</td><td class="n">${num(g.n)}</td><td class="n">${num(g.visitors)}</td><td>${ago(g.last)}</td></tr>`,
            )}</tbody></table></div>`
          : html`<p class="ok">Không có lỗi nào trong khoảng này.</p>`
      }</section>
      <section class="card"><h2>50 lỗi gần nhất</h2>${
        recent.length
          ? html`<div class="scroll"><table><tbody>${recent.map(
              (e) => html`<tr><td>${dt(e.ts)}</td><td class="wrap"><code>${e.detail}</code></td><td>${e.path}</td><td>${e.browser} · ${e.os} · ${e.device}</td></tr>`,
            )}</tbody></table></div>`
          : html`<p class="muted">Chưa có.</p>`
      }
      <p class="muted small">Lỗi JavaScript chưa xử lý và lỗi tải công cụ gửi từ trình duyệt; thông báo lỗi đã bị lược bỏ phần trong ngoặc kép để không chứa nội dung người dùng.</p></section></div>`;
    return render(c, 'Lỗi phía trình duyệt', '/loi', body);
  });

  // ───────────── Hệ thống ─────────────
  app.get('/he-thong', async (c) => {
    const k = trafficKpis(db);
    const checks = await healthChecks(cfg, { startedAt: STARTED, errors24h: k.errors24h });
    const overall = worst(checks);
    const safe = <T>(fn: () => T, d: T): T => {
      try {
        return fn();
      } catch {
        return d;
      }
    };
    const dbSize = ['', '-wal', '-shm'].reduce((a, s) => a + safe(() => statSync(cfg.dbPath + s).size, 0), 0);
    const apiVersion = safe(() => readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim(), 'dev');
    const bks = backups(cfg.dbPath).slice(0, 5);
    const counts = (['users', 'sessions', 'events', 'audit_log', 'email_outbox'] as const).map((t) => ({
      t,
      n: (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n,
    }));
    const la = loadavg();
    const mem = memory();
    const rss = process.memoryUsage().rss;
    const label = { ok: 'Mọi thứ ổn định', warn: 'Có mục cần chú ý', crit: 'Có sự cố cần xử lý', off: '' }[overall];
    const body = html`<div class="health">${checks.map(
        (x) => html`<div class="hc ${x.level}"><span class="dot ${x.level}"></span><div><div class="k">${x.label}</div><div class="val">${x.value}</div><div class="h">${x.hint}</div></div></div>`,
      )}</div>
      <div class="grid g2">
        <section class="card"><h2>Tài nguyên</h2><dl class="kv">
          <dt>Tải CPU (1/5/15 phút)</dt><dd>${la.map((x) => x.toFixed(2)).join(' / ')} · ${cpus().length} vCPU</dd>
          <dt>RAM máy chủ</dt><dd>${mem.pct}% · ${bytes(mem.used)} / ${bytes(mem.total)}</dd>
          <dt>RAM của API</dt><dd>${bytes(rss)}</dd>
          <dt>Máy chủ</dt><dd>${hostname()} · chạy ${num(Math.floor(uptime() / 86400))} ngày</dd>
          <dt>API khởi động</dt><dd>${dt(STARTED)} (${ago(STARTED)})</dd>
        </dl></section>
        <section class="card"><h2>Phiên bản</h2><dl class="kv">
          <dt>Web (release)</dt><dd>${webRelease(cfg.webRoot) ?? '(không đọc được)'}</dd>
          <dt>API</dt><dd>${apiVersion}</dd>
          <dt>Node.js</dt><dd>${process.version}</dd>
          <dt>Địa chỉ site</dt><dd>${cfg.publicBaseUrl}</dd>
        </dl></section>
        <section class="card"><h2>Cấu hình API</h2><dl class="kv">
          <dt>Đăng nhập Google</dt><dd>${cfg.google ? html`<span class="ok">bật</span>` : html`<span class="warn">tắt</span> — cần tên miền + HTTPS, điền GOOGLE_CLIENT_ID/SECRET`}</dd>
          <dt>Gửi email (SMTP)</dt><dd>${
            cfg.smtp
              ? html`<span class="ok">bật</span> — ${cfg.smtpLabel}`
              : cfg.smtpProblem
                ? html`<span class="warn">tắt</span> — ${cfg.smtpLabel}: ${cfg.smtpProblem}`
                : html`<span class="warn">tắt</span> — email chỉ nằm trong Hộp thư`
          }</dd>
          <dt>Người gửi</dt><dd>${cfg.mailFrom}${cfg.mailReplyTo ? html` · trả lời tới ${cfg.mailReplyTo}` : ''}</dd>
          <dt>Cookie Secure</dt><dd>${cfg.cookieSecure ? html`<span class="ok">bật (HTTPS)</span>` : html`<span class="warn">tắt (HTTP)</span>`}</dd>
          <dt>Tôn trọng DNT/GPC</dt><dd>${cfg.respectDnt ? 'có' : 'không'}</dd>
          <dt>Giữ thống kê</dt><dd>${cfg.analyticsRetentionDays} ngày</dd>
          <dt>Giới hạn IP quản trị</dt><dd>${allowIps.length ? allowIps.join(', ') : 'không'}</dd>
        </dl>
        <hr>
        <form method="post" action="${ADMIN}/he-thong/thu-mail">${csrfInput(c)}<button class="secondary">${icon('mail')}Gửi thư thử tới ${me(c).user.email}</button></form>
        </section>
        <section class="card"><h2>Cơ sở dữ liệu</h2><dl class="kv">
          <dt>Dung lượng</dt><dd>${bytes(dbSize)}</dd>
          ${counts.map((x) => html`<dt>${x.t}</dt><dd>${num(x.n)} dòng</dd>`)}
        </dl></section>
        <section class="card"><h2>Bản sao lưu gần nhất</h2>${
          bks.length
            ? html`<div class="scroll"><table><thead><tr><th>Tệp</th><th>Lúc</th><th class="n">Dung lượng</th></tr></thead><tbody>${bks.map((b) => html`<tr><td class="wrap">${b.f}</td><td>${ago(b.mtime)}</td><td class="n">${bytes(b.size)}</td></tr>`)}</tbody></table></div>`
            : html`<p class="muted">Chưa có (tạo tự động mỗi lần cập nhật API).</p>`
        }<p class="note">Bản sao lưu nằm trên chính máy chủ. Nên tải định kỳ về máy khác.</p></section>
      </div>`;
    return render(c, 'Hệ thống', '/he-thong', body, {
      sub: html`Kiểm tra lúc ${clock(Date.now())}`,
      actions: html`<span class="pill ${overall}"><span class="dot ${overall}"></span>${label}</span><a class="btn secondary sm" href="${ADMIN}/he-thong">${icon('refresh')}Kiểm tra lại</a>`,
    });
  });

  app.post('/he-thong/thu-mail', async (c) => {
    const who = me(c).user;
    const m = mailText.test(new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }));
    const r = (await deps.mailer.send(who.email, m.subject, m.body)) ?? { status: 'logged' as const };
    audit(db, who.id, 'admin.test_mail', who.email, r.status);
    const key = `mail_${r.status}`;
    return c.redirect(`${ADMIN}/he-thong?${r.status === 'sent' ? 'ok' : 'err'}=${key}`, 303);
  });

  // ───────────── Nhật ký ─────────────
  app.get('/nhat-ky', (c) => {
    const action = /^[a-z_.]{1,40}$/.test(c.req.query('action') ?? '') ? c.req.query('action')! : '';
    const p = pageParam(c.req.query('page'));
    const w = action ? 'WHERE a.action = ?' : '';
    const args = action ? [action] : [];
    const rows = db
      .prepare(
        `SELECT a.ts, a.action, a.target, a.detail, a.actor_id, u.email AS actor FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id
         ${w} ORDER BY a.ts DESC LIMIT ? OFFSET ?`,
      )
      .all(...args, PAGE_SIZE + 1, (p - 1) * PAGE_SIZE) as { ts: number; action: string; target: string; detail: string; actor_id: number | null; actor: string | null }[];
    const actions = db.prepare('SELECT action, COUNT(*) AS n FROM audit_log GROUP BY action ORDER BY n DESC').all() as { action: string; n: number }[];
    const more = rows.length > PAGE_SIZE;
    const body = html`<nav class="tabs"><a href="${ADMIN}/nhat-ky" aria-current="${action ? 'false' : 'true'}">Tất cả</a>${actions.map(
      (a) => html`<a href="${ADMIN}/nhat-ky?action=${a.action}" aria-current="${a.action === action ? 'true' : 'false'}">${a.action} (${num(a.n)})</a>`,
    )}</nav>
      <section class="card">${
        rows.length
          ? html`<div class="scroll"><table><thead><tr><th>Thời điểm</th><th>Hành động</th><th>Đối tượng</th><th>Chi tiết</th><th>Người thực hiện</th></tr></thead><tbody>${rows
              .slice(0, PAGE_SIZE)
              .map((r) => {
                const id = /^#(\d+)$/.exec(r.target)?.[1];
                return html`<tr><td>${dt(r.ts)}</td><td>${r.action}</td><td>${id ? html`<a href="${ADMIN}/nguoi-dung/${id}">${r.target}</a>` : r.target}</td><td class="wrap">${r.detail}</td><td>${r.actor ?? (r.actor_id ? `#${r.actor_id}` : '—')}</td></tr>`;
              })}</tbody></table></div>`
          : html`<p class="muted">Chưa có.</p>`
      }
      <div class="pager">${p > 1 ? html`<a class="btn secondary" href="${ADMIN}/nhat-ky?action=${action}&page=${p - 1}">← Mới hơn</a>` : ''}${more ? html`<a class="btn secondary" href="${ADMIN}/nhat-ky?action=${action}&page=${p + 1}">Cũ hơn →</a>` : ''}</div>
      <p class="muted small">Giữ 12 tháng. "login.failed" = sai mật khẩu với email có tồn tại.</p></section>`;
    return render(c, 'Nhật ký bảo mật', '/nhat-ky', body);
  });

  // ───────────── Hộp thư (email đã gửi / chờ) ─────────────
  app.get('/hop-thu', (c) => {
    const rows = db.prepare('SELECT id, ts, to_addr, subject, status, error FROM email_outbox ORDER BY ts DESC LIMIT 100').all() as {
      id: number;
      ts: number;
      to_addr: string;
      subject: string;
      status: string;
      error: string;
    }[];
    const st: Record<string, SafeHtml> = {
      sent: html`<span class="ok">đã gửi</span>`,
      failed: html`<span class="err">lỗi</span>`,
      queued: html`<span class="warn">đang gửi</span>`,
      logged: html`<span class="muted">chỉ lưu (chưa có SMTP)</span>`,
    };
    const body = html`${cfg.smtp ? '' : html`<p class="flash e">Chưa cấu hình SMTP: email KHÔNG được gửi đi, chỉ lưu ở đây. Có thể mở thư để lấy link giúp người dùng (cẩn thận: link đặt lại mật khẩu cho phép đổi mật khẩu tài khoản đó).</p>`}
      <section class="card">${
        rows.length
          ? html`<div class="scroll"><table><thead><tr><th>Thời điểm</th><th>Tới</th><th>Tiêu đề</th><th>Trạng thái</th></tr></thead><tbody>${rows.map(
              (r) => html`<tr><td>${dt(r.ts)}</td><td>${r.to_addr}</td><td><a href="${ADMIN}/hop-thu/${r.id}">${r.subject}</a></td><td>${st[r.status] ?? r.status}${r.error ? html`<div class="err small">${r.error}</div>` : ''}</td></tr>`,
            )}</tbody></table></div>`
          : html`<p class="muted">Chưa có thư nào.</p>`
      }<p class="muted small">Giữ 90 ngày.</p></section>`;
    return render(c, 'Hộp thư', '/hop-thu', body);
  });

  app.get('/hop-thu/:id', (c) => {
    const id = c.req.param('id');
    const r = /^\d{1,12}$/.test(id)
      ? (db.prepare('SELECT * FROM email_outbox WHERE id = ?').get(Number(id)) as
          | { ts: number; to_addr: string; subject: string; body: string; status: string; error: string }
          | undefined)
      : undefined;
    if (!r) return render(c, 'Không tìm thấy thư', '/hop-thu', html`<p><a href="${ADMIN}/hop-thu">← Hộp thư</a></p>`);
    audit(db, me(c).user.id, 'admin.view_mail', `mail:${id}`);
    const body = html`<p><a href="${ADMIN}/hop-thu">← Hộp thư</a></p>
      <section class="card"><dl class="kv"><dt>Tới</dt><dd>${r.to_addr}</dd><dt>Lúc</dt><dd>${dt(r.ts)}</dd><dt>Trạng thái</dt><dd>${r.status} ${r.error}</dd></dl>
      <h2>${r.subject}</h2><pre>${r.body}</pre></section>`;
    return render(c, 'Thư', '/hop-thu', body);
  });

  return app;
}

export { ADMIN_PATH };
