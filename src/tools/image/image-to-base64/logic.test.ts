import { describe, expect, it } from 'vitest';
import { base64Length, sizeLevel, snippets, toBase64 } from './logic';

const enc = (s: string) => new TextEncoder().encode(s);

describe('Base64', () => {
  it('khớp vector chuẩn RFC 4648', () => {
    expect(toBase64(enc(''))).toBe('');
    expect(toBase64(enc('f'))).toBe('Zg==');
    expect(toBase64(enc('fo'))).toBe('Zm8=');
    expect(toBase64(enc('foo'))).toBe('Zm9v');
    expect(toBase64(enc('foobar'))).toBe('Zm9vYmFy');
  });
  it('khớp Buffer với dữ liệu lớn nhiều khối', () => {
    const b = new Uint8Array(200_003);
    for (let i = 0; i < b.length; i++) b[i] = (i * 7919) & 255;
    const s = toBase64(b);
    expect(s).toBe(Buffer.from(b).toString('base64'));
    expect(s.length).toBe(base64Length(b.length));
  });
  it('đoạn mã', () => {
    const s = snippets('AAAA', 'image/png', { width: 2, height: 3, alt: 'Logo "A"' });
    expect(s.dataUrl).toBe('data:image/png;base64,AAAA');
    expect(s.css).toBe('background-image: url("data:image/png;base64,AAAA");');
    expect(s.img).toBe('<img src="data:image/png;base64,AAAA" alt="Logo &quot;A&quot;" width="2" height="3">');
    expect(s.markdown).toBe('![Logo "A"](data:image/png;base64,AAAA)');
  });
  it('mức cảnh báo dung lượng', () => {
    expect(sizeLevel(5000)).toBe('ok');
    expect(sizeLevel(50_000)).toBe('warn');
    expect(sizeLevel(500_000)).toBe('big');
  });
});
