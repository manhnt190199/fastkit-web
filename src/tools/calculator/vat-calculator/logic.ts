/**
 * Thuế giá trị gia tăng (GTGT/VAT). Tiền làm tròn tới đồng:
 *  - Xuôi: thuế = làm tròn(giá trước thuế × thuế suất), tổng = giá + thuế.
 *  - Ngược: giá trước thuế = làm tròn(tổng ÷ (1 + thuế suất)), thuế = tổng − giá → luôn cộng lại khớp tổng.
 */
import { roundMoney } from '@/lib/calc-kit/number';

export const VAT_RATES = [0, 5, 8, 10] as const;

export interface VatResult {
  base: number;
  vat: number;
  total: number;
  rate: number;
}

export const isValidRate = (rate: number) => Number.isFinite(rate) && rate >= 0 && rate <= 100;

/** Từ giá chưa thuế → thuế và tổng thanh toán. */
export function addVat(base: number, ratePct: number): VatResult | null {
  if (!Number.isFinite(base) || !isValidRate(ratePct)) return null;
  const b = roundMoney(base);
  const vat = roundMoney((b * ratePct) / 100);
  return { base: b, vat, total: b + vat, rate: ratePct };
}

/** Từ tổng đã gồm thuế → giá chưa thuế và tiền thuế. */
export function removeVat(total: number, ratePct: number): VatResult | null {
  if (!Number.isFinite(total) || !isValidRate(ratePct)) return null;
  const t = roundMoney(total);
  const base = roundMoney(t / (1 + ratePct / 100));
  return { base, vat: t - base, total: t, rate: ratePct };
}
