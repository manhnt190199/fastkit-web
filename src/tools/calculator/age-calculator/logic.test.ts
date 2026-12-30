import { describe, expect, it } from 'vitest';
import { parseIso } from '@/lib/calc-kit/date';
import { computeAge, lunarAge } from './logic';

const d = (s: string) => parseIso(s)!;
const age = (b: string, a: string) => {
  const r = computeAge(d(b), d(a));
  if (!r.ok) throw new Error(r.error);
  return r.r;
};

describe('tuổi chính xác', () => {
  it('ví dụ tính tay', () => {
    const r = age('1990-05-15', '2026-12-07');
    expect([r.years, r.months, r.days]).toEqual([36, 6, 22]);
    expect(r.totalDays).toBe(13_355);
    expect(r.totalWeeks).toBe(1907);
    expect(r.weekRemainderDays).toBe(6);
    expect(r.totalMonths).toBe(438);
    expect(r.bornWeekday).toBe(2); // 15/05/1990 là Thứ Ba
    expect(r.nextBirthday).toEqual(d('2027-05-15'));
    expect(r.daysToNext).toBe(159);
    expect(r.turning).toBe(37);
  });
  it('hôm nay là sinh nhật', () => {
    const r = age('2000-12-07', '2026-12-07');
    expect(r.isBirthday).toBe(true);
    expect(r.years).toBe(26);
    expect(r.daysToNext).toBe(0);
    expect(r.turning).toBe(26);
  });
  it('trước sinh nhật một ngày', () => {
    const r = age('2000-12-08', '2026-12-07');
    expect([r.years, r.months, r.days]).toEqual([25, 11, 29]);
    expect(r.daysToNext).toBe(1);
  });
  it('sinh ngày 29/02: năm không nhuận lấy 28/02', () => {
    const r = age('2000-02-29', '2026-12-07');
    expect(r.nextBirthday).toEqual(d('2027-02-28'));
    expect(r.leapShift).toBe(true);
    expect(r.daysToNext).toBe(83);
    expect(age('2000-02-29', '2027-02-28').years).toBe(27);
    expect(age('2000-02-29', '2027-02-27').years).toBe(26);
    expect(age('2000-02-29', '2028-02-29').leapShift).toBe(false);
  });
  it('ngày sinh sau ngày tính → lỗi', () => {
    expect(computeAge(d('2027-01-01'), d('2026-12-07'))).toEqual({ ok: false, error: 'future' });
  });
  it('sinh hôm nay', () => {
    const r = age('2026-12-07', '2026-12-07');
    expect([r.years, r.months, r.days, r.totalDays]).toEqual([0, 0, 0, 0]);
    expect(r.isBirthday).toBe(false);
  });
});

describe('tuổi mụ, can chi (ranh giới Tết)', () => {
  it('sinh 20/01/1990 (trước Tết Canh Ngọ 27/01/1990) thuộc năm Kỷ Tỵ', () => {
    const l = lunarAge(d('1990-01-20'), d('2026-12-07'))!;
    expect(l.birth.year).toBe(1989);
    expect(l.canChi).toBe('Kỷ Tỵ');
    expect(l.zodiac).toBe(5);
    expect(l.nominalAge).toBe(38);
  });
  it('sinh sau Tết 1990 → Canh Ngọ', () => {
    const l = lunarAge(d('1990-01-27'), d('2026-12-07'))!;
    expect(l.birth.year).toBe(1990);
    expect(l.canChi).toBe('Canh Ngọ');
    expect(l.nominalAge).toBe(37);
  });
  it('tuổi mụ tăng khi qua Tết (Tết Bính Ngọ 17/02/2026)', () => {
    expect(lunarAge(d('1990-05-15'), d('2026-02-16'))!.nominalAge).toBe(36);
    expect(lunarAge(d('1990-05-15'), d('2026-02-17'))!.nominalAge).toBe(37);
  });
  it('ngoài phạm vi âm lịch → null', () => {
    expect(lunarAge(d('1850-01-01'), d('2026-12-07'))).toBeNull();
  });
});
