/**
 * Tính ngày: khoảng cách giữa hai ngày, cộng/trừ ngày–tuần–tháng–năm–ngày làm việc.
 *
 * Ngày lễ (tuỳ chọn): chỉ loại các ngày lễ có ngày cố định — 01/01, 30/04, 01/05, 02/09 dương lịch và
 * Giỗ Tổ Hùng Vương 10/03 âm lịch. KHÔNG tự loại Tết Nguyên đán, ngày nghỉ liền kề Quốc khánh, ngày nghỉ bù
 * hay hoán đổi vì các ngày này do Chính phủ công bố từng năm.
 */
import { addDays, addMonths, compare, countWorkingDays, dayNumber, diffYMD, fromDayNumber, weekday, type YMD } from '@/lib/calc-kit/date';
import { lunarToSolar, MIN_YEAR as LUNAR_MIN, MAX_YEAR as LUNAR_MAX } from '@/lib/vn/lunar';

export const FIXED_SOLAR_HOLIDAYS: [number, number][] = [
  [1, 1],
  [4, 30],
  [5, 1],
  [9, 2],
];

const hungKingsCache = new Map<number, YMD | null>();

/** Ngày dương lịch của Giỗ Tổ Hùng Vương (10/3 âm lịch) trong năm dương lịch y. */
export function hungKingsDay(y: number): YMD | null {
  if (hungKingsCache.has(y)) return hungKingsCache.get(y)!;
  let v: YMD | null = null;
  if (y >= LUNAR_MIN && y <= LUNAR_MAX) {
    const r = lunarToSolar({ day: 10, month: 3, year: y, leap: false });
    if (r.ok) v = { y: r.date.year, m: r.date.month, d: r.date.day };
  }
  hungKingsCache.set(y, v);
  return v;
}

export function isFixedHoliday(v: YMD): boolean {
  if (FIXED_SOLAR_HOLIDAYS.some(([m, d]) => v.m === m && v.d === d)) return true;
  const h = hungKingsDay(v.y);
  return !!h && h.m === v.m && h.d === v.d;
}

export interface WorkOpts {
  /** Thứ Bảy là ngày làm việc. */
  saturday: boolean;
  /** Loại các ngày lễ cố định (xem đầu file). */
  holidays: boolean;
}

export function isWorkingDay(v: YMD, o: WorkOpts): boolean {
  const w = weekday(v);
  if (w === 0 || (w === 6 && !o.saturday)) return false;
  return !(o.holidays && isFixedHoliday(v));
}

export interface BetweenResult {
  /** Số ngày (đã cộng 1 nếu tính cả ngày đầu). */
  days: number;
  /** b trước a. */
  reversed: boolean;
  weeks: number;
  weekRemainder: number;
  years: number;
  months: number;
  remDays: number;
  workingDays: number;
  /** Số ngày cuối tuần + ngày lễ (không làm việc) trong khoảng. */
  offDays: number;
}

/**
 * Khoảng cách giữa hai ngày. `inclusive` = tính cả ngày bắt đầu và ngày kết thúc (VD 01/12 → 31/12 = 31 ngày);
 * mặc định chỉ tính hiệu (30 ngày). Ngày làm việc đếm trên cùng khoảng: inclusive → [đầu, cuối], ngược lại (đầu, cuối].
 */
export function between(a: YMD, b: YMD, inclusive: boolean, o: WorkOpts): BetweenResult {
  const reversed = compare(b, a) < 0;
  const lo = reversed ? b : a;
  const hi = reversed ? a : b;
  const diff = dayNumber(hi) - dayNumber(lo);
  const days = diff + (inclusive ? 1 : 0);
  const ymd = diffYMD(lo, hi);
  const from = inclusive ? lo : addDays(lo, 1);
  const workingDays =
    compare(from, hi) > 0 ? 0 : countWorkingDays(from, hi, o.saturday, o.holidays ? isFixedHoliday : undefined);
  return {
    days,
    reversed,
    weeks: Math.floor(days / 7),
    weekRemainder: days % 7,
    years: ymd.years,
    months: ymd.months,
    remDays: ymd.days,
    workingDays,
    offDays: days - workingDays,
  };
}

export type AddUnit = 'days' | 'weeks' | 'months' | 'years' | 'workdays';

export const MAX_WORKDAYS = 100_000;

export interface AddResult {
  date: YMD;
  /** Cộng tháng/năm phải lùi về ngày cuối tháng (VD 31/01 + 1 tháng). */
  clamped: boolean;
}

/** Cộng (amount > 0) hoặc trừ (amount < 0). Ngày làm việc: bỏ qua ngày nghỉ, ngày gốc không tính. */
export function addToDate(base: YMD, amount: number, unit: AddUnit, o: WorkOpts): AddResult | null {
  if (!Number.isInteger(amount)) return null;
  let r: AddResult;
  if (unit === 'days') r = { date: addDays(base, amount), clamped: false };
  else if (unit === 'weeks') r = { date: addDays(base, amount * 7), clamped: false };
  else if (unit === 'months') r = addMonths(base, amount);
  else if (unit === 'years') r = addMonths(base, amount * 12);
  else {
    if (Math.abs(amount) > MAX_WORKDAYS) return null;
    const step = amount < 0 ? -1 : 1;
    let dn = dayNumber(base);
    let left = Math.abs(amount);
    while (left > 0) {
      dn += step;
      if (isWorkingDay(fromDayNumber(dn), o)) left--;
    }
    r = { date: fromDayNumber(dn), clamped: false };
  }
  return r.date.y >= 1 && r.date.y <= 9999 ? r : null;
}
