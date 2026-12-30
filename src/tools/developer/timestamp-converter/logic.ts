/**
 * Chuyển đổi Unix timestamp ↔ ngày giờ theo múi giờ IANA (dùng Intl, không cần thư viện).
 * Tự nhận đơn vị theo độ lớn: giây, mili giây, micro giây, nano giây.
 */

export type TsUnit = 's' | 'ms' | 'us' | 'ns';
export const TS_UNITS: TsUnit[] = ['s', 'ms', 'us', 'ns'];

export const TIMEZONES = [
  'Asia/Ho_Chi_Minh',
  'UTC',
  'Asia/Bangkok',
  'Asia/Singapore',
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Asia/Taipei',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Moscow',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Australia/Sydney',
  'Pacific/Auckland',
] as const;

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Đoán đơn vị theo số chữ số phần nguyên (|x| < 1e11 → giây, tức trước năm 5138). */
export function detectUnit(digits: string): TsUnit {
  const n = digits.replace(/^[-+]/, '').split('.')[0]!.replace(/^0+/, '').length;
  if (n <= 11) return 's';
  if (n <= 14) return 'ms';
  if (n <= 17) return 'us';
  return 'ns';
}

export type ParseTsResult = { ok: true; ms: number; unit: TsUnit } | { ok: false; code: 'empty' | 'invalid' | 'range' };

/** Mốc lớn nhất Date hỗ trợ: ±8.64e15 ms. */
const MAX_MS = 8.64e15;

export function parseTimestamp(input: string, unit: TsUnit | 'auto' = 'auto'): ParseTsResult {
  const s = input.trim().replace(/[\s_,]/g, '');
  if (!s) return { ok: false, code: 'empty' };
  if (!/^[-+]?\d+(\.\d+)?$/.test(s)) return { ok: false, code: 'invalid' };
  const u = unit === 'auto' ? detectUnit(s) : unit;
  const intPart = s.split('.')[0]!;
  let ms: number;
  if (u === 's' || u === 'ms') {
    ms = Number(s) * (u === 's' ? 1000 : 1);
  } else {
    // µs/ns có thể vượt Number an toàn → chia bằng BigInt.
    const div = u === 'us' ? 1000n : 1_000_000n;
    ms = Number(BigInt(intPart) / div);
  }
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_MS) return { ok: false, code: 'range' };
  return { ok: true, ms: Math.trunc(ms), unit: u };
}

interface WallTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const partsCache = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: string): Intl.DateTimeFormat {
  let f = partsCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      era: 'short',
    });
    partsCache.set(tz, f);
  }
  return f;
}

/** Giờ "trên đồng hồ treo tường" tại múi giờ tz. */
export function wallTime(ms: number, tz: string): WallTime {
  const p: Record<string, string> = {};
  for (const x of partsFormatter(tz).formatToParts(new Date(ms))) p[x.type] = x.value;
  let year = Number(p.year);
  if (p.era === 'BC' || p.era === 'B') year = 1 - year;
  return {
    year,
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour) % 24,
    minute: Number(p.minute),
    second: Number(p.second),
  };
}

function utcOf(w: WallTime): number {
  const d = new Date(0);
  d.setUTCFullYear(w.year, w.month - 1, w.day);
  d.setUTCHours(w.hour, w.minute, w.second, 0);
  return d.getTime();
}

/** Độ lệch múi giờ (phút) tại thời điểm ms: VD Asia/Ho_Chi_Minh → 420. */
export function tzOffsetMinutes(ms: number, tz: string): number {
  const whole = Math.floor(ms / 1000) * 1000;
  return Math.round((utcOf(wallTime(whole, tz)) - whole) / 60000);
}

export function formatOffset(min: number, sep = ':'): string {
  const sign = min < 0 ? '-' : '+';
  const a = Math.abs(min);
  return `${sign}${String(Math.floor(a / 60)).padStart(2, '0')}${sep}${String(a % 60).padStart(2, '0')}`;
}

const pad = (n: number, w = 2) => String(Math.abs(n)).padStart(w, '0');
const fmtYear = (y: number) => (y < 0 ? '-' + pad(y, 6) : y > 9999 ? '+' + pad(y, 6) : pad(y, 4));

/** ISO 8601 theo múi giờ: 2026-12-07T14:30:00+07:00 (UTC → hậu tố Z). */
export function isoInZone(ms: number, tz: string): string {
  const w = wallTime(ms, tz);
  const off = tzOffsetMinutes(ms, tz);
  const msPart = ms % 1000 !== 0 ? '.' + pad(((ms % 1000) + 1000) % 1000, 3) : '';
  return (
    `${fmtYear(w.year)}-${pad(w.month)}-${pad(w.day)}T${pad(w.hour)}:${pad(w.minute)}:${pad(w.second)}${msPart}` +
    (tz === 'UTC' ? 'Z' : formatOffset(off))
  );
}

/** Ngày giờ dễ đọc theo ngôn ngữ, VD "Thứ Hai, 07/12/2026 14:30:00 GMT+7". */
export function humanInZone(ms: number, tz: string, locale: 'vi' | 'en'): string {
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
    timeZone: tz,
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'shortOffset',
  }).format(new Date(ms));
}

/**
 * Ngày giờ "treo tường" tại tz → mốc UTC (ms). Xử lý giờ mùa hè: dùng độ lệch tại thời điểm kết quả.
 * Trả null nếu ngày không hợp lệ.
 */
export function zonedToUtc(w: WallTime, tz: string): number | null {
  const guess = utcOf(w);
  if (!Number.isFinite(guess)) return null;
  const check = new Date(guess);
  if (check.getUTCDate() !== w.day || check.getUTCMonth() !== w.month - 1) return null;
  let ms = guess - tzOffsetMinutes(guess, tz) * 60000;
  ms = guess - tzOffsetMinutes(ms, tz) * 60000;
  return ms;
}

/** Đọc giá trị của <input type="datetime-local"> ("2026-12-07T14:30" hoặc có giây). */
export function parseLocalInput(v: string): WallTime | null {
  const m = /^(\d{4,6})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(v.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  const w = { year: +y!, month: +mo!, day: +d!, hour: +h!, minute: +mi!, second: s ? +s : 0 };
  if (w.month < 1 || w.month > 12 || w.day < 1 || w.day > 31 || w.hour > 23 || w.minute > 59 || w.second > 59)
    return null;
  return w;
}

/** Giá trị cho <input type="datetime-local"> tại tz. */
export function toLocalInput(ms: number, tz: string): string {
  const w = wallTime(ms, tz);
  return `${fmtYear(w.year)}-${pad(w.month)}-${pad(w.day)}T${pad(w.hour)}:${pad(w.minute)}:${pad(w.second)}`;
}

/** "3 giờ trước", "in 2 days"… */
export function relativeTime(targetMs: number, nowMs: number, locale: 'vi' | 'en'): string {
  const diff = (targetMs - nowMs) / 1000;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365.25 * 86400],
    ['month', 30.44 * 86400],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ];
  for (const [unit, sec] of units) {
    if (abs >= sec || unit === 'second') return rtf.format(Math.round(diff / sec), unit);
  }
  return '';
}
