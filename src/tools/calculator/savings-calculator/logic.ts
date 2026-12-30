/**
 * Lãi tiền gửi tiết kiệm theo cách các ngân hàng Việt Nam thường áp dụng:
 *   tiền lãi = số tiền gửi × lãi suất năm × số ngày thực gửi / 365   (làm tròn tới đồng)
 * - Gửi có kỳ hạn: kỳ hạn tính theo tháng dương lịch (31/01 + 1 tháng = 28/02 hoặc 29/02).
 *   Tái tục N kỳ: "gốc + lãi" (lãi nhập gốc → lãi kép) hoặc "chỉ gốc" (rút lãi mỗi kỳ).
 * - Gửi góp hằng tháng (tích luỹ): mỗi lần gửi được tính lãi đơn từ ngày gửi tới ngày đáo hạn chung.
 */
import { roundMoney } from '@/lib/calc-kit/number';

/** Phần tử cuối (thay cho Array.prototype.at — Safari iOS < 15.4 chưa có). */
const last = <T,>(a: readonly T[]): T | undefined => a[a.length - 1];

export const DAY_BASIS = 365;
const MS_DAY = 86_400_000;

/** Ngày dạng "YYYY-MM-DD" → số ngày kể từ 1970-01-01 (UTC, không lệch múi giờ). */
export function isoToDays(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const t = Date.UTC(y, mo - 1, d);
  const dt = new Date(t);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return t / MS_DAY;
}

export function daysToIso(days: number): string {
  return new Date(days * MS_DAY).toISOString().slice(0, 10);
}

/** Cộng `k` tháng vào ngày ISO; ngày vượt cuối tháng thì lấy ngày cuối tháng. */
export function addMonthsIso(iso: string, k: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const total = y * 12 + (m - 1) + k;
  const ny = Math.floor(total / 12);
  const nm = total - ny * 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const nd = Math.min(d, last);
  return `${String(ny).padStart(4, '0')}-${String(nm + 1).padStart(2, '0')}-${String(nd).padStart(2, '0')}`;
}

export function daysBetween(a: string, b: string): number {
  return (isoToDays(b) ?? 0) - (isoToDays(a) ?? 0);
}

/** Lãi đơn theo ngày thực tế, làm tròn tới đồng. */
export function simpleInterest(amount: number, ratePct: number, days: number): number {
  return roundMoney((amount * (ratePct / 100) * days) / DAY_BASIS);
}

// ───────────── Gửi có kỳ hạn ─────────────

export type Rollover = 'compound' | 'principal';

export interface TermInput {
  principal: number;
  /** Lãi suất năm (%). */
  rate: number;
  termMonths: number;
  /** Ngày gửi "YYYY-MM-DD". */
  start: string;
  /** Số kỳ gửi (1 = không tái tục). */
  terms: number;
  rollover: Rollover;
}

export interface TermRow {
  index: number;
  from: string;
  to: string;
  days: number;
  opening: number;
  interest: number;
  /** Số dư cuối kỳ (gốc + lãi nếu nhập gốc, hoặc chỉ gốc nếu rút lãi). */
  closing: number;
}

export interface TermResult {
  rows: TermRow[];
  totalInterest: number;
  /** Tổng tiền nhận được lúc tất toán (gốc + lãi còn trong sổ + lãi đã rút). */
  finalAmount: number;
  maturity: string;
  totalDays: number;
}

export const MAX_TERMS = 120;

export function termDeposit(i: TermInput): TermResult {
  const rows: TermRow[] = [];
  let balance = roundMoney(i.principal);
  let total = 0;
  for (let k = 0; k < i.terms; k++) {
    // Mỗi kỳ tính từ ngày gửi gốc để không bị trôi ngày (31/01 → 28/02 → 31/03…).
    const from = addMonthsIso(i.start, k * i.termMonths);
    const to = addMonthsIso(i.start, (k + 1) * i.termMonths);
    const days = daysBetween(from, to);
    const interest = simpleInterest(balance, i.rate, days);
    total += interest;
    const closing = i.rollover === 'compound' ? balance + interest : balance;
    rows.push({ index: k + 1, from, to, days, opening: balance, interest, closing });
    balance = closing;
  }
  const principal = roundMoney(i.principal);
  return {
    rows,
    totalInterest: total,
    finalAmount: principal + total,
    maturity: last(rows)?.to ?? i.start,
    totalDays: daysBetween(i.start, last(rows)?.to ?? i.start),
  };
}

// ───────────── Gửi góp hằng tháng ─────────────

export interface MonthlyInput {
  /** Số tiền gửi ban đầu (có thể 0), gửi cùng ngày với lần góp đầu tiên. */
  initial: number;
  /** Số tiền góp mỗi tháng (lần đầu vào ngày bắt đầu). */
  monthly: number;
  months: number;
  rate: number;
  start: string;
}

export interface MonthlyRow {
  index: number;
  date: string;
  amount: number;
  days: number;
  interest: number;
}

export interface MonthlyResult {
  rows: MonthlyRow[];
  totalDeposit: number;
  totalInterest: number;
  finalAmount: number;
  maturity: string;
}

export const MAX_MONTHS = 600;

export function monthlyPlan(i: MonthlyInput): MonthlyResult {
  const maturity = addMonthsIso(i.start, i.months);
  const rows: MonthlyRow[] = [];
  for (let k = 0; k < i.months; k++) {
    const date = addMonthsIso(i.start, k);
    const amount = roundMoney(i.monthly + (k === 0 ? i.initial : 0));
    if (amount <= 0) continue;
    const days = daysBetween(date, maturity);
    rows.push({ index: k + 1, date, amount, days, interest: simpleInterest(amount, i.rate, days) });
  }
  const totalDeposit = rows.reduce((s, r) => s + r.amount, 0);
  const totalInterest = rows.reduce((s, r) => s + r.interest, 0);
  return { rows, totalDeposit, totalInterest, finalAmount: totalDeposit + totalInterest, maturity };
}
