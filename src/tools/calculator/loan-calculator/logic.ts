/**
 * Lịch trả nợ vay theo 2 cách phổ biến của ngân hàng Việt Nam:
 *  - "Dư nợ giảm dần": gốc chia đều mỗi tháng, lãi tính trên dư nợ còn lại.
 *  - "Trả góp đều" (annuity): tổng gốc + lãi mỗi tháng bằng nhau; khi lãi suất đổi (hết ưu đãi)
 *    số tiền trả đều được tính lại cho dư nợ và số tháng còn lại.
 * Lãi tháng = dư nợ × lãi suất năm / 12. Mọi số tiền làm tròn tới đồng; tháng cuối trả hết phần dư
 * để tổng gốc đúng bằng số tiền vay.
 */
import { roundMoney } from '@/lib/calc-kit/number';

export type LoanMethod = 'declining' | 'annuity';

export interface LoanInput {
  principal: number;
  months: number;
  /** Lãi suất năm (%), áp dụng sau thời gian ưu đãi (hoặc cả kỳ nếu không có ưu đãi). */
  rate: number;
  method: LoanMethod;
  /** Số tháng hưởng lãi ưu đãi (0 = không có). */
  promoMonths?: number;
  /** Lãi suất ưu đãi năm (%). */
  promoRate?: number;
}

export interface LoanRow {
  month: number;
  /** Lãi suất năm (%) áp dụng cho tháng này. */
  rate: number;
  opening: number;
  principal: number;
  interest: number;
  payment: number;
  closing: number;
}

export interface LoanResult {
  rows: LoanRow[];
  totalPrincipal: number;
  totalInterest: number;
  totalPayment: number;
  firstPayment: number;
  maxPayment: number;
  minPayment: number;
}

export const MAX_MONTHS = 600;
export const MAX_PRINCIPAL = 1e13;
export const MAX_RATE = 100;

export type LoanError = 'principal' | 'months' | 'rate' | 'promo';

export function validateLoan(i: LoanInput): LoanError[] {
  const e: LoanError[] = [];
  if (!(i.principal > 0) || i.principal > MAX_PRINCIPAL) e.push('principal');
  if (!Number.isInteger(i.months) || i.months < 1 || i.months > MAX_MONTHS) e.push('months');
  if (!(i.rate >= 0) || i.rate > MAX_RATE) e.push('rate');
  const pm = i.promoMonths ?? 0;
  if (pm > 0) {
    if (!Number.isInteger(pm) || pm >= i.months || !((i.promoRate ?? -1) >= 0) || (i.promoRate ?? 0) > MAX_RATE) e.push('promo');
  }
  return e;
}

/** Số tiền trả đều mỗi kỳ: A = P·i / (1 − (1 + i)^−n). i = 0 → P/n. */
export function annuityPayment(principal: number, monthlyRate: number, n: number): number {
  if (n <= 0) return principal;
  if (monthlyRate === 0) return principal / n;
  return (principal * monthlyRate) / (1 - (1 + monthlyRate) ** -n);
}

export function rateForMonth(i: LoanInput, month: number): number {
  const pm = i.promoMonths ?? 0;
  return pm > 0 && month <= pm ? (i.promoRate ?? i.rate) : i.rate;
}

export function buildSchedule(input: LoanInput): LoanResult {
  const P = roundMoney(input.principal);
  const n = input.months;
  const rows: LoanRow[] = [];
  let balance = P;
  const evenPrincipal = roundMoney(P / n);
  let payment = 0; // dùng cho annuity
  let lastRate = Number.NaN;

  for (let m = 1; m <= n; m++) {
    const rate = rateForMonth(input, m);
    const i = rate / 100 / 12;
    const interest = roundMoney(balance * i);
    let principal: number;
    if (input.method === 'declining') {
      principal = m === n ? balance : Math.min(balance, evenPrincipal);
    } else {
      if (rate !== lastRate) payment = roundMoney(annuityPayment(balance, i, n - m + 1));
      principal = m === n ? balance : Math.min(balance, Math.max(0, payment - interest));
    }
    lastRate = rate;
    const closing = balance - principal;
    rows.push({ month: m, rate, opening: balance, principal, interest, payment: principal + interest, closing });
    balance = closing;
  }

  const sum = (f: (r: LoanRow) => number) => rows.reduce((s, r) => s + f(r), 0);
  const pays = rows.map((r) => r.payment);
  return {
    rows,
    totalPrincipal: sum((r) => r.principal),
    totalInterest: sum((r) => r.interest),
    totalPayment: sum((r) => r.payment),
    firstPayment: pays[0] ?? 0,
    maxPayment: Math.max(...pays),
    minPayment: Math.min(...pays),
  };
}
