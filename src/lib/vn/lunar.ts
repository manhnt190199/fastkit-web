/**
 * Âm lịch Việt Nam — thuật toán thiên văn của Hồ Ngọc Đức (tính điểm Sóc và Trung khí),
 * múi giờ GMT+7. Độ chính xác được tác giả công bố cho giai đoạn 1800–2199; FastKit giới hạn 1900–2199.
 *
 * Quy ước: tháng 11 âm lịch luôn chứa ngày Đông chí; năm có 13 tháng thì tháng nhuận là tháng
 * đầu tiên (kể từ sau tháng 11) không chứa Trung khí.
 */

export const TIME_ZONE = 7;
export const MIN_YEAR = 1900;
export const MAX_YEAR = 2199;

const INT = Math.floor;
const PI = Math.PI;

export interface SolarDate {
  day: number;
  month: number;
  year: number;
}

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  leap: boolean;
}

/** Số ngày Julius của một ngày dương lịch (lịch Gregory sau 15/10/1582). */
export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  return jd;
}

export function jdToDate(jd: number): SolarDate {
  let b: number;
  let c: number;
  if (jd > 2299160) {
    const a = jd + 32044;
    b = INT((4 * a + 3) / 146097);
    c = a - INT((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  return {
    day: e - INT((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * INT(m / 10),
    year: b * 100 + d - 4800 + INT(m / 10),
  };
}

/** Thời điểm Sóc (trăng mới) thứ k tính từ 1/1/1900 (ngày Julius, giờ UT). */
function newMoon(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Jd1 + C1 - deltat;
}

/** Kinh độ Mặt Trời (radian, 0..2π) tại thời điểm jdn. */
function sunLongitude(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * INT(L / (PI * 2));
  return L;
}

/** Cung Trung khí (0..11) chứa thời điểm bắt đầu ngày dayNumber theo giờ địa phương. */
function getSunLongitude(dayNumber: number, timeZone: number): number {
  return INT((sunLongitude(dayNumber - 0.5 - timeZone / 24) / PI) * 6);
}

function getNewMoonDay(k: number, timeZone: number): number {
  return INT(newMoon(k) + 0.5 + timeZone / 24);
}

/** Ngày bắt đầu tháng 11 âm lịch (tháng chứa Đông chí) của năm yy. */
function getLunarMonth11(yy: number, timeZone: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  if (getSunLongitude(nm, timeZone) >= 9) nm = getNewMoonDay(k - 1, timeZone);
  return nm;
}

/** Vị trí tháng nhuận (tính từ sau tháng 11) trong năm có 13 tháng. */
function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  let last: number;
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/** Số thứ tự tháng nhuận ứng với leapOff: 1 → tháng 11, 2 → tháng 12, 3 → tháng 1 (Giêng)… */
const leapOffToMonth = (leapOff: number) => ((leapOff + 9) % 12) + 1;

export function solarToLunar(dd: number, mm: number, yy: number, timeZone = TIME_ZONE): LunarDate {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k, timeZone);
  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let leap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) leap = true;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap };
}

export type LunarToSolarError = 'leapNotExist' | 'dayOutOfRange' | 'invalid';

/** Tìm ngày bắt đầu (JD) của tháng âm; null nếu tháng nhuận không tồn tại. */
function lunarMonthStart(lunarMonth: number, lunarYear: number, leap: boolean, timeZone: number): number | null {
  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone);
    b11 = getLunarMonth11(lunarYear, timeZone);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone);
    b11 = getLunarMonth11(lunarYear + 1, timeZone);
  }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lunarMonth - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZone);
    const leapMonth = leapOffToMonth(leapOff);
    if (leap && lunarMonth !== leapMonth) return null;
    if (leap || off >= leapOff) off += 1;
  } else if (leap) return null;
  return getNewMoonDay(k + off, timeZone);
}

/** Số ngày của tháng âm (29 hoặc 30); null nếu tháng không tồn tại. */
export function lunarMonthLength(lunarMonth: number, lunarYear: number, leap: boolean, timeZone = TIME_ZONE): number | null {
  const start = lunarMonthStart(lunarMonth, lunarYear, leap, timeZone);
  if (start == null) return null;
  // Ngày đầu tháng kế tiếp = trăng mới tiếp theo.
  const k = INT((start + 15 - 2415021.076998695) / 29.530588853);
  let next = getNewMoonDay(k, timeZone);
  if (next <= start) next = getNewMoonDay(k + 1, timeZone);
  return next - start;
}

export function lunarToSolar(
  lunar: LunarDate,
  timeZone = TIME_ZONE,
): { ok: true; date: SolarDate } | { ok: false; error: LunarToSolarError } {
  const { day, month, year, leap } = lunar;
  if (![day, month, year].every(Number.isInteger) || month < 1 || month > 12 || day < 1 || day > 30)
    return { ok: false, error: 'invalid' };
  const start = lunarMonthStart(month, year, leap, timeZone);
  if (start == null) return { ok: false, error: 'leapNotExist' };
  const len = lunarMonthLength(month, year, leap, timeZone)!;
  if (day > len) return { ok: false, error: 'dayOutOfRange' };
  return { ok: true, date: jdToDate(start + day - 1) };
}

