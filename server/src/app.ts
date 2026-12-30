/** Ứng dụng API (Hono). main.ts chạy nó; test gọi trực tiếp app.request(). */
import { Hono } from 'hono';
import { fail, type AppEnv, type Deps } from './http.ts';
import { COOKIE, readSession, sessionToken, setSessionCookie } from './lib/session.ts';
import { authRoutes } from './routes/auth.ts';
import { collectRoutes } from './routes/collect.ts';
import { googleRoutes } from './routes/google.ts';
import { meRoutes } from './routes/me.ts';
import { adminRoutes } from './admin/routes.ts';
import { ADMIN } from './admin/layout.ts';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

export function createApp(deps: Deps) {
  const { db, cfg } = deps;
  const origin = cfg.publicBaseUrl;
  const app = new Hono<AppEnv>();

  app.use('*', async (c, next) => {
    // API chỉ nghe 127.0.0.1 sau nginx → tin X-Real-IP do nginx đặt.
    c.set('ip', (c.req.header('x-real-ip') ?? '').slice(0, 64) || '0.0.0.0');
    c.set('ua', (c.req.header('user-agent') ?? '').slice(0, 400));
    c.set('session', null);
    await next();
    c.header('Cache-Control', 'no-store');
  });

  // Chống CSRF: request thay đổi dữ liệu phải đến từ chính site (Origin khớp PUBLIC_BASE_URL).
  // Cookie phiên SameSite=Lax là lớp bảo vệ thứ hai. /api/e (beacon thống kê) cho phép thiếu Origin.
  app.use('*', async (c, next) => {
    if (!SAFE.has(c.req.method)) {
      const o = c.req.header('origin');
      const sfs = c.req.header('sec-fetch-site');
      const isBeacon = c.req.path === '/api/e';
      // Trang quản trị trên host riêng: form POST mang Origin của host quản trị.
      const isAdmin = c.req.path === ADMIN || c.req.path.startsWith(`${ADMIN}/`);
      // Có host quản trị riêng → đường dẫn quản trị CHỈ nhận Origin của host đó (không nhận Origin của site chính).
      const okOrigin = isAdmin && cfg.adminBaseUrl !== null ? o === cfg.adminBaseUrl : o === origin;
      if ((o !== undefined || !isBeacon) && !okOrigin) return fail(c, 403, 'BAD_ORIGIN');
      if (sfs && sfs !== 'same-origin') return fail(c, 403, 'BAD_ORIGIN');
    }
    await next();
  });

  app.use('*', async (c, next) => {
    if (c.req.path === '/api/e' || c.req.path === '/api/health') return next();
    // Host quản trị riêng: trang quản trị tự đọc phiên quản trị (cookie riêng), không dùng phiên của site.
    if (cfg.adminBaseUrl && (c.req.path === ADMIN || c.req.path.startsWith(`${ADMIN}/`))) return next();
    const token = sessionToken(c);
    const s = readSession(db, token);
    c.set('session', s);
    await next();
    // Phiên vừa được gia hạn trên server → gia hạn cả cookie, nếu không trình duyệt vẫn xoá cookie
    // 30 ngày sau lần đăng nhập dù người dùng hoạt động liên tục. Bỏ qua khi route đã tự đặt/xoá cookie phiên.
    if (s?.renewed && token && !(c.res.headers.get('set-cookie') ?? '').includes(`${COOKIE}=`)) {
      setSessionCookie(c, token, cfg.cookieSecure);
    }
  });

  const auth = authRoutes(deps);
  const collect = collectRoutes(deps);
  app.get('/api/health', (c) => c.json({ ok: true }));
  app.route('/api/auth', auth.app);
  app.route('/api/auth/google', googleRoutes(deps));
  app.route('/api/me', meRoutes(deps));
  app.route('/api/e', collect.app);
  app.route(ADMIN, adminRoutes(deps));

  app.notFound((c) => fail(c, 404, 'NOT_FOUND'));
  // (Trang quản trị /quan-tri: HTML; còn lại JSON.)
  app.onError((e, c) => {
    deps.log(`[api] ${c.req.method} ${c.req.path}: ${e instanceof Error ? (e.stack ?? e.message) : String(e)}`);
    return fail(c, 500, 'SERVER_ERROR');
  });

  const limiters: { sweep(): void }[] = [...Object.values(auth.limiters), collect.limiter];
  return { app, sweepLimiters: () => limiters.forEach((l) => l.sweep()) };
}
