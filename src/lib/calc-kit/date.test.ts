import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  addYears,
  countWorkingDays,
  dayNumber,
  diffYMD,
  fmtDate,
  fmtDateLong,
  fromDayNumber,
  isLeap,
  parseIso,
  toIso,
  weekday,
} from './date';

const d = (s: string) => parseIso(s)!;

describe('ISO, số ngày, thứ', () => {
  it('đọc/ghi ISO và loại ngày không tồn tại', () => {
    expect(parseIso('2024-02-29')).toEqual({ y: 2024, m: 2, d: 29 });
    expect(parseIso('2023-02-29')).toBeNull();
    expect(parseIso('2026-13-01')).toBeNull();
    expect(parseIso('07/12/2026')).toBeNull();
    expect(toIso({ y: 5, m: 1, d: 2 })).toBe('0005-01-02');
  });
  it('số ngày qua lại', () => {
    expect(dayNumber(d('1970-01-01'))).toBe(0);
    expect(dayNumber(d('2000-03-01')) - dayNumber(d('2000-02-28'))).toBe(2);
    expect(dayNumber(d('1900-03-01')) - dayNumber(d('1900-02-28'))).toBe(1);
    for (const s of ['0001-01-01', '1899-12-31', '2024-02-29', '9999-12-31']) expect(toIso(fromDayNumber(dayNumber(d(s))))).toBe(s);
  });
  it('thứ trong tuần', () => {
    expect(weekday(d('2026-12-07'))).toBe(1); // Thứ Hai
    expect(weekday(d('1975-04-30'))).toBe(3); // Thứ Tư
    expect(weekday(d('1945-09-02'))).toBe(0); // Chủ nhật
    expect(fmtDateLong(d('2026-12-07'), 'vi')).toBe('Thứ Hai, 07/12/2026');
    expect(fmtDateLong(d('2026-12-07'), 'en')).toBe('Monday, 7 December 2026');
    expect(fmtDate(d('2026-01-05'), 'vi')).toBe('05/01/2026');
  });
  it('năm nhuận', () => {
    expect([1900, 2000, 2024, 2026].map(isLeap)).toEqual([false, true, true, false]);
  });
});

describe('cộng ngày/tháng/năm', () => {
  it('cộng ngày qua cuối năm', () => expect(toIso(addDays(d('2026-12-25'), 10))).toBe('2027-01-04'));
  it('31/01 + 1 tháng → cuối tháng 2', () => {
    expect(addMonths(d('2026-01-31'), 1)).toEqual({ date: d('2026-02-28'), clamped: true });
    expect(addMonths(d('2024-01-31'), 1)).toEqual({ date: d('2024-02-29'), clamped: true });
    expect(toIso(addMonths(d('2026-01-31'), 2).date)).toBe('2026-03-31');
    expect(toIso(addMonths(d('2026-03-31'), -1).date)).toBe('2026-02-28');
    expect(toIso(addMonths(d('2026-11-15'), 3).date)).toBe('2027-02-15');
    expect(toIso(addMonths(d('2026-01-15'), -13).date)).toBe('2024-12-15');
  });
  it('29/02 + 1 năm → 28/02', () => {
    expect(addYears(d('2024-02-29'), 1)).toEqual({ date: d('2025-02-28'), clamped: true });
    expect(addYears(d('2024-02-29'), 4).clamped).toBe(false);
  });
});

describe('diffYMD', () => {
  it('ví dụ tính tay', () => {
    expect(diffYMD(d('1990-05-15'), d('2026-12-07'))).toEqual({ years: 36, months: 6, days: 22, totalMonths: 438 });
    expect(diffYMD(d('2026-01-31'), d('2026-02-28'))).toMatchObject({ years: 0, months: 1, days: 0 });
    expect(diffYMD(d('2026-01-31'), d('2026-03-01'))).toMatchObject({ months: 1, days: 1 });
    expect(diffYMD(d('2024-02-29'), d('2025-02-28'))).toMatchObject({ years: 1, months: 0, days: 0 });
    expect(diffYMD(d('2024-02-29'), d('2025-02-27'))).toMatchObject({ years: 0, months: 11, days: 29 });
    expect(diffYMD(d('2026-12-07'), d('2026-12-07'))).toMatchObject({ years: 0, months: 0, days: 0 });
    expect(diffYMD(d('2025-12-31'), d('2026-01-01'))).toMatchObject({ years: 0, months: 0, days: 1 });
  });
});

describe('ngày làm việc', () => {
  it('một tuần đủ', () => {
    // 07/12/2026 Thứ Hai → 13/12/2026 Chủ nhật
    expect(countWorkingDays(d('2026-12-07'), d('2026-12-13'))).toBe(5);
    expect(countWorkingDays(d('2026-12-07'), d('2026-12-13'), true)).toBe(6);
  });
  it('tháng 12/2026 có 23 ngày làm việc (T2–T6)', () => {
    expect(countWorkingDays(d('2026-12-01'), d('2026-12-31'))).toBe(23);
    expect(countWorkingDays(d('2026-12-01'), d('2026-12-31'), true)).toBe(27);
  });
  it('trùng ngày cuối tuần, đảo ngược, ngày lễ', () => {
    expect(countWorkingDays(d('2026-12-12'), d('2026-12-13'))).toBe(0);
    expect(countWorkingDays(d('2026-12-13'), d('2026-12-12'))).toBe(0);
    expect(countWorkingDays(d('2026-12-07'), d('2026-12-11'), false, (v) => v.d === 8)).toBe(4);
  });
  it('khớp đếm thủ công trên khoảng dài', () => {
    const a = d('2023-03-17');
    const b = d('2025-08-09');
    let manual = 0;
    for (let n = dayNumber(a); n <= dayNumber(b); n++) {
      const w = weekday(fromDayNumber(n));
      if (w !== 0 && w !== 6) manual++;
    }
    expect(countWorkingDays(a, b)).toBe(manual);
  });
});
