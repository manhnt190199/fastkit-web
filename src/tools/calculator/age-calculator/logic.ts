/**
 * Tính tuổi: tuổi chính xác (năm/tháng/ngày), tổng số ngày/tuần/tháng, sinh nhật kế tiếp,
 * tuổi mụ và năm can chi theo âm lịch (ranh giới là Tết Nguyên đán, không phải 01/01).
 *
 * Quy ước sinh ngày 29/02: năm không nhuận coi sinh nhật là 28/02 (ngày cuối tháng 2) — cùng quy tắc
 * "không có ngày tương ứng thì lấy ngày cuối tháng" khi cộng tháng/năm.
 */
import { addYears, compare, dayNumber, diffYMD, weekday, type YMD } from '@/lib/calc-kit/date';
import { CHI, canChiYear, solarToLunar, MIN_YEAR as LUNAR_MIN, MAX_YEAR as LUNAR_MAX, type LunarDate } from '@/lib/vn/lunar';

export interface LunarAge {
  birth: LunarDate;
  asOf: LunarDate;
  /** Tuổi mụ = năm âm hiện tại − năm âm sinh + 1. */
  nominalAge: number;
  canChi: string;
  /** Chỉ số con giáp (0 = Tý … 11 = Hợi). */
  zodiac: number;
}

export interface AgeResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  weekRemainderDays: number;
  totalMonths: number;
  bornWeekday: number;
  nextBirthday: YMD;
  daysToNext: number;
  /** Tuổi sẽ tròn vào sinh nhật kế tiếp (hoặc hôm nay nếu hôm nay là sinh nhật). */
  turning: number;
  isBirthday: boolean;
  /** Sinh 29/02 và sinh nhật kế tiếp rơi vào năm không nhuận (đã lùi về 28/02). */
  leapShift: boolean;
  lunar: LunarAge | null;
}

export type AgeError = 'future';

const inLunarRange = (v: YMD) => v.y >= LUNAR_MIN && v.y <= LUNAR_MAX;

export function lunarAge(birth: YMD, asOf: YMD): LunarAge | null {
  if (!inLunarRange(birth) || !inLunarRange(asOf)) return null;
  const b = solarToLunar(birth.d, birth.m, birth.y);
  const a = solarToLunar(asOf.d, asOf.m, asOf.y);
  return {
    birth: b,
    asOf: a,
    nominalAge: a.year - b.year + 1,
    canChi: canChiYear(b.year),
    zodiac: (((b.year + 8) % 12) + 12) % 12,
  };
}

export function computeAge(birth: YMD, asOf: YMD): { ok: true; r: AgeResult } | { ok: false; error: AgeError } {
  if (compare(birth, asOf) > 0) return { ok: false, error: 'future' };
  const diff = diffYMD(birth, asOf);
  const totalDays = dayNumber(asOf) - dayNumber(birth);

  let k = asOf.y - birth.y;
  let next = addYears(birth, k);
  if (compare(next.date, asOf) < 0) {
    k += 1;
    next = addYears(birth, k);
  }
  const daysToNext = dayNumber(next.date) - dayNumber(asOf);
  return {
    ok: true,
    r: {
      years: diff.years,
      months: diff.months,
      days: diff.days,
      totalDays,
      totalWeeks: Math.floor(totalDays / 7),
      weekRemainderDays: totalDays % 7,
      totalMonths: diff.totalMonths,
      bornWeekday: weekday(birth),
      nextBirthday: next.date,
      daysToNext,
      turning: k,
      isBirthday: daysToNext === 0 && k > 0,
      leapShift: next.clamped,
      lunar: lunarAge(birth, asOf),
    },
  };
}

export { CHI };
