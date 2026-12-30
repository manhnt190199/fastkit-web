import { describe, expect, it } from 'vitest';
import { cleanToken, decodeJwt, formatRelative, formatVnTime, jwtStatus, JwtError } from './logic';

const b64u = (o: unknown) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o), 'utf8').toString('base64url');
const make = (h: unknown, p: unknown, sig = 'c2lnbmF0dXJl') => `${b64u(h)}.${b64u(p)}.${sig}`;

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof JwtError ? `${e.code}:${e.part}` : 'other';
  }
  return 'ok';
};

describe('decodeJwt', () => {
  it('giải mã header và payload (base64url, UTF-8 tiếng Việt)', () => {
    const tok = make({ alg: 'HS256', typ: 'JWT' }, { sub: '123', name: 'Nguyễn Văn Ánh', iat: 1516239022, exp: 1516242622 });
    const r = decodeJwt(tok);
    expect(r.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(r.payload).toMatchObject({ name: 'Nguyễn Văn Ánh' });
    expect(r.times).toEqual({ iat: 1516239022, exp: 1516242622 });
    expect(r.payloadJson).toContain('\n  "sub": "123"');
    expect(r.signature).toBe('c2lnbmF0dXJl');
  });
  it('chấp nhận tiền tố Bearer, xuống dòng, nháy, chữ ký rỗng (alg none)', () => {
    const tok = make({ alg: 'none' }, { a: 1 }, '');
    expect(cleanToken(`Bearer ${tok}`)).toBe(tok);
    expect(decodeJwt(`"${tok.slice(0, 10)}\n${tok.slice(10)}"`).payload).toEqual({ a: 1 });
  });
  it('báo lỗi rõ ràng', () => {
    expect(code(() => decodeJwt('  '))).toBe('empty:');
    expect(code(() => decodeJwt('abc.def'))).toBe('parts:');
    expect(code(() => decodeJwt('a.b.c.d.e'))).toBe('jwe:');
    expect(code(() => decodeJwt(`${b64u({ alg: 'x' })}.@@@.sig`))).toBe('base64:payload');
    expect(code(() => decodeJwt(`${b64u('not json')}.${b64u({})}.s`))).toBe('json:header');
    expect(code(() => decodeJwt(`${b64u('[1]')}.${b64u({})}.s`))).toBe('notObject:header');
    expect(code(() => decodeJwt(`${b64u({ a: 1 })}.${Buffer.from([0xff, 0xfe]).toString('base64url')}.s`))).toBe(
      'utf8:payload',
    );
  });
});

describe('trạng thái và thời gian', () => {
  const now = 1_700_000_000_000;
  it('hết hạn / chưa hiệu lực / còn hạn / không có exp', () => {
    expect(jwtStatus({ exp: 1_699_999_999 }, now)).toBe('expired');
    expect(jwtStatus({ exp: 1_700_000_100 }, now)).toBe('valid');
    expect(jwtStatus({ nbf: 1_700_000_100, exp: 1_800_000_000 }, now)).toBe('notYet');
    expect(jwtStatus({}, now)).toBe('noExp');
  });
  it('giờ Việt Nam (UTC+7) và thời gian tương đối', () => {
    // 1700000000 = 2023-11-14T22:13:20Z → 05:13:20 ngày 15/11/2023 giờ Việt Nam
    expect(formatVnTime(1_700_000_000, 'vi')).toContain('05:13:20');
    expect(formatVnTime(1_700_000_000, 'vi')).toContain('15/11/2023');
    expect(formatRelative(now - 3 * 3600_000, now, 'en')).toBe('3 hours ago');
    expect(formatRelative(now + 2 * 86400_000, now, 'en')).toBe('in 2 days');
    expect(formatRelative(now - 3 * 3600_000, now, 'vi')).toBe('3 giờ trước');
  });
});
