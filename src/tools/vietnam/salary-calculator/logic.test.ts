import { describe, expect, it } from 'vitest';
import { moneyUnit, parseMoney } from './logic';

describe('lương Gross ↔ Net: đọc số tiền', () => {
  it('đọc số tiền theo thói quen của từng ngôn ngữ', () => {
    expect(parseMoney('30.000.000', 'vi')).toBe(30_000_000);
    expect(parseMoney('30 000 000 đ', 'vi')).toBe(30_000_000);
    expect(parseMoney('30,000,000', 'en')).toBe(30_000_000);
    expect(parseMoney('30,000,000 VND', 'en')).toBe(30_000_000);
    expect(parseMoney('5000000', 'en')).toBe(5_000_000);
    expect(parseMoney('0', 'vi')).toBe(0);
  });

  it('không lặng lẽ bỏ dấu âm hay ghép phần lẻ vào phần nguyên', () => {
    // Trước đây: "30.000.000,5" → 300.000.005; "30,000,000.50" → 3.000.000.050; "-5000000" → 5.000.000
    expect(parseMoney('30.000.000,5', 'vi')).toBeNull();
    expect(parseMoney('30,000,000.50', 'en')).toBeNull();
    expect(parseMoney('-5000000', 'vi')).toBeNull();
    expect(parseMoney('−5.000.000', 'vi')).toBeNull();
    expect(parseMoney('10000000000000', 'vi')).toBeNull(); // ≥ 10^13
    expect(parseMoney('abc', 'vi')).toBeNull();
    expect(parseMoney('', 'vi')).toBeNull();
  });

  it('đơn vị tiền theo ngôn ngữ trang', () => {
    expect(moneyUnit('vi')).toBe('đ');
    expect(moneyUnit('en')).toBe('VND');
  });
});
