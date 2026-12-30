/**
 * Tính lương Gross ↔ Net theo quy định Việt Nam (tham số trong src/config/salary-vn.ts).
 *
 * Công thức (một tháng):
 *   Lương đóng BH (S) = lương chính thức (mặc định = Gross) hoặc mức người dùng nhập
 *   BHXH = 8% × min(S, 20 × lương cơ sở)
 *   BHYT = 1,5% × min(S, 20 × lương cơ sở)
 *   BHTN = 1% × min(S, 20 × lương tối thiểu vùng)
 *   Thu nhập trước thuế = Gross − (BHXH + BHYT + BHTN)
 *   Thu nhập tính thuế = max(0, Thu nhập trước thuế − giảm trừ bản thân − n × giảm trừ người phụ thuộc)
 *   Thuế TNCN = biểu thuế luỹ tiến từng phần
 *   Net = Gross − bảo hiểm − thuế
 *
 * Tính bằng số thực (không làm tròn từng bước) để phép đổi ngược Net → Gross chính xác;
 * giao diện làm tròn tới đồng khi hiển thị.
 */
import type { SalaryParams } from '@/config/salary-vn';

export type Region = 1 | 2 | 3 | 4;

export interface SalaryInput {
  /** Số người phụ thuộc đã đăng ký. */
  dependents: number;
  region: Region;
  /** Lương đóng bảo hiểm: null = bằng lương Gross. */
  insuranceSalary: number | null;
}

export interface BracketLine {
  index: number;
  from: number;
  to: number | null;
  rate: number;
  /** Phần thu nhập rơi vào bậc này. */
  taxable: number;
  tax: number;
}

export interface SalaryResult {
  gross: number;
  insuranceBase: number;
  /** Lương làm căn cứ đóng sau khi áp trần. */
  siBase: number;
  uiBase: number;
  si: number;
  hi: number;
  ui: number;
  insuranceTotal: number;
  preTax: number;
  personalDeduction: number;
  dependentDeduction: number;
  deductionTotal: number;
  taxable: number;
  brackets: BracketLine[];
  tax: number;
  net: number;
  employer: { si: number; oa: number; hi: number; ui: number; total: number; cost: number };
  /** Trần BHXH/BHYT và BHTN đang áp dụng. */
  caps: { si: number; ui: number };
}

/** Thuế luỹ tiến từng phần cho thu nhập tính thuế `taxable`. */
export function progressiveTax(taxable: number, params: SalaryParams): { tax: number; lines: BracketLine[] } {
  let prev = 0;
  let tax = 0;
  const lines: BracketLine[] = [];
  params.brackets.forEach((b, i) => {
    const top = b.upTo ?? Infinity;
    const part = Math.max(0, Math.min(taxable, top) - prev);
    const t = part * b.rate;
    lines.push({ index: i + 1, from: prev, to: b.upTo, rate: b.rate, taxable: part, tax: t });
    tax += t;
    prev = top;
  });
  return { tax, lines };
}

export function grossToNet(gross: number, input: SalaryInput, params: SalaryParams): SalaryResult {
  const g = Math.max(0, gross);
  const insuranceBase = Math.max(0, input.insuranceSalary ?? g);
  const siCap = params.capMultiplier * params.baseSalary;
  const uiCap = params.capMultiplier * params.regionalMinimum[input.region - 1]!;
  const siBase = Math.min(insuranceBase, siCap);
  const uiBase = Math.min(insuranceBase, uiCap);
  const si = siBase * params.employee.si;
  const hi = siBase * params.employee.hi;
  const ui = uiBase * params.employee.ui;
  const insuranceTotal = si + hi + ui;
  const preTax = g - insuranceTotal;
  const dependents = Math.max(0, Math.floor(input.dependents));
  const personalDeduction = params.personalDeduction;
  const dependentDeduction = dependents * params.dependentDeduction;
  const deductionTotal = personalDeduction + dependentDeduction;
  const taxable = Math.max(0, preTax - deductionTotal);
  const { tax, lines } = progressiveTax(taxable, params);
  const e = {
    si: siBase * params.employer.si,
    oa: siBase * params.employer.oa,
    hi: siBase * params.employer.hi,
    ui: uiBase * params.employer.ui,
  };
  const eTotal = e.si + e.oa + e.hi + e.ui;
  return {
    gross: g,
    insuranceBase,
    siBase,
    uiBase,
    si,
    hi,
    ui,
    insuranceTotal,
    preTax,
    personalDeduction,
    dependentDeduction,
    deductionTotal,
    taxable,
    brackets: lines,
    tax,
    net: g - insuranceTotal - tax,
    employer: { ...e, total: eTotal, cost: g + eTotal },
    caps: { si: siCap, ui: uiCap },
  };
}

/**
 * Net → Gross: Net(Gross) là hàm liên tục, tăng ngặt (độ dốc ≥ (1 − 10,5%) × (1 − 35%) > 0)
 * nên giải ngược bằng tìm kiếm nhị phân trên số thực tới sai số rất nhỏ.
 * Trả về null nếu đầu vào không hợp lệ.
 */
export function netToGross(net: number, input: SalaryInput, params: SalaryParams): SalaryResult | null {
  if (!(net >= 0)) return null;
  const f = (g: number) => grossToNet(g, input, params).net;
  let lo = 0;
  let hi = Math.max(1, net * 2 + 10_000_000);
  // Mở rộng cận trên cho tới khi Net(hi) ≥ net.
  for (let i = 0; i < 60 && f(hi) < net; i++) hi *= 2;
  if (f(hi) < net) return null;
  for (let i = 0; i < 200 && hi - lo > 1e-7; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < net) lo = mid;
    else hi = mid;
  }
  return grossToNet(hi, input, params);
}
