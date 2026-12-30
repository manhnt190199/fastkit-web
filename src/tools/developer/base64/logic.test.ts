import { describe, expect, it } from 'vitest';
import { base64ToBytes, bytesToBase64, decodeText, encodeText, Base64Error } from './logic';

const nodeB64 = (b: Uint8Array) => Buffer.from(b).toString('base64');

describe('base64', () => {
  it('mã hoá UTF-8 tiếng Việt đúng', () => {
    expect(encodeText('Xin chào Việt Nam')).toBe(Buffer.from('Xin chào Việt Nam', 'utf8').toString('base64'));
    expect(encodeText('đ')).toBe('xJE=');
    expect(encodeText('')).toBe('');
  });
  it('khớp Buffer với mọi độ dài', () => {
    for (let n = 0; n < 50; n++) {
      const b = Uint8Array.from({ length: n }, (_, i) => (i * 97 + n) & 255);
      expect(bytesToBase64(b)).toBe(nodeB64(b));
      expect([...base64ToBytes(nodeB64(b))]).toEqual([...b]);
    }
  });
  it('URL-safe và bỏ padding', () => {
    const b = new Uint8Array([0xfb, 0xff, 0xbf]);
    expect(bytesToBase64(b)).toBe('+/+/');
    expect(bytesToBase64(b, { urlSafe: true })).toBe('-_-_');
    expect(encodeText('a', { noPadding: true })).toBe('YQ');
    expect([...base64ToBytes('-_-_')]).toEqual([0xfb, 0xff, 0xbf]);
  });
  it('giải mã: bỏ khoảng trắng, xuống dòng, thiếu padding, Data URL', () => {
    expect(decodeText('WGluIGNo\nw6Bv')).toEqual({ ok: true, text: 'Xin chào' });
    expect(decodeText('YQ')).toEqual({ ok: true, text: 'a' });
    expect(decodeText('data:text/plain;base64,YWJj')).toEqual({ ok: true, text: 'abc' });
  });
  it('báo lỗi chuỗi không hợp lệ', () => {
    expect(decodeText('abc$')).toMatchObject({ ok: false, code: 'invalidChar', pos: 3, found: '$' });
    expect(decodeText('abcde')).toMatchObject({ ok: false, code: 'badLength' });
    expect(decodeText('YQ=a')).toMatchObject({ ok: false, code: 'badPadding' });
    expect(decodeText('YQ=')).toMatchObject({ ok: false, code: 'badPadding' });
    expect(decodeText('/w==')).toMatchObject({ ok: false, code: 'notUtf8' });
    expect(() => base64ToBytes('ả')).toThrow(Base64Error);
  });
});