/** Tháng nhuận của năm âm lịch (1–12), 0 nếu năm không nhuận. */
export function getLeapMonth(lunarYear: number, timeZone = TIME_ZONE): number {
  // Khoảng tháng 11 năm trước → tháng 11 năm nay chứa tháng 1–10 của năm âm lịch.
  const a = getLunarMonth11(lunarYear - 1, timeZone);
  const b = getLunarMonth11(lunarYear, timeZone);
  if (b - a > 365) {
    const m = leapOffToMonth(getLeapMonthOffset(a, timeZone));
    if (m <= 10) return m;
  }
  // Khoảng tháng 11 năm nay → năm sau chứa tháng 11, 12 của năm âm lịch.
  const c = getLunarMonth11(lunarYear + 1, timeZone);
  if (c - b > 365) {
    const m = leapOffToMonth(getLeapMonthOffset(b, timeZone));
    if (m >= 11) return m;
  }
  return 0;
}

// ───────────── Can chi, tiết khí, giờ hoàng đạo ─────────────

export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const CHI_EN = ['Rat', 'Ox', 'Tiger', 'Cat', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

/** 24 tiết khí, bắt đầu từ Xuân phân (kinh độ Mặt Trời 0°), mỗi tiết 15°. */
export const TIET_KHI = [
  'Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng',
  'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ',
  'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết',
  'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập',
];

export const LUNAR_MONTH_NAMES = [
  'Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười một', 'Chạp',
];

export function canChiYear(lunarYear: number): string {
  return `${CAN[(((lunarYear + 6) % 10) + 10) % 10]} ${CHI[(((lunarYear + 8) % 12) + 12) % 12]}`;
}

/** Can chi tháng âm (tháng nhuận dùng chung can chi với tháng chính). */
export function canChiMonth(lunarMonth: number, lunarYear: number): string {
  return `${CAN[(lunarYear * 12 + lunarMonth + 3) % 10]} ${CHI[(lunarMonth + 1) % 12]}`;
}

export function canChiDay(jd: number): string {
  return `${CAN[(jd + 9) % 10]} ${CHI[(jd + 1) % 12]}`;
}

/** Tiết khí đang hiệu lực vào cuối ngày (giờ Việt Nam). */
export function tietKhi(jd: number, timeZone = TIME_ZONE): string {
  return TIET_KHI[INT((sunLongitude(jd + 1 - 0.5 - timeZone / 24) / PI) * 12)]!;
}

const GIO_HD = ['110100101100', '001101001011', '110011010010', '101100110100', '001011001101', '010010110011'];

/** Giờ hoàng đạo của ngày: danh sách { chi, from, to } (giờ đồng hồ). */
export function gioHoangDao(jd: number): { chi: string; from: number; to: number }[] {
  const pattern = GIO_HD[((jd + 1) % 12) % 6]!;
  const out: { chi: string; from: number; to: number }[] = [];
  for (let i = 0; i < 12; i++) {
    if (pattern[i] === '1') out.push({ chi: CHI[i]!, from: (i * 2 + 23) % 24, to: (i * 2 + 1) % 24 });
  }
  return out;
}

export interface DayInfo {
  solar: SolarDate;
  lunar: LunarDate;
  jd: number;
  /** 0 = Chủ nhật … 6 = Thứ bảy. */
  weekday: number;
  canChiDay: string;
  canChiMonth: string;
  canChiYear: string;
  tietKhi: string;
  gioHoangDao: { chi: string; from: number; to: number }[];
  lunarMonthDays: number;
}

export function isValidSolar(d: number, m: number, y: number): boolean {
  if (![d, m, y].every(Number.isInteger) || m < 1 || m > 12 || d < 1) return false;
  return d <= daysInSolarMonth(m, y);
}

export function daysInSolarMonth(m: number, y: number): number {
  return [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;
}

export function dayInfo(solar: SolarDate, timeZone = TIME_ZONE): DayInfo {
  const jd = jdFromDate(solar.day, solar.month, solar.year);
  const lunar = solarToLunar(solar.day, solar.month, solar.year, timeZone);
  return {
    solar,
    lunar,
    jd,
    weekday: (jd + 1) % 7,
    canChiDay: canChiDay(jd),
    canChiMonth: canChiMonth(lunar.month, lunar.year),
    canChiYear: canChiYear(lunar.year),
    tietKhi: tietKhi(jd, timeZone),
    gioHoangDao: gioHoangDao(jd),
    lunarMonthDays: lunarMonthLength(lunar.month, lunar.year, lunar.leap, timeZone) ?? 0,
  };
}

/** Lịch một tháng dương: mỗi ô gồm ngày dương và ngày âm tương ứng (bắt đầu tuần từ Thứ Hai). */
export function monthGrid(year: number, month: number, timeZone = TIME_ZONE) {
  const days = daysInSolarMonth(month, year);
  const firstJd = jdFromDate(1, month, year);
  // (jd + 1) % 7: 0 = CN; chuyển sang 0 = Thứ Hai.
  const lead = ((firstJd + 1) % 7 + 6) % 7;
  const cells: ({ day: number; lunar: LunarDate } | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push({ day: d, lunar: solarToLunar(d, month, year, timeZone) });
  while (cells.length % 7) cells.push(null);
  return cells;
}
