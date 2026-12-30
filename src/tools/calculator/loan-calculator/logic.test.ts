import { describe, expect, it } from 'vitest';
import { annuityPayment, buildSchedule, validateLoan } from './logic';

describe('annuityPayment', () => {
  it('khớp công thức PMT: 100 triệu, 12 tháng, 12%/năm → 8.884.878,87', () => {
    expect(annuityPayment(100_000_000, 0.01, 12)).toBeCloseTo(8_884_878.87, 2);
  });
  it('lãi 0% → chia đều', () => expect(annuityPayment(1200, 0, 12)).toBe(100));
});

describe('dư nợ giảm dần', () => {
  it('120 triệu, 12 tháng, 12% → lãi 7.800.000', () => {
    const r = buildSchedule({ principal: 120_000_000, months: 12, rate: 12, method: 'declining' });
    expect(r.rows).toHaveLength(12);
    expect(r.rows[0]).toMatchObject({ principal: 10_000_000, interest: 1_200_000, payment: 11_200_000, closing: 110_000_000 });
    expect(r.rows[11]).toMatchObject({ opening: 10_000_000, interest: 100_000, payment: 10_100_000, closing: 0 });
    expect(r.totalInterest).toBe(7_800_000);
    expect(r.totalPrincipal).toBe(120_000_000);
    expect(r.totalPayment).toBe(127_800_000);
    expect(r.maxPayment).toBe(11_200_000);
    expect(r.minPayment).toBe(10_100_000);
  });
  it('gốc không chia hết: tháng cuối nhận phần dư, tổng gốc đúng bằng tiền vay', () => {
    const r = buildSchedule({ principal: 100_000_000, months: 7, rate: 10, method: 'declining' });
    expect(r.rows.slice(0, 6).every((x) => x.principal === 14_285_714)).toBe(true);
    expect(r.rows[6]!.principal).toBe(14_285_716);
    expect(r.totalPrincipal).toBe(100_000_000);
    expect(r.rows.at(-1)!.closing).toBe(0);
  });
  it('lãi ưu đãi 6 tháng 6% rồi thả nổi 12% → lãi 4.950.000', () => {
    const r = buildSchedule({
      principal: 120_000_000,
      months: 12,
      rate: 12,
      method: 'declining',
      promoMonths: 6,
      promoRate: 6,
    });
    expect(r.rows[5]).toMatchObject({ rate: 6, interest: 350_000 });
    expect(r.rows[6]).toMatchObject({ rate: 12, interest: 600_000 });
    expect(r.totalInterest).toBe(2_850_000 + 2_100_000);
  });
});

describe('trả góp đều (annuity)', () => {
  it('100 triệu, 12 tháng, 12%: trả đều 8.884.879 đ, tổng gốc đúng 100 triệu', () => {
    const r = buildSchedule({ principal: 100_000_000, months: 12, rate: 12, method: 'annuity' });
    for (const row of r.rows.slice(0, 11)) expect(row.payment).toBe(8_884_879);
    expect(r.rows[0]).toMatchObject({ interest: 1_000_000, principal: 7_884_879 });
    expect(Math.abs(r.rows[11]!.payment - 8_884_879)).toBeLessThanOrEqual(12);
    expect(r.totalPrincipal).toBe(100_000_000);
    expect(r.rows.at(-1)!.closing).toBe(0);
    // Tổng lãi lý thuyết 8.884.878,87 × 12 − 100.000.000 ≈ 6.618.546
    expect(Math.abs(r.totalInterest - 6_618_546)).toBeLessThanOrEqual(12);
  });
  it('lãi 0%: chia đều tiền gốc', () => {
    const r = buildSchedule({ principal: 1_000_000, months: 3, rate: 0, method: 'annuity' });
    expect(r.rows.map((x) => x.payment)).toEqual([333_333, 333_333, 333_334]);
    expect(r.totalInterest).toBe(0);
  });
  it('hết ưu đãi: tính lại số tiền trả đều cho dư nợ và số tháng còn lại', () => {
    const r = buildSchedule({
      principal: 100_000_000,
      months: 24,
      rate: 12,
      method: 'annuity',
      promoMonths: 12,
      promoRate: 6,
    });
    const p1 = Math.round(annuityPayment(100_000_000, 0.005, 24));
    expect(r.rows[0]!.payment).toBe(p1);
    const bal12 = r.rows[11]!.closing;
    const p2 = Math.round(annuityPayment(bal12, 0.01, 12));
    expect(r.rows[12]!.payment).toBe(p2);
    expect(p2).toBeGreaterThan(p1);
    expect(r.totalPrincipal).toBe(100_000_000);
  });
  it('vay dài 30 năm vẫn khớp tổng gốc', () => {
    const r = buildSchedule({ principal: 2_345_678_901, months: 360, rate: 9.5, method: 'annuity' });
    expect(r.totalPrincipal).toBe(2_345_678_901);
    expect(r.rows.every((x) => x.principal >= 0 && x.interest >= 0)).toBe(true);
  });
});

describe('validateLoan', () => {
  it('báo lỗi đầu vào', () => {
    expect(validateLoan({ principal: 0, months: 0, rate: -1, method: 'annuity' })).toEqual(['principal', 'months', 'rate']);
    expect(validateLoan({ principal: 1e6, months: 12, rate: 10, method: 'annuity', promoMonths: 12, promoRate: 5 })).toEqual([
      'promo',
    ]);
    expect(validateLoan({ principal: 1e6, months: 12, rate: 10, method: 'annuity', promoMonths: 6, promoRate: 5 })).toEqual([]);
  });
});
