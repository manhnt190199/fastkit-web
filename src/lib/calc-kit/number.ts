/**
 * Số liệu cho nhóm công cụ tính toán: đọc số người dùng gõ theo thói quen Việt Nam ("1.000.000", "1,5")
 * hoặc tiếng Anh ("1,000,000", "1.5"), định dạng kết quả và làm tròn tiền có chủ đích.
 */
export type Loc = 'vi' | 'en';

/** Số chữ số phần nguyên tối đa (Number an toàn tới 2^53 ≈ 9·10^15). */
export const MAX_INT_DIGITS = 15;

const STRIP = /[\s\u00a0\u2009\u202f_'’]|đồng|đ|₫|vnd|%/gi;

/**
 * Đọc số từ chuỗi. Trả null nếu rỗng hoặc không hợp lệ.
 * - Có cả "." và ",": dấu xuất hiện sau cùng là dấu thập phân.
 * - Nhiều dấu cùng loại: là dấu phân cách nghìn (kiểm tra nhóm 3 chữ số).
 * - Một dấu duy nhất: tiếng Việt — "," là thập phân, "." là nghìn nếu sau nó đúng 3 chữ số ("1.500" = 1500,
 *   "1.5" = 1,5); tiếng Anh — "." là thập phân, "," là nghìn nếu sau nó đúng 3 chữ số.
 */
export function parseNum(input: string, locale: Loc = 'vi'): number | null {
  let s = String(input ?? '').replace(STRIP, '');
  if (!s) return null;
  let neg = false;
  if (/^[-−–]/.test(s)) {
    neg = true;
    s = s.slice(1);
  } else if (s.startsWith('+')) s = s.slice(1);
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;

  const dots = s.split('.').length - 1;
  const commas = s.split(',').length - 1;
  let thousand = '';
  let decimal = '';
  if (dots && commas) {
    decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
    thousand = decimal === ',' ? '.' : ',';
    if (s.split(decimal).length - 1 > 1) return null;
    if (s.indexOf(thousand) > s.indexOf(decimal)) return null;
  } else if (dots || commas) {
    const sep = dots ? '.' : ',';
    const count = dots || commas;
    if (count > 1) thousand = sep;
    else {
      const [a, b] = s.split(sep) as [string, string];
      const groupLike = b.length === 3 && /^[1-9]\d{0,2}$/.test(a);
      const sepIsThousandByDefault = locale === 'vi' ? sep === '.' : sep === ',';
      if (sepIsThousandByDefault && groupLike) thousand = sep;
      else decimal = sep;
    }
  }

  let intPart = s;
  let fracPart = '';
  if (decimal) {
    const i = s.lastIndexOf(decimal);
    intPart = s.slice(0, i);
    fracPart = s.slice(i + 1);
  }
  if (thousand) {
    const groups = intPart.split(thousand);
    if (!groups.every((g, i) => (i === 0 ? /^\d{1,3}$/.test(g) : /^\d{3}$/.test(g)))) return null;
    intPart = groups.join('');
  }
  if (!/^\d*$/.test(intPart) || !/^\d*$/.test(fracPart) || (!intPart && !fracPart)) return null;
  intPart = intPart.replace(/^0+(?=\d)/, '') || '0';
  if (intPart.length > MAX_INT_DIGITS) return null;
  const n = Number(`${intPart}.${fracPart || '0'}`);
  if (!Number.isFinite(n)) return null;
  return neg && n !== 0 ? -n : n;
}

/**
 * Làm tròn "nửa xa số 0" tới `digits` chữ số thập phân, tránh lỗi dấu phẩy động
 * (roundTo(1.005, 2) = 1.01, roundTo(2.5) = 3, roundTo(-2.5) = -3).
 */
export function roundTo(x: number, digits = 0): number {
  if (!Number.isFinite(x)) return x;
  const sign = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  // Khử sai số nhị phân trước khi làm tròn: 1.0049999999 → 1.005.
  const cleaned = Number(a.toPrecision(15));
  const str = String(cleaned);
  const r = /e/i.test(str)
    ? Math.round(cleaned * 10 ** digits) / 10 ** digits
    : Number(`${Math.round(Number(`${str}e${digits}`))}e-${digits}`);
  return sign * r || 0;
}

/** Làm tròn tiền tới đồng (hoặc bội số `step`, VD 1000). */
export function roundMoney(x: number, step = 1): number {
  if (step <= 1) return roundTo(x, 0);
  return roundTo(roundTo(x / step, 6), 0) * step;
}

/** Định dạng số: vi "1.234.567,8", en "1,234,567.8". */
export function fmtNum(n: number, locale: Loc = 'vi', maxFrac = 2, minFrac = 0): string {
  if (!Number.isFinite(n)) return '—';
  const v = roundTo(n, maxFrac);
  return new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    maximumFractionDigits: maxFrac,
    minimumFractionDigits: Math.min(minFrac, maxFrac),
  }).format(v === 0 ? 0 : v);
}

/** Tiền đã làm tròn tới đồng: "1.250.000 đ" (vi) / "1,250,000 VND" (en). `unit` = '' để bỏ đơn vị. */
export function fmtMoney(n: number, locale: Loc = 'vi', unit?: string): string {
  const u = unit ?? (locale === 'vi' ? 'đ' : 'VND');
  const s = fmtNum(roundTo(n, 0), locale, 0);
  return u ? `${s} ${u}` : s;
}

/** Phần trăm: 0.125 → "12,5%" (vi). Nhận tỷ lệ (0–1). */
export function fmtPct(ratio: number, locale: Loc = 'vi', maxFrac = 2): string {
  return `${fmtNum(ratio * 100, locale, maxFrac)}%`;
}

/** Chuỗi để hiển thị lại trong ô nhập sau khi rời ô (định dạng chuẩn của ngôn ngữ). */
export function formatInput(n: number, locale: Loc = 'vi', maxFrac = 6): string {
  return new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: maxFrac }).format(n);
}

/** Giới hạn số trong [min, max]; NaN → fallback. */
export function clamp(n: number, min: number, max: number, fallback = min): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
