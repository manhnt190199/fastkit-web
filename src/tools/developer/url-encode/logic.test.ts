import { describe, expect, it } from 'vitest';
import { decodeUrl, encodeUrl, parseUrl } from './logic';

describe('url encode/decode', () => {
  it('mã hoá thành phần và toàn URL', () => {
    expect(encodeUrl('a b&c=đ/?', 'component')).toEqual({ ok: true, text: 'a%20b%26c%3D%C4%91%2F%3F' });
    expect(encodeUrl('https://example.com/tìm kiếm?q=a b', 'full')).toEqual({
      ok: true,
      text: 'https://example.com/t%C3%ACm%20ki%E1%BA%BFm?q=a%20b',
    });
    expect(encodeUrl('\ud800', 'component')).toMatchObject({ ok: false, code: 'loneSurrogate' });
  });
  it('giải mã, có tuỳ chọn + là dấu cách', () => {
    expect(decodeUrl('Vi%E1%BB%87t+Nam')).toEqual({ ok: true, text: 'Việt+Nam' });
    expect(decodeUrl('Vi%E1%BB%87t+Nam', true)).toEqual({ ok: true, text: 'Việt Nam' });
  });
  it('báo lỗi chuỗi % hỏng kèm vị trí', () => {
    expect(decodeUrl('abc%2')).toMatchObject({ ok: false, code: 'badPercent', pos: 3 });
    expect(decodeUrl('100%')).toMatchObject({ ok: false, code: 'badPercent', pos: 3 });
    expect(decodeUrl('ok%20then%E1%BBx')).toMatchObject({ ok: false, code: 'badUtf8', pos: 9 });
  });
});

describe('parseUrl', () => {
  it('tách các phần và tham số đã giải mã', () => {
    const p = parseUrl(
      'https://user:pw@example.com:8080/thu%20muc/trang?q=xin+ch%C3%A0o&tag=a&tag=b#ph%E1%BA%A7n',
    )!;
    expect(p.protocol).toBe('https:');
    expect(p.hostname).toBe('example.com');
    expect(p.port).toBe('8080');
    expect(p.username).toBe('user');
    expect(p.pathnameDecoded).toBe('/thu muc/trang');
    expect(p.hashDecoded).toBe('#phần');
    expect(p.params).toEqual([
      ['q', 'xin chào'],
      ['tag', 'a'],
      ['tag', 'b'],
    ]);
    expect(p.assumedScheme).toBe(false);
  });
  it('tự thêm https:// khi thiếu giao thức', () => {
    const p = parseUrl('example.com/a?b=1')!;
    expect(p.assumedScheme).toBe(true);
    expect(p.hostname).toBe('example.com');
  });
  it('không phải URL → null', () => {
    expect(parseUrl('xin chào')).toBeNull();
    expect(parseUrl('')).toBeNull();
  });
  it('payload HTML giữ nguyên dạng chuỗi', () => {
    const p = parseUrl('https://example.com/?x=<script>alert(1)</script>')!;
    expect(p.params[0]![1]).toBe('<script>alert(1)</script>');
  });
});
