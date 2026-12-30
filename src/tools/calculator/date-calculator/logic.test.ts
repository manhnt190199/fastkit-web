import { describe, expect, it } from 'vitest';
import { parseIso, toIso } from '@/lib/calc-kit/date';
import { addToDate, between, hungKingsDay, isFixedHoliday } from './logic';

const d = (s: string) => parseIso(s)!;
const NO = { saturday: false, holidays: false };
const HOL = { saturday: false, holidays: true };

describe('khoảng cách hai ngày', () => {
  it('cả tháng 12/2026', () => {
    const r = between(d('2026-12-01'), d('2026-12-31'), false, NO);
    expect(r.days).toBe(30);
    expect(r.workingDays).toBe(22); // 02/12 → 31/12
    const inc = between(d('2026-12-01'), d('2026-12-31'), true, NO);
    expect(inc.days).toBe(31);
    expect(inc.workingDays).toBe(23);
    expect(inc.offDays).toBe(8);
    expect([inc.weeks, inc.weekRemainder]).toEqual([4, 3]);
  });
  it('qua năm nhuận', () => {
    expect(between(d('2024-01-01'), d('2025-01-01'), false, NO).days).toBe(366);
    expect(between(d('2023-01-01'), d('2024-01-01'), false, NO).days).toBe(365);
    expect(between(d('2024-02-28'), d('2024-03-01'), false, NO).days).toBe(2);
    expect(between(d('2023-02-28'), d('2023-03-01'), false, NO).days).toBe(1);
  });
  it('ngày kết thúc trước ngày bắt đầu → đảo, vẫn ra số dương', () => {
    const r = between(d('2026-12-31'), d('2026-12-01'), false, NO);
    expect(r.reversed).toBe(true);
    expect(r.days).toBe(30);
  });
  it('cùng một ngày', () => {
    expect(between(d('2026-12-07'), d('2026-12-07'), false, NO)).toMatchObject({ days: 0, workingDays: 0 });
    expect(between(d('2026-12-07'), d('2026-12-07'), true, NO)).toMatchObject({ days: 1, workingDays: 1 });
  });
  it('năm/tháng/ngày', () => {
    expect(between(d('2026-01-31'), d('2026-03-01'), false, NO)).toMatchObject({ years: 0, months: 1, remDays: 1 });
  });
  it('trừ ngày lễ cố định', () => {
    // 27/04/2026 (T2) → 01/05/2026 (T6): 30/4 và 1/5 là ngày lễ
    expect(between(d('2026-04-27'), d('2026-05-01'), true, NO).workingDays).toBe(5);
    expect(between(d('2026-04-27'), d('2026-05-01'), true, HOL).workingDays).toBe(3);
    // Giỗ Tổ 10/3 âm lịch năm 2025 là Thứ Hai 07/04/2025
    expect(between(d('2025-04-07'), d('2025-04-11'), true, HOL).workingDays).toBe(4);
  });
});

describe('Giỗ Tổ Hùng Vương', () => {
  it('10/3 âm lịch', () => {
    expect(hungKingsDay(2025)).toEqual(d('2025-04-07'));
    expect(hungKingsDay(2026)).toEqual(d('2026-04-26'));
    expect(isFixedHoliday(d('2026-09-02'))).toBe(true);
    expect(isFixedHoliday(d('2026-09-03'))).toBe(false);
    expect(hungKingsDay(1800)).toBeNull();
  });
});

describe('cộng trừ ngày', () => {
  const add = (s: string, n: number, u: Parameters<typeof addToDate>[2], o = NO) => addToDate(d(s), n, u, o)!;
  it('ngày, tuần', () => {
    expect(toIso(add('2024-01-01', 365, 'days').date)).toBe('2024-12-31');
    expect(toIso(add('2026-12-07', -7, 'days').date)).toBe('2026-11-30');
    expect(toIso(add('2026-12-07', 4, 'weeks').date)).toBe('2027-01-04');
  });
  it('tháng, năm lùi về cuối tháng', () => {
    expect(add('2026-01-31', 1, 'months')).toEqual({ date: d('2026-02-28'), clamped: true });
    expect(add('2024-01-31', 1, 'months')).toEqual({ date: d('2024-02-29'), clamped: true });
    expect(add('2026-05-31', -1, 'months').date).toEqual(d('2026-04-30'));
    expect(add('2024-02-29', 1, 'years').date).toEqual(d('2025-02-28'));
    expect(add('2024-02-29', -1, 'years').date).toEqual(d('2023-02-28'));
    expect(add('2026-12-07', 18, 'months').date).toEqual(d('2028-06-07'));
  });
  it('ngày làm việc', () => {
    expect(add('2026-12-11', 1, 'workdays').date).toEqual(d('2026-12-14'));
    expect(add('2026-12-14', -1, 'workdays').date).toEqual(d('2026-12-11'));
    expect(add('2026-12-11', 1, 'workdays', { saturday: true, holidays: false }).date).toEqual(d('2026-12-12'));
    expect(add('2026-04-24', 5, 'workdays', HOL).date).toEqual(d('2026-05-05'));
    expect(add('2026-12-07', 0, 'workdays').date).toEqual(d('2026-12-07'));
  });
  it('ngoài phạm vi / không nguyên → null', () => {
    expect(addToDate(d('9999-12-31'), 1, 'days', NO)).toBeNull();
    expect(addToDate(d('2026-12-07'), 1.5, 'days', NO)).toBeNull();
    expect(addToDate(d('2026-12-07'), 200_000, 'workdays', NO)).toBeNull();
  });
});
