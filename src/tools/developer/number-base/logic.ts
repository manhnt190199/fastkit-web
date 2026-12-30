/**
 * Chuyển hệ cơ số bằng BigInt (không giới hạn 2^53), hỗ trợ số âm, gom nhóm chữ số
 * và biểu diễn bù hai (two's complement) cho 8/16/32/64 bit.
 */

export const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';
/** Giới hạn độ dài chữ số đầu vào (tránh tính toán quá lâu). */
export const MAX_DIGITS = 4096;
export const WIDTHS = [8, 16, 32, 64] as const;
export type Width = (typeof WIDTHS)[number];

export type ParseError =
  | { code: 'empty' }
  | { code: 'badBase' }
  | { code: 'tooLong' }
  | { code: 'badDigit'; char: string; pos: number; base: number };

export type ParseResult = { ok: true; value: bigint } | ({ ok: false } & ParseError);

const PREFIX: Record<number, string> = { 2: '0b', 8: '0o', 16: '0x' };

/** Đọc số ở hệ `base` (2–36). Bỏ qua dấu cách, "_" ; chấp nhận dấu +/- và tiền tố 0b/0o/0x đúng hệ. */
export function parseInBase(input: string, base: number): ParseResult {
  if (!Number.isInteger(base) || base < 2 || base > 36) return { ok: false, code: 'badBase' };
  let s = input.trim();
  if (!s) return { ok: false, code: 'empty' };
  let neg = false;
  let offset = input.indexOf(s);
  if (s[0] === '-' || s[0] === '+') {
    neg = s[0] === '-';
    s = s.slice(1);
    offset++;
  }
  const p = PREFIX[base];
  if (p && s.slice(0, 2).toLowerCase() === p) {
    s = s.slice(2);
    offset += 2;
  }
  let value = 0n;
  let count = 0;
  const b = BigInt(base);
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === ' ' || c === '_' || c === '\u00a0') continue;
    const d = DIGITS.indexOf(c.toLowerCase());
    if (d < 0 || d >= base) return { ok: false, code: 'badDigit', char: c, pos: offset + i + 1, base };
    if (++count > MAX_DIGITS) return { ok: false, code: 'tooLong' };
    value = value * b + BigInt(d);
  }
  if (!count) return { ok: false, code: 'empty' };
  return { ok: true, value: neg ? -value : value };
}

export function toBase(n: bigint, base: number, upper = false): string {
  const s = n.toString(base);
  return upper ? s.toUpperCase() : s;
}

/** Gom nhóm chữ số từ phải sang trái: ("11010110", 4, " ") → "1101 0110". Giữ dấu "-". */
export function groupDigits(s: string, size: number, sep: string): string {
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  if (size <= 0 || body.length <= size) return s;
  const parts: string[] = [];
  for (let end = body.length; end > 0; end -= size) parts.unshift(body.slice(Math.max(0, end - size), end));
  return (neg ? '-' : '') + parts.join(sep);
}

/** Kích thước nhóm thường dùng cho từng hệ. */
export function groupSize(base: number): number {
  if (base === 2) return 4;
  if (base === 16) return 4;
  if (base === 10) return 3;
  return 0;
}

export interface TwosRow {
  bits: Width;
  /** Số có nằm trong khoảng biểu diễn được (có dấu hoặc không dấu) hay không. */
  fits: boolean;
  binary: string;
  hex: string;
  /** Giá trị khi đọc mẫu bit là số có dấu / không dấu. */
  signed: bigint;
  unsigned: bigint;
}

/**
 * Bù hai: số n (âm hoặc dương) → mẫu bit `bits` bit.
 * Hợp lệ khi −2^(bits−1) ≤ n < 2^bits (số dương lớn hơn max có dấu vẫn hiểu là không dấu).
 */
export function twosComplement(n: bigint, bits: Width): TwosRow {
  const size = 1n << BigInt(bits);
  const fits = n >= -(size >> 1n) && n < size;
  const unsigned = ((n % size) + size) % size;
  const signed = unsigned >= size >> 1n ? unsigned - size : unsigned;
  return {
    bits,
    fits,
    binary: unsigned.toString(2).padStart(bits, '0'),
    hex: unsigned.toString(16).toUpperCase().padStart(bits / 4, '0'),
    signed,
    unsigned,
  };
}

/** Số chữ số nhị phân cần để biểu diễn |n|. */
export function bitLength(n: bigint): number {
  const a = n < 0n ? -n : n;
  return a === 0n ? 1 : a.toString(2).length;
}
