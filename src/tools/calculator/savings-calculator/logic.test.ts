import { describe, expect, it } from 'vitest';
import { addMonthsIso, daysBetween, isoToDays, monthlyPlan, simpleInterest, termDeposit } from './logic';

describe('ngày', () => {
  it('cộng tháng giữ ngày cuối tháng', () => {
    expect(addMonthsIso('2025-01-31', 1)).toBe('2025-02-28');
    expect(addMonthsIso('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonthsIso('2025-01-31', 2)).toBe('2025-03-31');
    expect(addMonthsIso('2025-11-15', 3)).toBe('2026-02-15');
    expect(addMonthsIso('2025-03-31', -1)).toBe('2025-02-28');
  });
  it('số ngày thực tế, năm nhuận', () => {
    expect(daysBetween('2025-01-01', '2026-01-01')).toBe(365);
    expect(daysBetween('2024-01-01', '2025-01-01')).toBe(366);
    expect(daysBetween('2025-01-01', '2025-07-01')).toBe(181);
    expect(daysBetween('2025-02-01', '2025-03-01')).toBe(28);
  });
  it('ngày không hợp lệ', () => {
    expect(isoToDays('2025-02-30')).toBeNull();
    expect(isoToDays('abc')).toBeNull();
  });
});

describe('lãi đơn theo ngày / 365', () => {
  it('100 triệu, 6%/năm, 365 ngày → 6.000.000', () => expect(simpleInterest(100_000_000, 6, 365)).toBe(6_000_000));
  it('366 ngày (năm nhuận) → 6.016.438', () => expect(simpleInterest(100_000_000, 6, 366)).toBe(6_016_438));
});

describe('gửi có kỳ hạn', () => {
  it('kỳ 6 tháng từ 01/01/2025: 181 ngày → lãi 2.975.342', () => {
    const r = termDeposit({ principal: 100_000_000, rate: 6, termMonths: 6, start: '2025-01-01', terms: 1, rollover: 'compound' });
    expect(r.rows[0]).toMatchObject({ from: '2025-01-01', to: '2025-07-01', days: 181, interest: 2_975_342 });
    expect(r.finalAmount).toBe(102_975_342);
    expect(r.maturity).toBe('2025-07-01');
  });
  it('tái tục gốc + lãi 2 kỳ: kỳ 2 tính trên 102.975.342 đ trong 184 ngày', () => {
    const r = termDeposit({ principal: 100_000_000, rate: 6, termMonths: 6, start: '2025-01-01', terms: 2, rollover: 'compound' });
    // 102.975.342 × 6% × 184 / 365 = 3.114.651,44
    expect(r.rows[1]).toMatchObject({ opening: 102_975_342, days: 184, interest: 3_114_651 });
    expect(r.totalInterest).toBe(6_089_993);
    expect(r.finalAmount).toBe(106_089_993);
    expect(r.totalDays).toBe(365);
  });
  it('tái tục chỉ gốc (rút lãi): mỗi kỳ tính trên gốc ban đầu', () => {
    const r = termDeposit({ principal: 100_000_000, rate: 6, termMonths: 6, start: '2025-01-01', terms: 2, rollover: 'principal' });
    expect(r.rows[1]).toMatchObject({ opening: 100_000_000, interest: 3_024_658 });
    expect(r.totalInterest).toBe(2_975_342 + 3_024_658);
    expect(r.finalAmount).toBe(106_000_000);
  });
  it('kỳ hạn bắt đầu 31/01 không bị trôi ngày', () => {
    const r = termDeposit({ principal: 1_000_000, rate: 5, termMonths: 1, start: '2025-01-31', terms: 3, rollover: 'compound' });
    expect(r.rows.map((x) => x.to)).toEqual(['2025-02-28', '2025-03-31', '2025-04-30']);
    expect(r.rows.map((x) => x.days)).toEqual([28, 31, 30]);
  });
});

describe('gửi góp hằng tháng', () => {
  it('1 triệu/tháng, 3 tháng, 6%: lãi 14.795 + 9.699 + 5.096', () => {
    const r = monthlyPlan({ initial: 0, monthly: 1_000_000, months: 3, rate: 6, start: '2025-01-01' });
    expect(r.maturity).toBe('2025-04-01');
    expect(r.rows.map((x) => x.days)).toEqual([90, 59, 31]);
    expect(r.rows.map((x) => x.interest)).toEqual([14_795, 9_699, 5_096]);
    expect(r.totalDeposit).toBe(3_000_000);
    expect(r.totalInterest).toBe(29_590);
    expect(r.finalAmount).toBe(3_029_590);
  });
  it('tiền gửi ban đầu cộng vào lần góp đầu', () => {
    const r = monthlyPlan({ initial: 10_000_000, monthly: 1_000_000, months: 12, rate: 6, start: '2025-01-01' });
    expect(r.rows[0]!.amount).toBe(11_000_000);
    expect(r.rows[0]!.interest).toBe(660_000); // 11 triệu × 6% × 365/365
    expect(r.totalDeposit).toBe(22_000_000);
  });
  it('chỉ gửi ban đầu, không góp → giống gửi một lần', () => {
    const r = monthlyPlan({ initial: 100_000_000, monthly: 0, months: 12, rate: 6, start: '2025-01-01' });
    expect(r.rows).toHaveLength(1);
    expect(r.totalInterest).toBe(6_000_000);
  });
});
