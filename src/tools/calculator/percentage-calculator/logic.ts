/**
 * Các phép tính phần trăm. Mọi hàm trả null khi phép tính không xác định (chia cho 0, thiếu số).
 * Kết quả được làm tròn 10 chữ số thập phân để khử sai số dấu phẩy động (0,1 + 0,2).
 */
import { roundTo } from '@/lib/calc-kit/number';

const ok = (n: number) => (Number.isFinite(n) ? roundTo(n, 10) : null);
const has = (...xs: (number | null)[]): boolean => xs.every((x) => x != null && Number.isFinite(x));

/** X% của Y = Y × X / 100. */
export function percentOf(p: number | null, y: number | null): number | null {
  return has(p, y) ? ok((y! * p!) / 100) : null;
}

/** X là bao nhiêu % của Y = X / Y × 100. */
export function whatPercent(x: number | null, y: number | null): number | null {
  if (!has(x, y) || y === 0) return null;
  return ok((x! / y!) * 100);
}

/** % thay đổi từ A đến B = (B − A) / |A| × 100. */
export function percentChange(a: number | null, b: number | null): number | null {
  if (!has(a, b) || a === 0) return null;
  return ok(((b! - a!) / Math.abs(a!)) * 100);
}

/** Y cộng thêm X%: Y × (1 + X/100); trừ đi X%: Y × (1 − X/100). */
export function applyPercent(y: number | null, p: number | null, op: 'add' | 'sub'): number | null {
  if (!has(y, p)) return null;
  return ok(y! * (1 + ((op === 'add' ? 1 : -1) * p!) / 100));
}

/**
 * Tính ngược giá trị ban đầu: sau khi tăng X% còn F → ban đầu F / (1 + X/100);
 * sau khi giảm X% còn F → F / (1 − X/100).
 */
export function reversePercent(final: number | null, p: number | null, op: 'add' | 'sub'): number | null {
  if (!has(final, p)) return null;
  const factor = 1 + ((op === 'add' ? 1 : -1) * p!) / 100;
  if (factor === 0) return null;
  return ok(final! / factor);
}
