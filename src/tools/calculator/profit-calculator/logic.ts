/**
 * Lợi nhuận, biên lợi nhuận và markup.
 *  - Biên lợi nhuận (margin) = lợi nhuận ÷ giá bán.
 *  - Tỷ lệ markup (lãi trên giá vốn) = lợi nhuận ÷ giá vốn.
 *  - Điểm hoà vốn (sản lượng) = chi phí cố định ÷ (giá bán − biến phí mỗi sản phẩm), làm tròn lên.
 */
import { roundTo } from '@/lib/calc-kit/number';

const r6 = (x: number) => roundTo(x, 6);
const fin = (...xs: number[]) => xs.every(Number.isFinite);

export interface ProfitResult {
  profit: number;
  /** % (null khi giá bán = 0). */
  margin: number | null;
  /** % (null khi giá vốn = 0). */
  markup: number | null;
}

export function analyze(cost: number, price: number): ProfitResult | null {
  if (!fin(cost, price) || cost < 0 || price < 0) return null;
  const profit = roundTo(price - cost, 2);
  return {
    profit,
    margin: price > 0 ? r6((profit / price) * 100) : null,
    markup: cost > 0 ? r6((profit / cost) * 100) : null,
  };
}

/** Giá bán để đạt biên lợi nhuận m% (m < 100). */
export function priceFromMargin(cost: number, marginPct: number): number | null {
  if (!fin(cost, marginPct) || cost < 0 || marginPct >= 100) return null;
  return roundTo(cost / (1 - marginPct / 100), 2);
}

/** Giá bán khi cộng markup k% trên giá vốn. */
export function priceFromMarkup(cost: number, markupPct: number): number | null {
  if (!fin(cost, markupPct) || cost < 0 || markupPct < -100) return null;
  return roundTo(cost * (1 + markupPct / 100), 2);
}

/** Đổi qua lại margin ↔ markup: markup = m ÷ (1 − m); margin = k ÷ (1 + k). */
export const marginToMarkup = (m: number) => (m >= 100 ? null : r6((m / (100 - m)) * 100));
export const markupToMargin = (k: number) => (k <= -100 ? null : r6((k / (100 + k)) * 100));

export interface BreakEven {
  /** Lãi góp trên mỗi sản phẩm. */
  unitContribution: number;
  /** Số sản phẩm cần bán (làm tròn lên) để không lỗ. */
  quantity: number;
  /** Doanh thu tại điểm hoà vốn (= quantity × giá). */
  revenue: number;
}

export function breakEven(fixedCosts: number, price: number, variableCost: number): BreakEven | null {
  if (!fin(fixedCosts, price, variableCost) || fixedCosts < 0 || price < 0 || variableCost < 0) return null;
  const unit = roundTo(price - variableCost, 6);
  if (unit <= 0) return null;
  const quantity = Math.ceil(roundTo(fixedCosts / unit, 9));
  return { unitContribution: unit, quantity, revenue: roundTo(quantity * price, 2) };
}
