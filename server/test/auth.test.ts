import { describe, expect, it } from 'vitest';
import { BASE, setup } from './helpers.ts';

describe('đăng ký / đăng nhập', () => {
  it('đăng ký → có phiên, gửi email xác nhận, /me trả người dùng', async () => {
    const t = setup();
    const r = await t.register();
    expect(r.status).toBe(201);
    expect(r.setCookie).toMatch(/fk_sid=.+HttpOnly/i);
    expect(r.setCookie).toMatch(/SameSite=Lax/i);
    expect(r.setCookie).not.toMatch(/Secure/i); // http staging
    expect(t.mails).toHaveLength(1);
    expect(t.mails[0]!.body).toContain(`${BASE}/xac-nhan-email#token=`);
    const me = await t.call('GET', '/api/auth/me', { cookie: r.cookie });
    expect(me.json.user).toMatchObject({ email: 'an@example.com', emailVerified: false, role: 'user', hasPassword: true });
    expect(JSON.stringify(me.json)).not.toContain('scrypt');
    expect(me.json.google).toBe(false);
    const row = t.db.prepare('SELECT consent_version, password_hash FROM users').get() as Record<string, string>;
    expect(row.consent_version).toBeTruthy();
    expect(row.password_hash).toMatch(/^scrypt\$/);
  });

  it('kiểm tra đầu vào: email, mật khẩu, đồng ý điều khoản, email trùng', async () => {
    const t = setup();
    const base = { email: 'a@example.com', password: 'mat-khau-dai-123', consent: true };
    expect((await t.call('POST', '/api/auth/register', { body: { ...base, email: 'sai' } })).json.error).toBe('EMAIL_INVALID');
    expect((await t.call('POST', '/api/auth/register', { body: { ...base, password: 'ngan' } })).json.error).toBe('PASSWORD_TOO_SHORT');
    expect((await t.call('POST', '/api/auth/register', { body: { ...base, password: '12345678' } })).json.error).toBe(
      'PASSWORD_TOO_COMMON',
    );
    expect((await t.call('POST', '/api/auth/register', { body: { ...base, consent: false } })).json.error).toBe('CONSENT_REQUIRED');
    expect((await t.call('POST', '/api/auth/register', { body: base })).status).toBe(201);
    const dup = await t.call('POST', '/api/auth/register', { body: { ...base, email: 'A@Example.com' } });
    expect(dup.status).toBe(409);
    expect(dup.json.error).toBe('EMAIL_TAKEN');
  });

  it('đăng nhập đúng/sai, thông báo lỗi chung (không lộ email có tồn tại)', async () => {
    const t = setup();
    await t.register();
    const ok = await t.call('POST', '/api/auth/login', { body: { email: 'AN@example.com', password: 'mat-khau-dai-123' } });
    expect(ok.status).toBe(200);
    expect(t.sid(ok.setCookie)).toBeTruthy();
    const wrong = await t.call('POST', '/api/auth/login', { body: { email: 'an@example.com', password: 'sai-mat-khau-1' } });
    const none = await t.call('POST', '/api/auth/login', { body: { email: 'khong@example.com', password: 'sai-mat-khau-1' } });
    expect(wrong.status).toBe(401);
    expect(none.status).toBe(401);
    expect(wrong.json.error).toBe(none.json.error);
  });

  it('giới hạn số lần đăng nhập sai theo (email, IP)', async () => {
    const t = setup();
    await t.register();
    let last = 0;
    for (let i = 0; i < 11; i++) {
      last = (await t.call('POST', '/api/auth/login', { ip: '203.0.113.9', body: { email: 'an@example.com', password: 'sai-mat-khau-' + i } })).status;
    }
    expect(last).toBe(429);
  }, 20_000);

  it('đăng xuất xoá phiên', async () => {
    const t = setup();
    const { cookie } = await t.register();
    const out = await t.call('POST', '/api/auth/logout', { cookie });
    expect(out.setCookie).toMatch(/fk_sid=;/);
    expect((await t.call('GET', '/api/auth/me', { cookie })).json.user).toBeNull();
  });

  it('tài khoản bị khoá không dùng được phiên cũ và không đăng nhập được', async () => {
    const t = setup();
    const { cookie } = await t.register();
    t.db.prepare("UPDATE users SET status = 'disabled'").run();
    expect((await t.call('GET', '/api/auth/me', { cookie })).json.user).toBeNull();
    const r = await t.call('POST', '/api/auth/login', { body: { email: 'an@example.com', password: 'mat-khau-dai-123' } });
    expect(r.json.error).toBe('ACCOUNT_DISABLED');
  });

  it('xác nhận email bằng token (1 lần)', async () => {
    const t = setup();
    const { cookie } = await t.register();
    const token = t.lastToken();
    expect((await t.call('POST', '/api/auth/verify-email', { body: { token } })).status).toBe(200);
    expect((await t.call('GET', '/api/auth/me', { cookie })).json.user).toMatchObject({ emailVerified: true });
    expect((await t.call('POST', '/api/auth/verify-email', { body: { token } })).json.error).toBe('TOKEN_INVALID');
    // CSDL chỉ lưu băm của token
    const stored = t.db.prepare('SELECT token_hash FROM email_tokens').get() as { token_hash: string };
    expect(stored.token_hash).not.toBe(token);
  });

  it('quên mật khẩu: luôn trả ok; đặt lại → đăng xuất phiên cũ, đăng nhập bằng mật khẩu mới', async () => {
    const t = setup();
    const { cookie } = await t.register();
    const n = t.mails.length;
    expect((await t.call('POST', '/api/auth/forgot', { body: { email: 'khong-co@example.com' } })).json).toEqual({ ok: true });
    expect(t.mails.length).toBe(n);
    expect((await t.call('POST', '/api/auth/forgot', { body: { email: 'an@example.com', locale: 'en' } })).json).toEqual({ ok: true });
    await new Promise((r) => setTimeout(r, 0));
    expect(t.mails.at(-1)!.body).toContain(`${BASE}/en/reset-password#token=`);
    const token = t.lastToken();
    expect((await t.call('POST', '/api/auth/reset', { body: { token, password: 'ngan' } })).json.error).toBe('PASSWORD_TOO_SHORT');
    const r = await t.call('POST', '/api/auth/reset', { body: { token, password: 'mat-khau-moi-456' } });
    expect(r.status).toBe(200);
    expect(r.json.user).toMatchObject({ emailVerified: true });
    expect((await t.call('GET', '/api/auth/me', { cookie })).json.user).toBeNull();
    expect((await t.call('POST', '/api/auth/reset', { body: { token, password: 'mat-khau-moi-789' } })).json.error).toBe('TOKEN_INVALID');
    const login = await t.call('POST', '/api/auth/login', { body: { email: 'an@example.com', password: 'mat-khau-moi-456' } });
    expect(login.status).toBe(200);
  });
});

