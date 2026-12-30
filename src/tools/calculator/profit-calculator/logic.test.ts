import { describe, expect, it } from 'vitest';
import { analyze, breakEven, marginToMarkup, markupToMargin, priceFromMargin, priceFromMarkup } from './logic';

describe('lợi nhuận', () => {
  it('giá vốn 80.000, giá bán 100.000 → lãi 20.000, margin 20%, markup 25%', () => {
    expect(analyze(80_000, 100_000)).toEqual({ profit: 20_000, margin: 20, markup: 25 });
  });
  it('bán lỗ', () => {
    expect(analyze(120, 100)).toEqual({ profit: -20, margin: -20, markup: -16.666667 });
  });
  it('giá bằng 0 / giá vốn bằng 0', () => {
    expect(analyze(0, 50)).toEqual({ profit: 50, margin: 100, markup: null });
    expect(analyze(10, 0)!.margin).toBeNull();
    expect(analyze(-1, 5)).toBeNull();
  });
});

describe('giá bán mục tiêu', () => {
  it('theo margin', () => {
    expect(priceFromMargin(80_000, 20)).toBe(100_000);
    expect(priceFromMargin(60, 40)).toBe(100);
    expect(priceFromMargin(100, 100)).toBeNull();
  });
  it('theo markup', () => {
    expect(priceFromMarkup(80_000, 25)).toBe(100_000);
    expect(priceFromMarkup(19.99, 50)).toBe(29.99); // 29,985 → 29,99
  });
  it('đổi margin ↔ markup', () => {
    expect(marginToMarkup(20)).toBe(25);
    expect(markupToMargin(25)).toBe(20);
    expect(marginToMarkup(50)).toBe(100);
    expect(marginToMarkup(100)).toBeNull();
  });
});

describe('hoà vốn', () => {
  it('chi phí cố định 10 triệu, giá 50.000, biến phí 30.000 → 500 sản phẩm', () => {
    expect(breakEven(10_000_000, 50_000, 30_000)).toEqual({ unitContribution: 20_000, quantity: 500, revenue: 25_000_000 });
  });
  it('làm tròn lên', () => {
    expect(breakEven(1000, 7, 4)!.quantity).toBe(334);
  });
  it('giá không cao hơn biến phí → không hoà vốn', () => {
    expect(breakEven(1000, 5, 5)).toBeNull();
  });
});
