/**
 * Tiền điện sinh hoạt theo biểu giá bậc thang 6 bậc của EVN.
 * Giá mặc định (đồng/kWh, chưa gồm thuế GTGT): Quyết định 1279/QĐ-BCT, hiệu lực từ 10/05/2025.
 * Nhiều hộ dùng chung một công tơ: định mức (số kWh) của mỗi bậc nhân với số hộ.
 * Tiền từng bậc = số kWh × đơn giá (làm tròn tới đồng); thuế GTGT tính trên tổng và làm tròn tới đồng.
 */
import { roundMoney } from '@/lib/calc-kit/number';

/** Số kWh của mỗi bậc cho 1 hộ (bậc cuối không giới hạn). */
export const TIER_SIZES = [50, 50, 100, 100, 100, Infinity] as const;
export const DEFAULT_PRICES = [1984, 2050, 2380, 2998, 3350, 3460] as const;
export const TARIFF_SOURCE = { doc: '1279/QĐ-BCT', effective: '2025-05-10' } as const;

export interface TierLine {
  tier: number;
  /** kWh bắt đầu (không gồm) và kết thúc của bậc, đã nhân số hộ. */
  from: number;
  to: number;
  kwh: number;
  price: number;
  amount: number;
}

export interface Bill {
  lines: TierLine[];
  kwh: number;
  subtotal: number;
  vat: number;
  total: number;
}

export function tierBounds(households = 1): { from: number; to: number }[] {
  let from = 0;
  return TIER_SIZES.map((size) => {
    const to = from + size * households;
    const b = { from, to };
    from = to;
    return b;
  });
}

/** Tính hoá đơn. `vatPct` VD 8 hoặc 10. */
export function computeBill(kwh: number, prices: readonly number[], vatPct: number, households = 1): Bill {
  const lines = tierBounds(households).map((b, i) => {
    const used = Math.max(0, Math.min(kwh, b.to) - b.from);
    const price = prices[i] ?? 0;
    return { tier: i + 1, from: b.from, to: b.to, kwh: used, price, amount: roundMoney(used * price) };
  });
  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  const vat = roundMoney((subtotal * vatPct) / 100);
  return { lines, kwh, subtotal, vat, total: subtotal + vat };
}

/**
 * Tính ngược: từ số tiền phải trả (đã gồm thuế) → số kWh ước tính.
 * Trả về số kWh (có thể lẻ) mà hoá đơn đúng bằng số tiền; null nếu giá không hợp lệ.
 */
export function kwhFromAmount(total: number, prices: readonly number[], vatPct: number, households = 1): number | null {
  if (!(total >= 0)) return null;
  if (prices.some((p) => !(p > 0))) return null;
  let remaining = total / (1 + vatPct / 100);
  let kwh = 0;
  for (const [i, b] of tierBounds(households).entries()) {
    const price = prices[i]!;
    const cap = (b.to - b.from) * price;
    if (remaining <= cap) return kwh + remaining / price;
    remaining -= cap;
    kwh = b.to;
  }
  return kwh;
}

/** Số kWh nguyên có hoá đơn gần nhất với số tiền (kèm hoá đơn tương ứng). */
export function nearestKwh(total: number, prices: readonly number[], vatPct: number, households = 1) {
  const exact = kwhFromAmount(total, prices, vatPct, households);
  if (exact == null) return null;
  const lo = Math.floor(exact);
  const cands = [lo, lo + 1].map((k) => ({ kwh: k, bill: computeBill(k, prices, vatPct, households) }));
  const best = cands.reduce((a, b) => (Math.abs(b.bill.total - total) < Math.abs(a.bill.total - total) ? b : a));
  return { exact, ...best };
}