describe('bảo vệ CSRF', () => {
  it('chặn POST khác Origin hoặc thiếu Origin', async () => {
    const t = setup();
    const body = { email: 'x@example.com', password: 'mat-khau-dai-123', consent: true };
    expect((await t.call('POST', '/api/auth/register', { body, headers: { origin: 'http://evil.test' } })).status).toBe(403);
    const noOrigin = await t.app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    expect(noOrigin.status).toBe(403);
    expect((await t.call('POST', '/api/auth/register', { body, headers: { 'sec-fetch-site': 'cross-site' } })).status).toBe(403);
  });

  it('bắt buộc Content-Type JSON', async () => {
    const t = setup();
    const r = await t.call('POST', '/api/auth/login', {
      body: 'email=a@b.c&password=x',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    });
    expect(r.json.error).toBe('BAD_REQUEST');
  });

  it('API trả Cache-Control: no-store, 404 dạng JSON', async () => {
    const t = setup();
    const r = await t.call('GET', '/api/khong-co');
    expect(r.status).toBe(404);
    expect(r.res.headers.get('cache-control')).toBe('no-store');
  });
});

describe('hồi quy QA (backend)', () => {
  const PW = 'mat-khau-dai-123';
  const login = (t: ReturnType<typeof setup>, email: string, password: string, ip: string) =>
    t.call('POST', '/api/auth/login', { ip, body: { email, password } });

  it('BE-1: kẻ dò mật khẩu từ IP khác không khoá được chủ tài khoản; chỉ đếm lần sai', async () => {
    const t = setup();
    await t.register();
    for (let i = 0; i < 12; i++) expect((await login(t, 'an@example.com', 'sai-' + i + '-xxxxx', `198.51.100.${i}`)).status).toBe(401);
    // Chủ tài khoản ở IP sạch vẫn đăng nhập được.
    expect((await login(t, 'an@example.com', PW, '192.0.2.50')).status).toBe(200);
    // Đăng nhập ĐÚNG không bị đếm: nhiều lần liên tiếp từ cùng IP vẫn được.
    for (let i = 0; i < 12; i++) expect((await login(t, 'an@example.com', PW, '192.0.2.51')).status).toBe(200);
  }, 30_000);

  it('BE-1: trần theo email (50 lần sai / 15 phút) chặn việc rải từ rất nhiều IP', async () => {
    const t = setup();
    for (let i = 0; i < 50; i++) await login(t, 'spray@example.com', 'sai-' + i + '-xxxxx', `198.51.${Math.floor(i / 250)}.${i % 250}`);
    expect((await login(t, 'spray@example.com', 'sai-x-xxxxx', '192.0.2.99')).status).toBe(429);
  }, 60_000);

  it('BE-4: phiên được gia hạn trên server thì cookie cũng được gửi lại với Max-Age mới', async () => {
    const t = setup();
    const { cookie } = await t.register();
    const day = 24 * 3600 * 1000;
    t.db.prepare('UPDATE sessions SET last_seen_at = ?, expires_at = ?').run(Date.now() - 2 * 3600 * 1000, Date.now() + day);
    const r = await t.call('GET', '/api/me/data', { cookie });
    expect(r.status).toBe(200);
    expect(r.setCookie).toMatch(/^fk_sid=[^;]+; Max-Age=2592000; Path=\/; HttpOnly; SameSite=Lax/);
    expect(t.sid(r.setCookie)).toBe(cookie);
    // Chưa tới lúc gia hạn → không gửi cookie thừa.
    expect((await t.call('GET', '/api/me/data', { cookie })).setCookie).toBe('');
    // Đăng xuất đúng lúc gia hạn → chỉ có cookie xoá, không có cookie gia hạn.
    t.db.prepare('UPDATE sessions SET last_seen_at = ?').run(Date.now() - 2 * 3600 * 1000);
    const out = await t.call('POST', '/api/auth/logout', { cookie });
    expect(out.setCookie).toMatch(/^fk_sid=; Max-Age=0/);
    expect(out.setCookie).not.toContain(cookie);
  });

  it('BE-7: tên do người đăng ký gõ không được đưa vào email gửi tới địa chỉ chưa xác nhận', async () => {
    const t = setup();
    const lure = 'Tai khoan bi khoa, vao http://example.org/mo-khoa';
    await t.call('POST', '/api/auth/register', { body: { email: 'nan-nhan@example.com', password: PW, name: lure, consent: true } });
    expect(t.mails.at(-1)!.to).toBe('nan-nhan@example.com');
    expect(t.mails.at(-1)!.body).not.toContain('evil.example');
    expect(t.mails.at(-1)!.body).toMatch(/^Chào bạn,/);
    await t.call('POST', '/api/auth/forgot', { body: { email: 'nan-nhan@example.com' } });
    await new Promise((r) => setTimeout(r, 10));
    expect(t.mails.at(-1)!.body).not.toContain('evil.example');
    // Email đã xác nhận → chào bằng tên như cũ.
    t.db.prepare("UPDATE users SET email_verified = 1, name = 'Bình'").run();
    await t.call('POST', '/api/auth/forgot', { body: { email: 'nan-nhan@example.com' } });
    await new Promise((r) => setTimeout(r, 10));
    expect(t.mails.at(-1)!.body).toMatch(/^Chào Bình,/);
  });
});
