import { describe, expect, it } from 'vitest';
import { setup } from './helpers.ts';

const GENV = { PUBLIC_BASE_URL: 'https://fk.test', GOOGLE_CLIENT_ID: 'cid.apps', GOOGLE_CLIENT_SECRET: 'secret' };

const jwt = (claims: Record<string, unknown>) =>
  `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.sig`;

/** Giả lập endpoint token của Google, trả id_token với claims tuỳ chỉnh (nonce lấy từ CSDL). */
function fakeGoogle(getClaims: () => Record<string, unknown>) {
  const calls: URLSearchParams[] = [];
  const f = (async (_url: string | URL | Request, init?: RequestInit) => {
    calls.push(new URLSearchParams(String(init?.body)));
    return new Response(JSON.stringify({ id_token: jwt(getClaims()) }), { status: 200 });
  }) as typeof fetch;
  return { f, calls };
}

async function flow(t: ReturnType<typeof setup>, claims: (nonce: string) => Record<string, unknown>, q = 'consent=1&return=/tai-khoan') {
  const start = await t.call('GET', `/api/auth/google/start?${q}`);
  const loc = new URL(start.res.headers.get('location')!);
  const state = loc.searchParams.get('state')!;
  const stateCookie = /fk_oauth=[^;]+/.exec(start.setCookie)![0];
  return { start, loc, state, stateCookie, claims };
}

