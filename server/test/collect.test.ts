import { describe, expect, it } from 'vitest';
import { cleanup } from '../src/maintenance.ts';
import { cleanPath, cleanRef } from '../src/routes/collect.ts';
import { setup } from './helpers.ts';

const beacon = (t: ReturnType<typeof setup>, body: unknown, opts: { ip?: string; headers?: Record<string, string> } = {}) =>
  t.call('POST', '/api/e', { body: JSON.stringify(body), headers: { 'content-type': 'text/plain;charset=UTF-8', ...opts.headers }, ip: opts.ip });

describe('thống kê không cookie', () => {
  it('ghi pageview, không lưu IP, không đặt cookie, visitor ổn định trong ngày', async () => {
    const t = setup();
    const a = await beacon(t, { t: 'pageview', p: '/nen-anh?email=x@y.z#a', r: 'https://www.example.com/search?q=bi-mat' }, { ip: '203.0.113.9' });
    expect(a.status).toBe(204);
    expect(a.setCookie).toBe('');
    await beacon(t, { t: 'pageview', p: '/en/compress-image' }, { ip: '203.0.113.9' });
    await beacon(t, { t: 'pageview', p: '/' }, { ip: '198.51.100.1' });
    const rows = t.db.prepare('SELECT * FROM events ORDER BY id').all() as Record<string, string>[];
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ path: '/nen-anh', ref: 'example.com', locale: 'vi', device: 'desktop', browser: 'Chrome', os: 'Windows' });
    expect(rows[1]!.locale).toBe('en');
    expect(rows[0]!.visitor).toBe(rows[1]!.visitor);
    expect(rows[0]!.visitor).not.toBe(rows[2]!.visitor);
    expect(JSON.stringify(rows)).not.toContain('203.0.113.9');
  });

  it('bỏ qua bot và DNT/GPC; dữ liệu sai → 400', async () => {
    const t = setup();
    await beacon(t, { t: 'pageview', p: '/' }, { headers: { 'user-agent': 'Googlebot/2.1' } });
    await beacon(t, { t: 'pageview', p: '/' }, { headers: { dnt: '1' } });
    await beacon(t, { t: 'pageview', p: '/' }, { headers: { 'sec-gpc': '1' } });
    expect(t.db.prepare('SELECT COUNT(*) AS n FROM events').get()).toEqual({ n: 0 });
    expect((await beacon(t, { t: 'hack', p: '/' })).status).toBe(400);
    expect((await beacon(t, { t: 'pageview', p: 'javascript:alert(1)' })).status).toBe(400);
    expect((await t.call('POST', '/api/e', { body: 'x'.repeat(3000), headers: { 'content-type': 'text/plain' } })).status).toBe(413);
  });

  it('sự kiện công cụ và lỗi', async () => {
    const t = setup();
    await beacon(t, { t: 'tool', p: '/nen-anh', tool: 'nen-anh', d: 'done' });
    await beacon(t, { t: 'error', p: '/gop-pdf', tool: 'gop-pdf', d: 'TypeError: x\u0000 is undefined' });
    await beacon(t, { t: 'error', p: '/', d: 'Error: Script error.' }); // lỗi bị trình duyệt che → bỏ
    await beacon(t, { t: 'error', p: '/', d: 'i: Failed to connect to MetaMask @promise' }); // extension → bỏ
    const rows = t.db.prepare('SELECT type, tool, detail, ref FROM events ORDER BY id').all();
    expect(rows).toEqual([
      { type: 'tool', tool: 'nen-anh', detail: 'done', ref: '' },
      { type: 'error', tool: 'gop-pdf', detail: 'TypeError: x  is undefined', ref: '' },
    ]);
  });

  it('beacon thiếu Origin vẫn nhận; Origin lạ bị chặn', async () => {
    const t = setup();
    const r = await t.app.request('/api/e', {
      method: 'POST',
      headers: { 'content-type': 'text/plain', 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari' },
      body: JSON.stringify({ t: 'pageview', p: '/' }),
    });
    expect(r.status).toBe(204);
    expect((await beacon(t, { t: 'pageview', p: '/' }, { headers: { origin: 'http://evil.test' } })).status).toBe(403);
  });

  it('dọn dẹp: xoá muối ngày cũ, sự kiện quá hạn, phiên hết hạn', async () => {
    const t = setup({ ANALYTICS_RETENTION_DAYS: '30' });
    await t.register();
    t.db.prepare("INSERT INTO daily_salts (day, salt) VALUES ('2000-01-01', 'x')").run();
    t.db.prepare("INSERT INTO events (ts, day, type, path, visitor) VALUES (1, '2000-01-01', 'pageview', '/', 'v')").run();
    t.db.prepare('UPDATE sessions SET expires_at = 1').run();
    const r = cleanup(t.db, t.cfg);
    expect(r).toMatchObject({ salts: 1, events: 1, sessions: 1 });
  });

  it('cleanPath / cleanRef', () => {
    expect(cleanPath('/a/b?x=1')).toBe('/a/b');
    expect(cleanPath('//evil')).toBeNull(); // "//host" là link sang site khác (BE-6)
    expect(cleanPath('/a//b')).toBe('/a//b');
    expect(cleanPath('/<x>')).toBeNull();
    expect(cleanRef('https://staging.test/x', 'staging.test')).toBe('');
    expect(cleanRef('android-app://com.google', 'a')).toBe('');
    expect(cleanRef('https://m.example.org/x?fbclid=1', 'a')).toBe('m.example.org');
  });
});

describe('hồi quy QA (backend)', () => {
  it('BE-6: beacon với đường dẫn "//host" bị từ chối, không lưu', async () => {
    const t = setup();
    expect((await beacon(t, { t: 'pageview', p: '//evil.example/dang-nhap' })).status).toBe(400);
    expect(t.db.prepare('SELECT COUNT(*) AS n FROM events').get()).toEqual({ n: 0 });
  });
});
