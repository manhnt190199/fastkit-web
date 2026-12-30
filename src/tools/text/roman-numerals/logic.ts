/** Số La Mã chuẩn (1–3999): chuyển hai chiều, kiểm tra chặt bằng phép khứ hồi, giải thích từng phần. */

export const MIN = 1;
export const MAX = 3999;

const TABLE: [string, number][] = [
  ['M', 1000],
  ['CM', 900],
  ['D', 500],
  ['CD', 400],
  ['C', 100],
  ['XC', 90],
  ['L', 50],
  ['XL', 40],
  ['X', 10],
  ['IX', 9],
  ['V', 5],
  ['IV', 4],
  ['I', 1],
];

const VALUE: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

export interface Part {
  symbol: string;
  value: number;
}

/** Tách số thành các phần La Mã (VD 1994 → M, CM, XC, IV). */
export function breakdown(n: number): Part[] {
  if (!Number.isInteger(n) || n < MIN || n > MAX) throw new RangeError('out of range');
  const parts: Part[] = [];
  let rest = n;
  for (const [symbol, value] of TABLE) {
    while (rest >= value) {
      parts.push({ symbol, value });
      rest -= value;
    }
  }
  return parts;
}

export function toRoman(n: number): string {
  return breakdown(n)
    .map((p) => p.symbol)
    .join('');
}

export type RomanError = 'empty' | 'badChar' | 'invalid' | 'tooLarge';

export type ParseResult =
  | { ok: true; value: number; parts: Part[] }
  | { ok: false; code: RomanError; found?: string };

/**
 * Đọc số La Mã (không phân biệt hoa thường). Chỉ nhận dạng viết chuẩn: kiểm tra bằng cách
 * đổi ngược lại và so sánh → loại IIII, VV, IC, MMMM…
 */
export function fromRoman(input: string): ParseResult {
  const s = input.trim().toUpperCase();
  if (!s) return { ok: false, code: 'empty' };
  for (const ch of s) if (!(ch in VALUE)) return { ok: false, code: 'badChar', found: ch };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const v = VALUE[s[i]!]!;
    const next = i + 1 < s.length ? VALUE[s[i + 1]!]! : 0;
    total += v < next ? -v : v;
  }
  if (/^M{4,}/.test(s) && total > MAX) return { ok: false, code: 'tooLarge' };
  if (total < MIN || total > MAX) return { ok: false, code: total > MAX ? 'tooLarge' : 'invalid' };
  if (toRoman(total) !== s) return { ok: false, code: 'invalid' };
  return { ok: true, value: total, parts: breakdown(total) };
}

export type NumberResult =
  | { ok: true; value: number; roman: string; parts: Part[] }
  | { ok: false; code: 'empty' | 'notInteger' | 'range' };

/** Đọc số thường (chấp nhận dấu cách, dấu chấm/phẩy ngăn cách nghìn như 1.994). */
export function parseNumber(input: string): NumberResult {
  const s = input.trim().replace(/[\s.,_]/g, '');
  if (!s) return { ok: false, code: 'empty' };
  if (!/^-?\d+$/.test(s)) return { ok: false, code: 'notInteger' };
  const n = Number(s);
  if (n < MIN || n > MAX) return { ok: false, code: 'range' };
  return { ok: true, value: n, roman: toRoman(n), parts: breakdown(n) };
}

/** Văn bản đầu vào trông giống số La Mã hay số thường? */
export function looksRoman(input: string): boolean {
  return /^[ivxlcdm]+$/i.test(input.trim());
}
