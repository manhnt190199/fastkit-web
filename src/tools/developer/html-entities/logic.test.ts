import { describe, expect, it } from 'vitest';
import { decodeEntities, encodeEntities, NAME_TO_CODE } from './logic';

describe('html-entities', () => {
  it('bảng tên đầy đủ các khối chính', () => {
    expect(NAME_TO_CODE.get('nbsp')).toBe(160);
    expect(NAME_TO_CODE.get('yuml')).toBe(255);
    expect(NAME_TO_CODE.get('Omega')).toBe(937);
    expect(NAME_TO_CODE.get('omega')).toBe(969);
    expect(NAME_TO_CODE.get('sigmaf')).toBe(962);
    expect(NAME_TO_CODE.get('euro')).toBe(8364);
    expect(NAME_TO_CODE.get('dstrok')).toBe(273);
  });
  it('mã hoá ký tự đặc biệt', () => {
    const o = { scope: 'special', style: 'named' } as const;
    expect(encodeEntities('<a href="x">Tôm & Cua\'s</a>', o)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tôm &amp; Cua&#39;s&lt;/a&gt;',
    );
    expect(encodeEntities('<b>', { scope: 'special', style: 'decimal' })).toBe('&#60;b&#62;');
    expect(encodeEntities('<b>', { scope: 'special', style: 'hex' })).toBe('&#x3C;b&#x3E;');
  });
  it('mã hoá mọi ký tự ngoài ASCII, kể cả tiếng Việt và emoji', () => {
    expect(encodeEntities('Đà Nẵng ©', { scope: 'nonAscii', style: 'named' })).toBe('&Dstrok;&agrave; N&#7861;ng &copy;');
    expect(encodeEntities('đ€', { scope: 'nonAscii', style: 'named' })).toBe('&dstrok;&euro;');
    expect(encodeEntities('😀', { scope: 'nonAscii', style: 'hex' })).toBe('&#x1F600;');
    expect(encodeEntities('😀', { scope: 'nonAscii', style: 'decimal' })).toBe('&#128512;');
  });
  it('giải mã tên, số thập phân, thập lục phân', () => {
    expect(decodeEntities('&lt;p&gt;Tom &amp; Jerry&apos;s &copy; 2026&lt;/p&gt;').text).toBe(
      "<p>Tom & Jerry's © 2026</p>",
    );
    expect(decodeEntities('&#272;&#x1EB5;&#x1f600;').text).toBe('Đẵ😀');
    expect(decodeEntities('&hellip;&nbsp;&mdash;').text).toBe('…\u00a0—');
  });
  it('giữ nguyên entity lạ, mã không hợp lệ thành U+FFFD', () => {
    const r = decodeEntities('&foo; &amp &#0; &#xD800; &#x110000;');
    expect(r.text).toBe('&foo; &amp \uFFFD \uFFFD \uFFFD');
    expect(r.unknown).toEqual(['&foo;']);
    expect(r.count).toBe(3);
  });
  it('mã hoá rồi giải mã ra lại văn bản gốc', () => {
    const s = 'Xin chào "Việt Nam" <3 & ∑ → 😀';
    for (const style of ['named', 'decimal', 'hex'] as const)
      expect(decodeEntities(encodeEntities(s, { scope: 'nonAscii', style })).text).toBe(s);
  });
});
