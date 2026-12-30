import { describe, expect, it } from 'vitest';
import { escapeHtml, html, raw } from '../src/admin/html.ts';
import { BASE, setup } from './helpers.ts';

async function adminSetup() {
  const t = setup();
  const admin = await t.register('admin@example.com');
  t.db.prepare("UPDATE users SET role = 'admin' WHERE email = 'admin@example.com'").run();
  const user = await t.register('<b>x</b>@example.com'.replace(/[<>/]/g, ''), 'mat-khau-dai-123');
  t.db.prepare("UPDATE users SET name = '<script>alert(1)</script>' WHERE id = 2").run();
  const csrf = async () => {
    const page = await t.app.request('/quan-tri/nguoi-dung/2', { headers: { cookie: admin.cookie } });
    return /name="csrf" value="([A-Za-z0-9_-]+)"/.exec(await page.text())?.[1] ?? '';
  };
  const post = (path: string, form: Record<string, string>, cookie = admin.cookie) =>
    t.call('POST', path, { cookie, body: new URLSearchParams(form).toString(), headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  return { t, admin, user, csrf, post };
}

describe('html template', () => {
  it('escape giá trị, giữ SafeHtml', () => {
    expect(html`<p>${'<img onerror=x>'}</p>`.value).toBe('<p>&lt;img onerror=x&gt;</p>');
    expect(html`<a title="${'"x"'}">${[html`<b>1</b>`, '<i>']}</a>`.value).toBe('<a title="&quot;x&quot;"><b>1</b>&lt;i&gt;</a>');
    expect(html`${raw('<br>')}${null}${undefined}${false}${0}`.value).toBe('<br>0');
    expect(escapeHtml(`&'`)).toBe('&amp;&#39;');
  });
});

describe('trang quản trị', () => {
  it('chưa đăng nhập → chuyển tới trang đăng nhập; người thường → 403', async () => {
    const { t, user } = await adminSetup();
    const r = await t.app.request('/quan-tri/he-thong');
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('/dang-nhap?return=%2Fquan-tri%2Fhe-thong');
    const f = await t.app.request('/quan-tri', { headers: { cookie: user.cookie } });
    expect(f.status).toBe(403);
    expect(f.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  });

  it('mọi trang mở được, không có script, dữ liệu người dùng được escape', async () => {
    const { t, admin } = await adminSetup();
    await t.call('POST', '/api/e', { body: JSON.stringify({ t: 'pageview', p: '/nen-anh', tool: 'compress-image' }), headers: { 'content-type': 'text/plain' } });
    await t.call('POST', '/api/e', { body: JSON.stringify({ t: 'error', p: '/nen-anh', tool: 'compress-image', d: 'TypeError: <x>' }), headers: { 'content-type': 'text/plain' } });
    for (const p of ['/quan-tri', '/quan-tri?days=30', '/quan-tri/cong-cu', '/quan-tri/nguoi-dung', '/quan-tri/nguoi-dung?q=%25&role=user', '/quan-tri/nguoi-dung/2', '/quan-tri/loi', '/quan-tri/he-thong', '/quan-tri/nhat-ky', '/quan-tri/hop-thu', '/quan-tri/hop-thu/1', '/quan-tri/theo-ngay', '/quan-tri/theo-ngay?d=2000-01-01', '/quan-tri/theo-ngay?d=<x>', '/quan-tri/theo-ngay?d=2026-02-31', '/quan-tri/theo-ngay?r=90d&step=1h', '/quan-tri/theo-ngay?from=%3Cx%3E&to=1']) {
      const r = await t.app.request(p, { headers: { cookie: admin.cookie } });
      const body = await r.text();
      expect(r.status, p).toBe(200);
      expect(body, p).not.toMatch(/<script|\sstyle="|\son[a-z]+="/i);
      expect(body, p).not.toContain('<script>alert(1)');
      expect(body, p).not.toContain('<x>');
    }
    const home = await (await t.app.request('/quan-tri', { headers: { cookie: admin.cookie } })).text();
    expect(home).toContain('Nén ảnh'); // tên công cụ lấy từ registry
    const css = await t.app.request('/quan-tri/admin.css', { headers: { cookie: admin.cookie } });
    expect(css.headers.get('content-type')).toMatch(/text\/css/);
  });

  it('thao tác cần token CSRF; đổi gói/quyền/khoá; chặn hạ quyền quản trị viên cuối cùng', async () => {
    const { t, user, csrf, post } = await adminSetup();
    expect((await post('/quan-tri/nguoi-dung/2/plan', { plan: 'pro' })).res.headers.get('location')).toBe('/quan-tri?err=csrf');
    const token = await csrf();
    expect((await post('/quan-tri/nguoi-dung/2/plan', { plan: 'pro', csrf: token })).status).toBe(303);
    expect(t.db.prepare('SELECT plan FROM users WHERE id = 2').get()).toEqual({ plan: 'pro' });
    await post('/quan-tri/nguoi-dung/2/status', { status: 'disabled', csrf: token });
    expect((await t.call('GET', '/api/auth/me', { cookie: user.cookie })).json.user).toBeNull();
    const last = await post('/quan-tri/nguoi-dung/1/role', { role: 'user', csrf: token });
    expect(last.res.headers.get('location')).toBe('/quan-tri/nguoi-dung/1?err=last_admin');
    const del = await post('/quan-tri/nguoi-dung/2/delete', { confirm: 'sai@example.com', csrf: token });
    expect(del.res.headers.get('location')).toContain('err=confirm');
    const ok = await post('/quan-tri/nguoi-dung/2/delete', { confirm: 'bxb@example.com', csrf: token });
    expect(ok.res.headers.get('location')).toBe('/quan-tri/nguoi-dung?ok=deleted');
    expect(t.db.prepare('SELECT COUNT(*) AS n FROM users').get()).toEqual({ n: 1 });
    const actions = (t.db.prepare("SELECT action FROM audit_log WHERE action LIKE 'admin.%'").all() as { action: string }[]).map((r) => r.action);
    expect(actions).toEqual(expect.arrayContaining(['admin.set_plan', 'admin.set_status', 'admin.delete_user']));
  });

  it('Hệ thống: nút gửi thư thử tới email quản trị viên, có ghi nhật ký', async () => {
    const { t, admin, csrf, post } = await adminSetup();
    const page = await (await t.app.request('/quan-tri/he-thong', { headers: { cookie: admin.cookie } })).text();
    expect(page).toContain('/quan-tri/he-thong/thu-mail');
    const r = await post('/quan-tri/he-thong/thu-mail', { csrf: await csrf() });
    expect(r.res.headers.get('location')).toBe('/quan-tri/he-thong?err=mail_logged');
    expect(t.mails.at(-1)).toMatchObject({ to: 'admin@example.com', subject: expect.stringContaining('thư thử') });
    expect(t.db.prepare("SELECT detail FROM audit_log WHERE action = 'admin.test_mail'").get()).toEqual({ detail: 'logged' });
  });

  it('form POST từ site khác bị chặn (Origin)', async () => {
    const { csrf, post } = await adminSetup();
    const token = await csrf();
    const r = await post('/quan-tri/nguoi-dung/2/plan', { plan: 'pro', csrf: token });
    expect(r.status).toBe(303);
    const { t, admin } = await adminSetup();
    const bad = await t.call('POST', '/quan-tri/nguoi-dung/2/plan', {
      cookie: admin.cookie,
      body: 'plan=pro',
      headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'http://evil.example.com' },
    });
    expect(bad.status).toBe(403);
  });
});

describe('quản trị trên host riêng (ADMIN_BASE_URL)', () => {
  const ADMIN_URL = 'https://admin.fk.test';
  const env = { PUBLIC_BASE_URL: 'https://fk.test', ADMIN_BASE_URL: ADMIN_URL };
  const req = (t: ReturnType<typeof setup>, path: string, init: RequestInit = {}) => t.app.request(`${ADMIN_URL}${path}`, init);
  const login = (t: ReturnType<typeof setup>, form: Record<string, string>, origin = ADMIN_URL) =>
    req(t, '/quan-tri/dang-nhap', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/x-www-form-urlencoded', 'x-real-ip': '192.0.2.1' },
      body: new URLSearchParams(form).toString(),
    });

  it('site chính → chuyển sang host quản trị; phiên của site không dùng được ở quản trị', async () => {
    const t = setup(env);
    const site = await t.register('admin@example.com');
    t.db.prepare("UPDATE users SET role = 'admin'").run();
    const r = await t.app.request('https://fk.test/quan-tri/nguoi-dung', { headers: { cookie: site.cookie } });
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe(`${ADMIN_URL}/quan-tri/nguoi-dung`);
    const a = await req(t, '/quan-tri', { headers: { cookie: site.cookie.replace('fk_sid', '__Host-fk_admin') } });
    expect(a.status).toBe(302);
    expect(a.headers.get('location')).toBe('/quan-tri/dang-nhap?return=%2Fquan-tri');
    const page = await req(t, '/quan-tri/dang-nhap');
    expect(page.status).toBe(200);
    expect(await page.text()).not.toMatch(/<script|\sstyle="/);
  });

  it('đăng nhập quản trị: cookie __Host- riêng, SameSite=Strict; người thường bị từ chối; đăng xuất', async () => {
    const t = setup(env);
    await t.register('admin@example.com');
    await t.register('user@example.com');
    t.db.prepare("UPDATE users SET role = 'admin' WHERE email = 'admin@example.com'").run();
    const bad = await login(t, { email: 'user@example.com', password: 'mat-khau-dai-123' });
    expect(bad.headers.get('location')).toMatch(/err=1/);
    expect(bad.headers.get('set-cookie')).toBeNull();
    expect((await login(t, { email: 'admin@example.com', password: 'mat-khau-dai-123' }, 'https://evil.example.com')).status).toBe(403);
    const ok = await login(t, { email: 'admin@example.com', password: 'mat-khau-dai-123', return: '/quan-tri/he-thong' });
    expect(ok.headers.get('location')).toBe('/quan-tri/he-thong');
    const sc = ok.headers.get('set-cookie') ?? '';
    expect(sc).toMatch(/^__Host-fk_admin=/);
    expect(sc).toMatch(/Secure/);
    expect(sc).toMatch(/SameSite=Strict/);
    expect(sc).toMatch(/Max-Age=43200/);
    const cookie = /__Host-fk_admin=[^;]+/.exec(sc)![0];
    const home = await req(t, '/quan-tri', { headers: { cookie } });
    expect(home.status).toBe(200);
    const text = await home.text();
    expect(text).toContain('https://fk.test/');
    // Cookie quản trị không phải phiên của site
    expect((await t.app.request('https://fk.test/api/auth/me', { headers: { cookie: cookie.replace('__Host-fk_admin', 'fk_sid') } })).status).toBe(200);
    expect(
      await (await t.app.request('https://fk.test/api/auth/me', { headers: { cookie: cookie.replace('__Host-fk_admin', 'fk_sid') } })).json(),
    ).toMatchObject({ user: null });
    const token = /name="csrf" value="([A-Za-z0-9_-]+)"/.exec(text)![1]!;
    const out = await req(t, '/quan-tri/dang-xuat', {
      method: 'POST',
      headers: { cookie, origin: ADMIN_URL, 'content-type': 'application/x-www-form-urlencoded' },
      body: `csrf=${token}`,
    });
    expect(out.headers.get('location')).toBe('/quan-tri/dang-nhap');
    expect((await req(t, '/quan-tri', { headers: { cookie } })).status).toBe(302);
  });
});

describe('hồi quy QA (backend) — quản trị', () => {
  it('BE-2: số trang quá lớn không gây lỗi 500', async () => {
    const { t, admin } = await adminSetup();
    for (const p of ['/quan-tri/nguoi-dung?page=99999999999999999999', '/quan-tri/nhat-ky?page=99999999999999999999']) {
      const r = await t.app.request(p, { headers: { cookie: admin.cookie } });
      expect(r.status, p).toBe(200);
    }
  });

  it('BE-6: đường dẫn "//host" cũ trong CSDL hiển thị dạng chữ, không thành link sang site khác', async () => {
    const { t, admin } = await adminSetup();
    const day = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    t.db.prepare("INSERT INTO events (ts, day, type, path, visitor) VALUES (?, ?, 'pageview', '//evil.example/x', 'v1')").run(Date.now(), day);
    t.db.prepare("INSERT INTO events (ts, day, type, path, visitor) VALUES (?, ?, 'pageview', '/nen-anh', 'v1')").run(Date.now(), day);
    const html = await (await t.app.request('/quan-tri', { headers: { cookie: admin.cookie } })).text();
    expect(html).not.toContain('href="//evil.example');
    expect(html).toContain('//evil.example/x');
    // Link trang trỏ về site chính (quản trị có thể chạy trên host riêng).
    expect(html).toContain(`<a href="${BASE}/nen-anh">`);
    expect(html).not.toContain(`href="${BASE}//evil.example`);
  });

  it('BE-9: "gửi lại email xác nhận" không gửi cho email đã xác nhận và có giới hạn', async () => {
    const { t, csrf, post } = await adminSetup();
    const token = await csrf();
    t.db.prepare('UPDATE users SET email_verified = 1 WHERE id = 2').run();
    const n0 = t.mails.length;
    const r = await post('/quan-tri/nguoi-dung/2/verify', { csrf: token });
    expect(r.res.headers.get('location')).toBe('/quan-tri/nguoi-dung/2?err=already_verified');
    expect(t.mails.length).toBe(n0);
    t.db.prepare('UPDATE users SET email_verified = 0 WHERE id = 2').run();
    const locs: (string | null)[] = [];
    for (let i = 0; i < 4; i++) locs.push((await post('/quan-tri/nguoi-dung/2/verify', { csrf: token })).res.headers.get('location'));
    expect(locs.slice(0, 3)).toEqual(Array(3).fill('/quan-tri/nguoi-dung/2?ok=verify'));
    expect(locs[3]).toBe('/quan-tri/nguoi-dung/2?err=verify_limited');
    expect(t.mails.length).toBe(n0 + 3);
  });
});

describe('hồi quy QA (backend) — host quản trị riêng', () => {
  const ADMIN_URL = 'https://admin.fk.test';
  const env = { PUBLIC_BASE_URL: 'https://fk.test', ADMIN_BASE_URL: ADMIN_URL };
  const login = (t: ReturnType<typeof setup>, form: Record<string, string>, ip: string, origin = ADMIN_URL) =>
    t.app.request(`${ADMIN_URL}/quan-tri/dang-nhap`, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/x-www-form-urlencoded', 'x-real-ip': ip },
      body: new URLSearchParams(form).toString(),
    });
  const adminEnv = async () => {
    const t = setup(env);
    await t.register('admin@example.com');
    t.db.prepare("UPDATE users SET role = 'admin'").run();
    return t;
  };

  it('BE-1: dò mật khẩu quản trị từ IP khác không khoá được quản trị viên; cùng IP thì bị chặn', async () => {
    const t = await adminEnv();
    for (let i = 0; i < 9; i++) await login(t, { email: 'admin@example.com', password: 'sai-' + i + '-xxxxx' }, `198.51.100.${i}`);
    const ok = await login(t, { email: 'admin@example.com', password: 'mat-khau-dai-123' }, '192.0.2.7');
    expect(ok.headers.get('location')).toBe('/quan-tri');
    expect(ok.headers.get('set-cookie')).toMatch(/^__Host-fk_admin=/);
    for (let i = 0; i < 8; i++) await login(t, { email: 'admin@example.com', password: 'sai-' + i + '-xxxxx' }, '198.51.100.200');
    const blocked = await login(t, { email: 'admin@example.com', password: 'mat-khau-dai-123' }, '198.51.100.200');
    expect(blocked.headers.get('set-cookie')).toBeNull();
  }, 30_000);

  it('BE-10: host quản trị không nhận form POST mang Origin của site chính', async () => {
    const t = await adminEnv();
    const r = await login(t, { email: 'admin@example.com', password: 'mat-khau-dai-123' }, '192.0.2.8', 'https://fk.test');
    expect(r.status).toBe(403);
    expect(r.headers.get('set-cookie')).toBeNull();
  });

  it('BE-4: phiên quản trị được gia hạn thì cookie __Host- cũng được gửi lại (12 giờ KHÔNG hoạt động)', async () => {
    const t = await adminEnv();
    const ok = await login(t, { email: 'admin@example.com', password: 'mat-khau-dai-123' }, '192.0.2.9');
    const cookie = /__Host-fk_admin=[^;]+/.exec(ok.headers.get('set-cookie')!)![0];
    t.db.prepare("UPDATE sessions SET last_seen_at = ? WHERE kind = 'admin'").run(Date.now() - 6 * 60 * 1000);
    const r = await t.app.request(`${ADMIN_URL}/quan-tri`, { headers: { cookie } });
    expect(r.status).toBe(200);
    const sc = r.headers.get('set-cookie') ?? '';
    expect(sc.startsWith(`${cookie};`)).toBe(true);
    expect(sc).toMatch(/Max-Age=43200/);
    expect(sc).toMatch(/SameSite=Strict/);
  });
});

describe('bảng điều khiển giám sát', () => {
  it('Tổng quan: trạng thái hệ thống, so sánh kỳ trước, hoạt động gần đây; tự làm mới bằng thẻ meta', async () => {
    const { t, admin } = await adminSetup();
    await t.call('POST', '/api/e', { body: JSON.stringify({ t: 'pageview', p: '/nen-anh', tool: 'compress-image' }), headers: { 'content-type': 'text/plain' } });
    const page = await (await t.app.request('/quan-tri', { headers: { cookie: admin.cookie } })).text();
    expect(page).toContain('Trạng thái hệ thống');
    expect(page).toContain('Hôm nay theo giờ');
    expect(page).toContain('so với hôm qua cùng giờ');
    expect(page).toContain('Đăng ký tài khoản mới'); // nhật ký: user.register
    expect(page).not.toContain('http-equiv="refresh"');
    const live = await (await t.app.request('/quan-tri?live=1', { headers: { cookie: admin.cookie } })).text();
    expect(live).toContain('<meta http-equiv="refresh" content="60">');
    expect(live).not.toMatch(/<script|\sstyle="/i);
  });

  it('menu hiện số lỗi 24 giờ', async () => {
    const { t, admin } = await adminSetup();
    for (const d of ['TypeError: a', 'TypeError: b', 'TypeError: c'])
      await t.call('POST', '/api/e', { body: JSON.stringify({ t: 'error', p: '/nen-anh', tool: 'compress-image', d }), headers: { 'content-type': 'text/plain' } });
    const n = (t.db.prepare("SELECT COUNT(*) AS n FROM events WHERE type = 'error'").get() as { n: number }).n;
    expect(n).toBeGreaterThan(0);
    const page = await (await t.app.request('/quan-tri/nguoi-dung', { headers: { cookie: admin.cookie } })).text();
    expect(page).toContain(`<span class="cnt">${n}</span>`);
  });
});

describe('trang theo dõi', () => {
  it('xem một ngày, khoảng nhiều ngày có bảng từng ngày, tham số sai về Hôm nay', async () => {
    const { t, admin } = await adminSetup();
    const vn = (ms: number) => new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);
    const today = vn(Date.now());
    const yesterday = vn(Date.now() - 86_400_000);
    const ins = t.db.prepare("INSERT INTO events (ts, day, type, path, visitor, tool) VALUES (?, ?, 'pageview', '/nen-anh', ?, 'compress-image')");
    for (let i = 0; i < 5; i++) ins.run(Date.parse(`${yesterday}T09:00:00+07:00`), yesterday, `v${i}`);
    ins.run(Date.now(), today, 'v9');
    const get = async (q: string) => (await t.app.request(`/quan-tri/theo-ngay${q}`, { headers: { cookie: admin.cookie } })).text();
    const y = await get(`?d=${yesterday}`);
    expect(y).toContain('class="stats"');
    expect(y).toMatch(/<div class="sl">Lượt xem<\/div><div class="sv">5<\/div>/);
    expect(y).toContain('class="tsc"');
    expect(y).toContain('class="hv"');
    const w = await get('?r=7d');
    expect(w).toContain('Từng ngày');
    expect(w).toContain(`from=${yesterday}T00%3A00&amp;to=${today}T00%3A00`);
    expect(w).toMatch(/<div class="sl">Lượt xem<\/div><div class="sv">6<\/div>/);
    const bad = await get('?d=2099-01-01');
    expect(bad).toMatch(/<div class="sl">Lượt xem<\/div><div class="sv">1<\/div>/);
    expect(bad).toContain('Khoảng thời gian không hợp lệ');
    const custom = await get(`?from=${encodeURIComponent('01/01/2020 00:00')}&to=x`);
    expect(custom).toContain('Khoảng thời gian không hợp lệ');
    const rf = await get('?r=6h&rf=60&step=15m&cmp=0');
    expect(rf).toContain('<meta http-equiv="refresh" content="60">');
    expect(rf).not.toContain('t-m dash');
    expect(rf).toContain('gộp theo 15 phút');
  });
});
