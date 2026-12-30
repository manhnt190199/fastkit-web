import { describe, expect, it } from 'vitest';
import { setup } from './helpers.ts';

describe('/api/me', () => {
  it('cần đăng nhập', async () => {
    const t = setup();
    expect((await t.call('GET', '/api/me/data')).status).toBe(401);
  });

  it('đồng bộ yêu thích / gần đây: lọc id sai, bỏ trùng', async () => {
    const t = setup();
    const { cookie } = await t.register();
    expect((await t.call('GET', '/api/me/data', { cookie })).json).toEqual({ favorites: [], recent: [], updatedAt: 0 });
    const put = await t.call('PUT', '/api/me/data', {
      cookie,
      body: { favorites: ['nen-anh', 'nen-anh', '<script>', 42, 'gop-pdf'], recent: ['qr'] },
    });
    expect(put.json).toMatchObject({ favorites: ['nen-anh', 'gop-pdf'], recent: ['qr'] });
    expect((await t.call('GET', '/api/me/data', { cookie })).json).toMatchObject({ favorites: ['nen-anh', 'gop-pdf'] });
    expect((await t.call('PUT', '/api/me/data', { cookie, body: { favorites: 'x' } })).status).toBe(400);
  });

  it('đổi tên/ngôn ngữ', async () => {
    const t = setup();
    const { cookie } = await t.register();
    const r = await t.call('PATCH', '/api/me', { cookie, body: { name: '  Trần\u0000  Bình ', locale: 'en' } });
    expect(r.json.user).toMatchObject({ name: 'Trần Bình', locale: 'en' });
  });

  it('đổi mật khẩu: sai mật khẩu cũ bị từ chối; đúng → đăng xuất thiết bị khác', async () => {
    const t = setup();
    const a = await t.register();
    const other = await t.call('POST', '/api/auth/login', { body: { email: 'an@example.com', password: 'mat-khau-dai-123' } });
    const otherCookie = t.sid(other.setCookie);
    expect((await t.call('POST', '/api/me/password', { cookie: a.cookie, body: { current: 'sai', password: 'mat-khau-moi-456' } })).status).toBe(403);
    expect(
      (await t.call('POST', '/api/me/password', { cookie: a.cookie, body: { current: 'mat-khau-dai-123', password: 'mat-khau-moi-456' } }))
        .status,
    ).toBe(200);
    expect((await t.call('GET', '/api/auth/me', { cookie: otherCookie })).json.user).toBeNull();
    expect((await t.call('GET', '/api/auth/me', { cookie: a.cookie })).json.user).toBeTruthy();
  });

  it('danh sách phiên + xuất dữ liệu', async () => {
    const t = setup();
    const { cookie } = await t.register();
    const s = await t.call('GET', '/api/me/sessions', { cookie });
    expect(s.json.sessions).toEqual([expect.objectContaining({ current: true, device: 'Chrome · Windows' })]);
    const ex = await t.call('GET', '/api/me/export', { cookie });
    expect(ex.res.headers.get('content-disposition')).toMatch(/attachment/);
    expect(ex.json.account).toMatchObject({ email: 'an@example.com' });
    expect(JSON.stringify(ex.json)).not.toContain('scrypt');
  });

  it('xoá tài khoản: phải gõ đúng email + mật khẩu; xoá sạch dữ liệu liên quan', async () => {
    const t = setup();
    const { cookie } = await t.register();
    await t.call('PUT', '/api/me/data', { cookie, body: { favorites: ['qr'], recent: [] } });
    expect((await t.call('DELETE', '/api/me', { cookie, body: { confirm: 'khac@example.com', password: 'mat-khau-dai-123' } })).json.error).toBe(
      'CONFIRM_MISMATCH',
    );
    expect((await t.call('DELETE', '/api/me', { cookie, body: { confirm: 'an@example.com', password: 'sai' } })).json.error).toBe(
      'WRONG_PASSWORD',
    );
    const r = await t.call('DELETE', '/api/me', { cookie, body: { confirm: 'AN@example.com', password: 'mat-khau-dai-123' } });
    expect(r.status).toBe(200);
    for (const tb of ['users', 'sessions', 'user_data', 'email_tokens', 'email_outbox']) {
      expect(t.db.prepare(`SELECT COUNT(*) AS n FROM ${tb}`).get()).toEqual({ n: 0 });
    }
  });

  it('không cho quản trị viên cuối cùng tự xoá', async () => {
    const t = setup();
    const { cookie } = await t.register();
    t.db.prepare("UPDATE users SET role = 'admin'").run();
    const r = await t.call('DELETE', '/api/me', { cookie, body: { confirm: 'an@example.com', password: 'mat-khau-dai-123' } });
    expect(r.json.error).toBe('LAST_ADMIN');
  });
});

describe('hồi quy QA (backend)', () => {
  it('BE-3: đổi mật khẩu → link đặt lại mật khẩu gửi trước đó hết hiệu lực', async () => {
    const t = setup();
    const { cookie } = await t.register();
    await t.call('POST', '/api/auth/forgot', { body: { email: 'an@example.com' } });
    await new Promise((r) => setTimeout(r, 10));
    const token = t.lastToken();
    const ch = await t.call('POST', '/api/me/password', { cookie, body: { current: 'mat-khau-dai-123', password: 'mat-khau-moi-456' } });
    expect(ch.status).toBe(200);
    const r = await t.call('POST', '/api/auth/reset', { body: { token, password: 'ke-xau-dat-789' } });
    expect(r.status).toBe(400);
    expect(r.json.error).toBe('TOKEN_INVALID');
    expect((await t.call('GET', '/api/auth/me', { cookie })).json.user).not.toBeNull();
  });
});
