import { describe, expect, it } from 'vitest';
import { clamp, fmtMoney, fmtNum, fmtPct, formatInput, parseNum, roundMoney, roundTo } from './number';
import { toCsv } from './csv';
import { mergeShallow } from './storage';

describe('parseNum (vi)', () => {
  it.each([
    ['1.000.000', 1_000_000],
    ['1000000', 1_000_000],
    ['1 000 000', 1_000_000],
    ['1,5', 1.5],
    ['1.500', 1500],
    ['1.5', 1.5],
    ['0.5', 0.5],
    ['12,345', 12.345],
    ['1.234.567,89', 1_234_567.89],
    ['1,234,567.89', 1_234_567.89],
    ['-2.500', -2500],
    ['−3,25', -3.25],
    ['+7', 7],
    ['50%', 50],
    ['1.000.000 đ', 1_000_000],
    ['250.000₫', 250_000],
    [',5', 0.5],
    ['007', 7],
  ])('%s → %d', (s, n) => expect(parseNum(s, 'vi')).toBe(n));

  it.each(['', '   ', 'abc', '1.00.0', '1,2,3,4,5,6', '1.2.3,4,5', '1,000.000,5', '12a', '-', '.', '1234567890123456'])(
    '"%s" → null',
    (s) => expect(parseNum(s, 'vi')).toBeNull(),
  );
  it('-0 → 0', () => expect(Object.is(parseNum('-0', 'vi'), 0)).toBe(true));
});

describe('parseNum (en)', () => {
  it.each([
    ['1,000,000', 1_000_000],
    ['1,500', 1500],
    ['1.5', 1.5],
    ['1.500', 1.5],
    ['1,5', 1.5],
    ['1,234.5', 1234.5],
    ['1.234.567,8', 1_234_567.8],
  ])('%s → %d', (s, n) => expect(parseNum(s, 'en')).toBe(n));
});

describe('roundTo / roundMoney', () => {
  it('nửa xa số 0, không lỗi dấu phẩy động', () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(1.255, 2)).toBe(1.26);
    expect(roundTo(2.5)).toBe(3);
    expect(roundTo(-2.5)).toBe(-3);
    expect(roundTo(0.1 + 0.2, 2)).toBe(0.3);
    expect(roundTo(1234.4999999999)).toBe(1234);
    expect(roundTo(1e-9, 2)).toBe(0);
    expect(roundTo(1e21, 0)).toBe(1e21);
    expect(Object.is(roundTo(-0.0001, 2), 0)).toBe(true);
  });
  it('làm tròn theo bước', () => {
    expect(roundMoney(123_456)).toBe(123_456);
    expect(roundMoney(123_499.5)).toBe(123_500);
    expect(roundMoney(123_456, 1000)).toBe(123_000);
    expect(roundMoney(123_500, 1000)).toBe(124_000);
  });
});

describe('định dạng', () => {
  it('vi / en', () => {
    expect(fmtNum(1234567.891, 'vi')).toBe('1.234.567,89');
    expect(fmtNum(1234567.891, 'en')).toBe('1,234,567.89');
    expect(fmtMoney(1_250_000.4, 'vi')).toBe('1.250.000 đ');
    expect(fmtMoney(1_250_000.5, 'en')).toBe('1,250,001 VND');
    expect(fmtMoney(5, 'vi', '')).toBe('5');
    expect(fmtPct(0.125, 'vi')).toBe('12,5%');
    expect(fmtNum(-0.001, 'vi')).toBe('0');
    expect(fmtNum(NaN)).toBe('—');
  });
  it('formatInput đọc lại được bằng parseNum', () => {
    for (const n of [0, 1, 999, 1000, 1234.5, 1_000_000, 0.125, 12_345_678.9]) {
      expect(parseNum(formatInput(n, 'vi'), 'vi')).toBe(n);
      expect(parseNum(formatInput(n, 'en'), 'en')).toBe(n);
    }
  });
  it('clamp', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(NaN, 0, 3, 1)).toBe(1);
  });
});

describe('CSV', () => {
  it('BOM, CRLF, trích dẫn và chặn công thức', () => {
    expect(toCsv([['a', 'b,c'], [1, '=SUM(A1)'], ['x"y', null]])).toBe('﻿a,"b,c"\r\n1,\'=SUM(A1)\r\n"x""y",\r\n');
  });
});

describe('mergeShallow', () => {
  it('chỉ nhận khoá đúng kiểu', () => {
    expect(mergeShallow({ a: 2, b: 'x', c: 5 }, { a: 1, b: 2 })).toEqual({ a: 2, b: 2 });
    expect(mergeShallow('oops', { a: 1 })).toEqual({ a: 1 });
    expect(mergeShallow('s', 'd')).toBe('s');
  });
});
