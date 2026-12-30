import { describe, expect, it } from 'vitest';
import { computeBill, DEFAULT_PRICES, kwhFromAmount, nearestKwh, tierBounds } from './logic';

const P = DEFAULT_PRICES;

describe('biểu giá bậc thang EVN (QĐ 1279/QĐ-BCT)', () => {
  it('giá mặc định', () => expect([...P]).toEqual([1984, 2050, 2380, 2998, 3350, 3460]));

  it('100 kWh: 50 × 1.984 + 50 × 2.050 = 201.700; VAT 8% → 217.836', () => {
    const b = computeBill(100, P, 8);
    expect(b.lines.map((l) => l.kwh)).toEqual([50, 50, 0, 0, 0, 0]);
    expect(b.subtotal).toBe(201_700);
    expect(b.vat).toBe(16_136);
    expect(b.total).toBe(217_836);
  });

  it('300 kWh: 739.500 trước thuế; VAT 8% 798.660; VAT 10% 813.450', () => {
    const b = computeBill(300, P, 8);
    expect(b.lines.map((l) => l.amount)).toEqual([99_200, 102_500, 238_000, 299_800, 0, 0]);
    expect(b.subtotal).toBe(739_500);
    expect(b.total).toBe(798_660);
    expect(computeBill(300, P, 10).total).toBe(813_450);
  });

  it('500 kWh dùng đủ 6 bậc: 1.420.500 + 8% = 1.534.140', () => {
    const b = computeBill(500, P, 8);
    expect(b.lines.map((l) => l.kwh)).toEqual([50, 50, 100, 100, 100, 100]);
    expect(b.subtotal).toBe(1_420_500);
    expect(b.total).toBe(1_534_140);
  });

  it('0 kWh → 0 đ; số lẻ làm tròn tới đồng', () => {
    expect(computeBill(0, P, 8).total).toBe(0);
    expect(computeBill(10.5, P, 0).subtotal).toBe(20_832);
  });

  it('2 hộ dùng chung công tơ: định mức mỗi bậc nhân đôi', () => {
    expect(tierBounds(2).slice(0, 3)).toEqual([
      { from: 0, to: 100 },
      { from: 100, to: 200 },
      { from: 200, to: 400 },
    ]);
    const b = computeBill(300, P, 8, 2);
    expect(b.lines.map((l) => l.kwh)).toEqual([100, 100, 100, 0, 0, 0]);
    expect(b.subtotal).toBe(641_400);
  });

  it('giá chỉnh sửa được', () => {
    expect(computeBill(60, [1000, 2000, 3000, 4000, 5000, 6000], 10).total).toBe(Math.round((50_000 + 20_000) * 1.1));
  });
});

describe('tính ngược số kWh', () => {
  it('798.660 đ (VAT 8%) → 300 kWh', () => {
    expect(kwhFromAmount(798_660, P, 8)).toBeCloseTo(300, 6);
    expect(nearestKwh(798_660, P, 8)!.kwh).toBe(300);
  });
  it('217.836 đ → 100 kWh; 1.534.140 đ → 500 kWh', () => {
    expect(nearestKwh(217_836, P, 8)!.kwh).toBe(100);
    expect(nearestKwh(1_534_140, P, 8)!.kwh).toBe(500);
  });
  it('số tiền lẻ → kWh gần nhất', () => {
    const r = nearestKwh(500_000, P, 8)!;
    expect(Math.abs(r.bill.total - 500_000)).toBeLessThan(3460 * 1.08);
    expect(r.kwh).toBe(Math.round(r.exact));
  });
  it('2 hộ: 692.712 đ (641.400 + 8%) → 300 kWh', () => {
    expect(nearestKwh(692_712, P, 8, 2)!.kwh).toBe(300);
  });
  it('giá không hợp lệ → null', () => expect(kwhFromAmount(1000, [0, 1, 1, 1, 1, 1], 8)).toBeNull());
});