describe('Google OAuth', () => {
  it('chưa cấu hình → quay về trang đăng nhập báo GOOGLE_UNAVAILABLE', async () => {
    const t = setup();
    const r = await t.call('GET', '/api/auth/google/start?locale=en');
    expect(r.status).toBe(302);
    expect(r.res.headers.get('location')).toBe('/en/login?error=GOOGLE_UNAVAILABLE');
  });

  it('tạo tài khoản mới, cookie Secure, PKCE + nonce đúng', async () => {
    let nonce = '';
    const g = fakeGoogle(() => ({
      iss: 'https://accounts.google.com',
      aud: 'cid.apps',
      sub: 'g-123',
      exp: Math.floor(Date.now() / 1000) + 300,
      nonce,
      email: 'Binh@Gmail.com',
      email_verified: true,
      name: 'Bình',
      picture: 'https://lh3.googleusercontent.com/a/x',
    }));
    const t = setup(GENV, g.f);
    const f = await flow(t, () => ({}));
    expect(f.loc.origin + f.loc.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(f.loc.searchParams.get('redirect_uri')).toBe('https://fk.test/api/auth/google/callback');
    expect(f.loc.searchParams.get('code_challenge_method')).toBe('S256');
    nonce = f.loc.searchParams.get('nonce')!;
    const cb = await t.call('GET', `/api/auth/google/callback?code=abc&state=${f.state}`, { cookie: f.stateCookie });
    expect(cb.status).toBe(302);
    expect(cb.res.headers.get('location')).toBe('/dang-nhap?return=%2Ftai-khoan');
    expect(cb.setCookie).toMatch(/fk_sid=.+Secure/i);
    expect(g.calls[0]!.get('code_verifier')).toBeTruthy();
    expect(g.calls[0]!.get('client_secret')).toBe('secret');
    const me = await t.call('GET', '/api/auth/me', { cookie: t.sid(cb.setCookie) });
    expect(me.json.user).toMatchObject({ email: 'binh@gmail.com', emailVerified: true, hasGoogle: true, hasPassword: false, name: 'Bình' });
    // state chỉ dùng 1 lần
    const again = await t.call('GET', `/api/auth/google/callback?code=abc&state=${f.state}`, { cookie: f.stateCookie });
    expect(again.res.headers.get('location')).toBe('/dang-nhap?error=GOOGLE_FAILED');
  });

  it('từ chối khi thiếu cookie state (chống login CSRF), sai nonce, sai aud, email chưa xác minh', async () => {
    let nonce = '';
    let claims: Record<string, unknown> = {};
    const g = fakeGoogle(() => claims);
    const t = setup(GENV, g.f);
    const good = () => ({
      iss: 'accounts.google.com',
      aud: 'cid.apps',
      sub: 's',
      exp: Math.floor(Date.now() / 1000) + 300,
      nonce,
      email: 'c@gmail.com',
      email_verified: true,
    });
    const cases: [Record<string, unknown>, boolean][] = [
      [{}, false], // thiếu cookie
      [{ nonce: 'sai' }, true],
      [{ aud: 'khac' }, true],
      [{ email_verified: false }, true],
      [{ exp: 1 }, true],
    ];
    for (const [override, withCookie] of cases) {
      const f = await flow(t, () => ({}));
      nonce = f.loc.searchParams.get('nonce')!;
      claims = { ...good(), ...override };
      const cb = await t.call('GET', `/api/auth/google/callback?code=x&state=${f.state}`, withCookie ? { cookie: f.stateCookie } : {});
      expect(cb.res.headers.get('location')).toBe('/dang-nhap?error=GOOGLE_FAILED');
    }
    expect(t.db.prepare('SELECT COUNT(*) AS n FROM users').get()).toEqual({ n: 0 });
  });

  it('tài khoản mới cần đồng ý điều khoản', async () => {
    let nonce = '';
    const g = fakeGoogle(() => ({
      iss: 'https://accounts.google.com',
      aud: 'cid.apps',
      sub: 'n1',
      exp: Math.floor(Date.now() / 1000) + 300,
      nonce,
      email: 'd@gmail.com',
      email_verified: true,
    }));
    const t = setup(GENV, g.f);
    const f = await flow(t, () => ({}), 'locale=vi');
    nonce = f.loc.searchParams.get('nonce')!;
    const cb = await t.call('GET', `/api/auth/google/callback?code=x&state=${f.state}`, { cookie: f.stateCookie });
    expect(cb.res.headers.get('location')).toBe('/dang-ky?error=CONSENT_REQUIRED');
  });

  it('gắn vào tài khoản email chưa xác nhận → xoá mật khẩu cũ và phiên cũ (chống chiếm trước tài khoản)', async () => {
    let nonce = '';
    const g = fakeGoogle(() => ({
      iss: 'https://accounts.google.com',
      aud: 'cid.apps',
      sub: 'victim',
      exp: Math.floor(Date.now() / 1000) + 300,
      nonce,
      email: 'an@example.com',
      email_verified: 'true',
    }));
    const t = setup(GENV, g.f);
    const attacker = await t.register('an@example.com');
    const f = await flow(t, () => ({}), 'return=//evil.test');
    nonce = f.loc.searchParams.get('nonce')!;
    const cb = await t.call('GET', `/api/auth/google/callback?code=x&state=${f.state}`, { cookie: f.stateCookie });
    expect(cb.res.headers.get('location')).toBe('/dang-nhap?return=%2Ftai-khoan'); // chặn open redirect
    expect((await t.call('GET', '/api/auth/me', { cookie: attacker.cookie })).json.user).toBeNull();
    const u = t.db.prepare('SELECT password_hash, google_sub, email_verified FROM users').get();
    expect(u).toEqual({ password_hash: null, google_sub: 'victim', email_verified: 1 });
  });
});

describe('hồi quy QA (backend)', () => {
  it('BE-5: tài khoản bị khoá → từ chối mà KHÔNG sửa mật khẩu / google_sub / trạng thái xác nhận', async () => {
    let nonce = '';
    const g = fakeGoogle(() => ({
      iss: 'https://accounts.google.com',
      aud: 'cid.apps',
      sub: 'g-khoa',
      exp: Math.floor(Date.now() / 1000) + 300,
      nonce,
      email: 'an@example.com',
      email_verified: true,
    }));
    const t = setup(GENV, g.f);
    await t.register('an@example.com');
    t.db.prepare("UPDATE users SET status = 'disabled'").run();
    const before = t.db.prepare('SELECT password_hash, google_sub, email_verified FROM users').get();
    const f = await flow(t, () => ({}));
    nonce = f.loc.searchParams.get('nonce')!;
    const cb = await t.call('GET', `/api/auth/google/callback?code=x&state=${f.state}`, { cookie: f.stateCookie });
    expect(cb.res.headers.get('location')).toBe('/dang-nhap?error=ACCOUNT_DISABLED');
    expect(cb.setCookie).not.toMatch(/fk_sid=[^;]/);
    expect(t.db.prepare('SELECT password_hash, google_sub, email_verified FROM users').get()).toEqual(before);
  });
});
