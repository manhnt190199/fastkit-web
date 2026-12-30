/**
 * Ngày dương lịch thuần (không múi giờ): mọi phép tính dựa trên "số ngày" kể từ 01/01/1970 (UTC),
 * nên không bị lệch vì giờ mùa hè hay múi giờ của trình duyệt.
 */
import type { Loc } from './number';

export interface YMD {
  y: number;
  m: number;
  d: number;
}

export const MIN_YEAR = 1;
export const MAX_YEAR = 9999;

export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysInMonth(y: number, m: number): number {
  return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] ?? 0;
}

export function isValidYMD(v: YMD): boolean {
  return (
    [v.y, v.m, v.d].every(Number.isInteger) &&
    v.y >= MIN_YEAR &&
    v.y <= MAX_YEAR &&
    v.m >= 1 &&
    v.m <= 12 &&
    v.d >= 1 &&
    v.d <= daysInMonth(v.y, v.m)
  );
}

/** "2026-12-07" → {y,m,d}; null nếu sai định dạng hoặc ngày không tồn tại. */
export function parseIso(s: string): YMD | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s ?? '').trim());
  if (!m) return null;
  const v = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  return isValidYMD(v) ? v : null;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

export const toIso = (v: YMD) => `${pad(v.y, 4)}-${pad(v.m)}-${pad(v.d)}`;

/** Số ngày kể từ 01/01/1970. */
export function dayNumber(v: YMD): number {
  const t = new Date(0);
  t.setUTCFullYear(v.y, v.m - 1, v.d); // setUTCFullYear đúng cả với năm < 100
  return Math.round(t.getTime() / 86_400_000);
}

export function fromDayNumber(n: number): YMD {
  const t = new Date(n * 86_400_000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

/** 0 = Chủ nhật … 6 = Thứ Bảy. */
export function weekday(v: YMD): number {
  return (((dayNumber(v) + 4) % 7) + 7) % 7; // 01/01/1970 là Thứ Năm
}

export const compare = (a: YMD, b: YMD) => dayNumber(a) - dayNumber(b);

export const addDays = (v: YMD, n: number) => fromDayNumber(dayNumber(v) + n);

/**
 * Cộng tháng, luôn tính từ ngày gốc. Nếu tháng đích không có ngày tương ứng thì lấy ngày cuối tháng
 * (31/01 + 1 tháng = 28/02 hoặc 29/02). `clamped` = true khi đã phải lùi về cuối tháng.
 */
export function addMonths(v: YMD, n: number): { date: YMD; clamped: boolean } {
  const idx = v.y * 12 + (v.m - 1) + n;
  const y = Math.floor(idx / 12);
  const m = idx - y * 12 + 1;
  const dim = daysInMonth(y, m);
  return { date: { y, m, d: Math.min(v.d, dim) }, clamped: v.d > dim };
}

export const addYears = (v: YMD, n: number) => addMonths(v, n * 12);

/**
 * Khoảng cách năm/tháng/ngày từ `from` tới `to` (from ≤ to): số tháng tròn lớn nhất sao cho
 * from + tháng ≤ to (cộng tháng theo quy tắc lùi về cuối tháng), phần còn lại là ngày.
 */
export function diffYMD(from: YMD, to: YMD): { years: number; months: number; days: number; totalMonths: number } {
  let months = (to.y - from.y) * 12 + (to.m - from.m);
  while (months > 0 && compare(addMonths(from, months).date, to) > 0) months--;
  const days = dayNumber(to) - dayNumber(addMonths(from, months).date);
  return { years: Math.floor(months / 12), months: months % 12, days, totalMonths: months };
}

/**
 * Đếm ngày làm việc trong đoạn [a, b] (tính cả hai đầu, a ≤ b). Mặc định nghỉ Thứ Bảy và Chủ nhật;
 * `saturday` = true coi Thứ Bảy là ngày làm việc. `isHoliday` (tuỳ chọn) loại thêm ngày nghỉ lễ.
 */
export function countWorkingDays(a: YMD, b: YMD, saturday = false, isHoliday?: (v: YMD) => boolean): number {
  const start = dayNumber(a);
  const end = dayNumber(b);
  if (end < start) return 0;
  const isWork = (dn: number) => {
    const w = (((dn + 4) % 7) + 7) % 7;
    return w !== 0 && (saturday || w !== 6);
  };
  const total = end - start + 1;
  const weeks = Math.floor(total / 7);
  let count = weeks * (saturday ? 6 : 5);
  for (let dn = start + weeks * 7; dn <= end; dn++) if (isWork(dn)) count++;
  if (isHoliday) {
    for (let dn = start; dn <= end; dn++) if (isWork(dn) && isHoliday(fromDayNumber(dn))) count--;
  }
  return count;
}

const WD_VI = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const WD_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const weekdayName = (w: number, locale: Loc) => (locale === 'vi' ? WD_VI : WD_EN)[w] ?? '';

/** vi "07/12/2026", en "7 December 2026". */
export function fmtDate(v: YMD, locale: Loc): string {
  return locale === 'vi' ? `${pad(v.d)}/${pad(v.m)}/${v.y}` : `${v.d} ${MONTH_EN[v.m - 1]} ${v.y}`;
}

/** vi "Thứ Hai, 07/12/2026", en "Monday, 7 December 2026". */
export function fmtDateLong(v: YMD, locale: Loc): string {
  return `${weekdayName(weekday(v), locale)}, ${fmtDate(v, locale)}`;
}

/** Hôm nay theo giờ máy người dùng. */
export function today(now = new Date()): YMD {
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}
