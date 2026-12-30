/**
 * Chia tiền nhóm.
 *  - Chia đều hoặc theo món (mỗi món chia đều cho những người dùng món đó).
 *  - Phí phục vụ/tip tính trên tiền món; VAT tính trên (tiền món + phí phục vụ).
 *  - Phần mỗi người được phân bổ bằng "phần dư lớn nhất" theo đơn vị làm tròn (1 đ hoặc 1.000 đ)
 *    để tổng các phần đúng bằng tổng hoá đơn (đã làm tròn).
 *  - Thanh toán: ghép cặp người trả thừa / trả thiếu để số lần chuyển khoản ít nhất có thể.
 */
import { roundMoney } from '@/lib/calc-kit/number';

export interface Item {
  name: string;
  amount: number;
  /** Chỉ số người dùng món này; rỗng = cả nhóm. */
  sharedBy: number[];
}

export interface BillInput {
  people: number;
  mode: 'equal' | 'items';
  /** Tổng tiền món (chế độ chia đều). */
  amount: number;
  items: Item[];
  servicePct: number;
  vatPct: number;
  /** Đơn vị làm tròn phần mỗi người: 1 hoặc 1000. */
  step: number;
}

export interface BillResult {
  subtotal: number;
  service: number;
  vat: number;
  /** Tổng hoá đơn (đồng). */
  total: number;
  /** Tổng sau khi làm tròn theo `step` = tổng các phần. */
  roundedTotal: number;
  /** Tiền món của từng người (trước phí, thuế), chưa làm tròn. */
  base: number[];
  /** Phần phải trả của từng người. */
  shares: number[];
}

/**
 * Chia `units` đơn vị nguyên theo trọng số, tổng đúng bằng `units`
 * (làm tròn xuống rồi cộng 1 cho các phần có phần dư lớn nhất; hoà thì ưu tiên người đứng trước).
 */
export function allocate(units: number, weights: number[]): number[] {
  const W = weights.reduce((s, w) => s + w, 0);
  if (W <= 0 || units <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (units * w) / W);
  const out = raw.map((x) => Math.floor(x + 1e-9));
  let left = units - out.reduce((s, x) => s + x, 0);
  const order = raw.map((x, i) => ({ i, r: x - Math.floor(x + 1e-9) })).sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; left > 0 && k < order.length; k++, left--) out[order[k]!.i]! += 1;
  return out;
}

export function splitBill(i: BillInput): BillResult {
  const n = i.people;
  let base: number[];
  if (i.mode === 'equal') {
    base = Array.from({ length: n }, () => i.amount / n);
  } else {
    base = Array.from({ length: n }, () => 0);
    for (const it of i.items) {
      const who = (it.sharedBy.length ? it.sharedBy : base.map((_, k) => k)).filter((k) => k >= 0 && k < n);
      if (!who.length || !(it.amount > 0)) continue;
      for (const k of who) base[k]! += it.amount / who.length;
    }
  }
  const subtotal = roundMoney(i.mode === 'equal' ? i.amount : i.items.reduce((s, it) => s + (it.amount > 0 ? it.amount : 0), 0));
  const service = roundMoney((subtotal * i.servicePct) / 100);
  const vat = roundMoney(((subtotal + service) * i.vatPct) / 100);
  const total = subtotal + service + vat;
  const step = i.step > 1 ? i.step : 1;
  const roundedTotal = roundMoney(total, step);
  const shares = allocate(roundedTotal / step, base).map((u) => u * step);
  return { subtotal, service, vat, total, roundedTotal, base, shares };
}

export interface Transfer {
  from: number;
  to: number;
  amount: number;
}

/**
 * Tính các khoản chuyển khoản từ số dư (dương = được nhận lại, âm = còn nợ).
 * Ghép trước các cặp bằng nhau (1 lần chuyển giải quyết 2 người), sau đó ghép người nợ nhiều nhất
 * với người được nhận nhiều nhất. Số lần chuyển ≤ (số người có số dư khác 0) − 1.
 * Số tiền được làm tròn theo `step`; phần lệch nhỏ do làm tròn được bỏ qua.
 */
export function settle(balances: number[], step = 1): Transfer[] {
  const bal = balances.map((b) => roundMoney(b));
  const out: Transfer[] = [];
  const push = (from: number, to: number, amount: number) => {
    const a = step > 1 ? roundMoney(amount, step) : amount;
    if (a > 0) out.push({ from, to, amount: a });
  };
  // 1) Cặp khớp nhau chính xác.
  for (let d = 0; d < bal.length; d++) {
    if (bal[d]! >= 0) continue;
    const c = bal.findIndex((b, k) => k !== d && b > 0 && b === -bal[d]!);
    if (c >= 0) {
      push(d, c, bal[c]!);
      bal[c] = 0;
      bal[d] = 0;
    }
  }
  // 2) Tham lam: nợ nhiều nhất trả cho người được nhận nhiều nhất.
  const eps = step > 1 ? step / 2 : 0.5;
  for (let guard = 0; guard < bal.length * 2; guard++) {
    let d = -1;
    let c = -1;
    bal.forEach((b, k) => {
      if (b < 0 && (d < 0 || b < bal[d]!)) d = k;
      if (b > 0 && (c < 0 || b > bal[c]!)) c = k;
    });
    if (d < 0 || c < 0 || -bal[d]! < eps || bal[c]! < eps) break;
    const amt = Math.min(-bal[d]!, bal[c]!);
    push(d, c, amt);
    bal[d]! += amt;
    bal[c]! -= amt;
  }
  return out;
}
