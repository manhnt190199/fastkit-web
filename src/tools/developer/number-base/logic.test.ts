import { describe, expect, it } from 'vitest';
import { bitLength, groupDigits, parseInBase, toBase, twosComplement } from './logic';

const v = (s: string, b: number) => {
  const r = parseInBase(s, b);
  if (!r.ok) throw new Error(r.code);
  return r.value;
};

describe('number-base', () => {
  it('đọc các hệ cơ số, tiền tố, dấu cách và gạch dưới', () => {
    expect(v('255', 10)).toBe(255n);
    expect(v('ff', 16)).toBe(255n);
    expect(v('0xFF', 16)).toBe(255n);
    expect(v('1111 1111', 2)).toBe(255n);
    expect(v('0b1010_1010', 2)).toBe(170n);
    expect(v('0o777', 8)).toBe(511n);
    expect(v('zz', 36)).toBe(1295n);
    expect(v('-42', 10)).toBe(-42n);
    expect(v('+7', 10)).toBe(7n);
  });
  it('số rất lớn không mất chính xác', () => {
    const big = '123456789012345678901234567890';
    expect(toBase(v(big, 10), 10)).toBe(big);
    expect(toBase(v('ffffffffffffffffffffffff', 16), 16)).toBe('ffffffffffffffffffffffff');
    expect(v('18446744073709551615', 10)).toBe(2n ** 64n - 1n);
  });
  it('báo lỗi chữ số không hợp lệ đúng vị trí', () => {
    expect(parseInBase('1021', 2)).toEqual({ ok: false, code: 'badDigit', char: '2', pos: 3, base: 2 });
    expect(parseInBase('  ', 10)).toMatchObject({ ok: false, code: 'empty' });
    expect(parseInBase('-', 10)).toMatchObject({ ok: false, code: 'empty' });
    expect(parseInBase('12', 37)).toMatchObject({ ok: false, code: 'badBase' });
    expect(parseInBase('g', 16)).toMatchObject({ ok: false, code: 'badDigit', char: 'g' });
  });
  it('xuất các hệ, chữ hoa, số âm', () => {
    expect(toBase(255n, 2)).toBe('11111111');
    expect(toBase(255n, 16, true)).toBe('FF');
    expect(toBase(-10n, 2)).toBe('-1010');
    expect(toBase(0n, 8)).toBe('0');
  });
  it('gom nhóm chữ số', () => {
    expect(groupDigits('11010110', 4, ' ')).toBe('1101 0110');
    expect(groupDigits('1234567', 3, '.')).toBe('1.234.567');
    expect(groupDigits('-101101', 4, ' ')).toBe('-10 1101');
    expect(groupDigits('12', 3, '.')).toBe('12');
  });
  it('bù hai 8/16/32/64 bit', () => {
    expect(twosComplement(-1n, 8)).toMatchObject({ fits: true, binary: '11111111', hex: 'FF', signed: -1n, unsigned: 255n });
    expect(twosComplement(-128n, 8)).toMatchObject({ fits: true, binary: '10000000', signed: -128n, unsigned: 128n });
    expect(twosComplement(-129n, 8).fits).toBe(false);
    expect(twosComplement(200n, 8)).toMatchObject({ fits: true, signed: -56n, unsigned: 200n });
    expect(twosComplement(256n, 8).fits).toBe(false);
    expect(twosComplement(-2n, 16).hex).toBe('FFFE');
    expect(twosComplement(-1n, 32).hex).toBe('FFFFFFFF');
    expect(twosComplement(-1n, 64).hex).toBe('FFFFFFFFFFFFFFFF');
    expect(twosComplement(-(2n ** 63n), 64)).toMatchObject({ fits: true, hex: '8000000000000000' });
    expect(twosComplement(5n, 16).binary).toBe('0000000000000101');
  });
  it('độ dài bit', () => {
    expect(bitLength(0n)).toBe(1);
    expect(bitLength(255n)).toBe(8);
    expect(bitLength(-256n)).toBe(9);
  });
});
