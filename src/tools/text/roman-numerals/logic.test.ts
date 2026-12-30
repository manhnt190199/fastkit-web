import { describe, expect, it } from 'vitest';
import { breakdown, fromRoman, looksRoman, parseNumber, toRoman } from './logic';

describe('roman-numerals', () => {
  it('đổi số sang La Mã', () => {
    expect(toRoman(1)).toBe('I');
    expect(toRoman(4)).toBe('IV');
    expect(toRoman(9)).toBe('IX');
    expect(toRoman(14)).toBe('XIV');
    expect(toRoman(40)).toBe('XL');
    expect(toRoman(90)).toBe('XC');
    expect(toRoman(400)).toBe('CD');
    expect(toRoman(1994)).toBe('MCMXCIV');
    expect(toRoman(2026)).toBe('MMXXVI');
    expect(toRoman(3999)).toBe('MMMCMXCIX');
    expect(() => toRoman(0)).toThrow();
    expect(() => toRoman(4000)).toThrow();
  });
  it('giải thích các phần', () => {
    expect(breakdown(1994).map((p) => `${p.symbol}=${p.value}`)).toEqual(['M=1000', 'CM=900', 'XC=90', 'IV=4']);
  });
  it('khứ hồi đủ 1–3999', () => {
    for (let n = 1; n <= 3999; n++) {
      const r = fromRoman(toRoman(n));
      expect(r.ok && r.value).toBe(n);
    }
  });
  it('đọc La Mã không phân biệt hoa thường', () => {
    expect(fromRoman(' mcmxciv ')).toMatchObject({ ok: true, value: 1994 });
  });
  it('từ chối cách viết sai chuẩn', () => {
    for (const s of ['IIII', 'VV', 'IC', 'IL', 'XM', 'VX', 'IIV', 'DD', 'LC', 'CCCC'])
      expect(fromRoman(s)).toMatchObject({ ok: false, code: 'invalid' });
    expect(fromRoman('MMMM')).toMatchObject({ ok: false, code: 'tooLarge' });
    expect(fromRoman('XA')).toMatchObject({ ok: false, code: 'badChar', found: 'A' });
    expect(fromRoman('')).toMatchObject({ ok: false, code: 'empty' });
  });
  it('đọc số thường', () => {
    expect(parseNumber('1.994')).toMatchObject({ ok: true, roman: 'MCMXCIV' });
    expect(parseNumber('0')).toMatchObject({ ok: false, code: 'range' });
    expect(parseNumber('4000')).toMatchObject({ ok: false, code: 'range' });
    expect(parseNumber('12a')).toMatchObject({ ok: false, code: 'notInteger' });
    expect(looksRoman('xiv')).toBe(true);
    expect(looksRoman('14')).toBe(false);
  });
});
