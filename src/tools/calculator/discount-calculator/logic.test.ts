import { describe, expect, it } from 'vitest';
import { applyDiscounts, discountFromPrices, validate } from './logic';

describe('giảm giá', () => {
  it('một lần theo %', () => {
    const r = applyDiscounts(500_000, [{ kind: 'pct', value: 20 }])!;
    expect(r.final).toBe(400_000);
    expect(r.saved).toBe(100_000);
    expect(r.effectivePct).toBe(20);
  });
  it('giảm 20% rồi thêm 10% = giảm 28%, không phải 30%', () => {
    const r = applyDiscounts(1_000_000, [
      { kind: 'pct', value: 20 },
      { kind: 'pct', value: 10 },
    ])!;
    expect(r.steps.map((s) => s.after)).toEqual([800_000, 720_000]);
    expect(r.final).toBe(720_000);
    expect(r.effectivePct).toBe(28);
  });
  it('kết hợp % và số tiền, không âm', () => {
    const r = applyDiscounts(300_000, [
      { kind: 'pct', value: 10 },
      { kind: 'amount', value: 50_000 },
    ])!;
    expect(r.final).toBe(220_000);
    expect(applyDiscounts(30_000, [{ kind: 'amount', value: 50_000 }])!.final).toBe(0);
  });
  it('số lẻ (USD)', () => {
    expect(applyDiscounts(19.99, [{ kind: 'pct', value: 15 }])!.final).toBe(16.99);
  });
  it('kiểm tra đầu vào', () => {
    expect(validate(-1, [])).toBe('price');
    expect(validate(100, [{ kind: 'pct', value: 120 }])).toBe('pct');
    expect(validate(100, [{ kind: 'amount', value: -5 }])).toBe('amount');
    expect(applyDiscounts(100, [{ kind: 'pct', value: 101 }])).toBeNull();
  });
});

describe('tìm % giảm', () => {
  it('từ hai mức giá', () => {
    expect(discountFromPrices(250_000, 200_000)).toEqual({ pct: 20, saved: 50_000 });
    expect(discountFromPrices(300, 200)!.pct).toBe(33.333333);
    expect(discountFromPrices(100, 120)).toEqual({ pct: -20, saved: -20 });
    expect(discountFromPrices(0, 10)).toBeNull();
  });
});
