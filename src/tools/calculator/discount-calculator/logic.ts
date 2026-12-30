/**
 * Giảm giá: theo %, theo số tiền, nhiều lần chồng nhau (mỗi lần tính trên giá đã giảm của lần trước).
 * Tiền được giữ tới 2 chữ số thập phân ở mỗi bước (VND hiển thị số nguyên).
 */
import { roundTo } from '@/lib/calc-kit/number';

export interface Discount {
  kind: 'pct' | 'amount';
  value: number;
}

export interface Step {
  discount: Discount;
  before: number;
  off: number;
  after: number;
}

export interface DiscountResult {
  original: number;
  steps: Step[];
  final: number;
  saved: number;
  /** Mức giảm tương đương một lần (%). */
  effectivePct: number;
}

export type DiscountError = 'price' | 'pct' | 'amount';

export function validate(price: number, list: Discount[]): DiscountError | null {
  if (!Number.isFinite(price) || price < 0) return 'price';
  for (const d of list) {
    if (!Number.isFinite(d.value) || d.value < 0) return d.kind === 'pct' ? 'pct' : 'amount';
    if (d.kind === 'pct' && d.value > 100) return 'pct';
  }
  return null;
}

/** Áp lần lượt các mức giảm. Giảm theo số tiền không làm giá âm (tối thiểu 0). */
export function applyDiscounts(price: number, list: Discount[]): DiscountResult | null {
  if (validate(price, list)) return null;
  let cur = roundTo(price, 2);
  const steps: Step[] = [];
  for (const d of list) {
    const off = d.kind === 'pct' ? roundTo((cur * d.value) / 100, 2) : Math.min(cur, roundTo(d.value, 2));
    const after = roundTo(cur - off, 2);
    steps.push({ discount: d, before: cur, off, after });
    cur = after;
  }
  const original = roundTo(price, 2);
  const saved = roundTo(original - cur, 2);
  return {
    original,
    steps,
    final: cur,
    saved,
    effectivePct: original > 0 ? roundTo((saved / original) * 100, 6) : 0,
  };
}

/** Tìm % giảm từ giá gốc và giá bán. */
export function discountFromPrices(original: number, sale: number): { pct: number; saved: number } | null {
  if (!Number.isFinite(original) || !Number.isFinite(sale) || original <= 0 || sale < 0) return null;
  const saved = roundTo(original - sale, 2);
  return { pct: roundTo((saved / original) * 100, 6), saved };
}
