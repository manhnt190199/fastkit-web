/**
 * So sánh văn bản (diff) tự viết, không phụ thuộc thư viện.
 *
 * Thuật toán:
 *  1. Diff theo DÒNG bằng Myers O(ND) (mỗi dòng được đổi thành một số nguyên để so nhanh).
 *     Trước đó cắt phần đầu/cuối giống nhau. Nếu số khác biệt D vượt ngưỡng (văn bản rất khác nhau)
 *     → dùng "neo" là các dòng xuất hiện đúng một lần ở cả hai bên (kiểu patience diff), rồi diff
 *     từng đoạn giữa các neo; vẫn quá lớn thì coi cả đoạn là xoá + thêm. Nhờ vậy không bao giờ treo.
 *  2. Dòng bị sửa (một khối xoá đi kèm khối thêm) được ghép cặp, rồi diff theo TỪ trong cặp dòng đó
 *     để tô đúng phần thay đổi.
 *
 * Kết quả chỉ chứa chuỗi thuần; giao diện hiển thị bằng text node (không bao giờ diễn giải HTML).
 */
import { splitLines } from './lines';

export interface DiffOptions {
  /** Không phân biệt hoa/thường. */
  ignoreCase?: boolean;
  /** Bỏ qua khác biệt khoảng trắng (thừa/thiếu dấu cách, thụt đầu dòng, cuối dòng). */
  ignoreWhitespace?: boolean;
}

/** Một đoạn trong dòng bị sửa; `c` = true nếu là phần thay đổi. */
export interface Seg {
  t: string;
  c: boolean;
}

export interface DiffLine {
  /** Số dòng (bắt đầu từ 1) trong văn bản tương ứng. */
  no: number;
  text: string;
  /** Chỉ có ở dòng bị sửa: các đoạn giống/khác. */
  segs?: Seg[];
}

export type RowKind = 'equal' | 'add' | 'del' | 'mod';

export interface DiffRow {
  kind: RowKind;
  /** Dòng ở văn bản gốc (A). */
  a?: DiffLine;
  /** Dòng ở văn bản mới (B). */
  b?: DiffLine;
}

export interface DiffStats {
  added: number;
  removed: number;
  modified: number;
  unchanged: number;
}

export interface DiffResult {
  rows: DiffRow[];
  stats: DiffStats;
  identical: boolean;
  /** true nếu phải dùng phương án dự phòng (kết quả có thể chưa tối ưu). */
  coarse: boolean;
}

/** Số dòng tối đa mỗi bên. */
export const MAX_DIFF_LINES = 20_000;
/** Ngưỡng nên chuyển sang Web Worker. */
export const WORKER_THRESHOLD_CHARS = 100_000;
export const WORKER_THRESHOLD_LINES = 3_000;

/** Số khác biệt tối đa Myers được phép tính (bộ nhớ ~ D² số nguyên). */
const MAX_D_LINES = 2_000;
const MAX_D_WORDS = 400;
const MAX_WORD_TOKENS = 2_000;

const EQ = 0;
const DEL = 1;
const INS = 2;
type Op = typeof EQ | typeof DEL | typeof INS;

// ─────────────────────────── Myers O(ND) ───────────────────────────

/**
 * Myers trên hai dãy số nguyên. Trả về chuỗi thao tác (EQ/DEL/INS) theo thứ tự xuôi,
 * hoặc null nếu số khác biệt vượt maxD.
 */
export function myers(a: ArrayLike<number>, b: ArrayLike<number>, maxD: number): Op[] | null {
  const n = a.length;
  const m = b.length;
  const max = Math.min(n + m, maxD);
  const off = max + 1;
  const v = new Int32Array(2 * max + 3);
  // trace[d] = ảnh chụp V (chỉ đoạn k ∈ [-d, d]) TRƯỚC bước d → bộ nhớ tổng ~ D².
  const trace: Int32Array[] = [];
  for (let d = 0; d <= max; d++) {
    trace.push(v.slice(off - d, off + d + 1));
    for (let k = -d; k <= d; k += 2) {
      let x =
        k === -d || (k !== d && v[off + k - 1]! < v[off + k + 1]!) ? v[off + k + 1]! : v[off + k - 1]! + 1;
      let y = x - k;
      while (x < n && y < m && y >= 0 && a[x] === b[y]) {
        x++;
        y++;
      }
      v[off + k] = x;
      if (x >= n && y >= m) return backtrack(trace, d, n, m);
    }
  }
  return null;
}

function backtrack(trace: Int32Array[], dEnd: number, n: number, m: number): Op[] {
  const ops: Op[] = [];
  let x = n;
  let y = m;
  for (let d = dEnd; d > 0; d--) {
    const snap = trace[d]!;
    const get = (k: number) => snap[k + d]!;
    const k = x - y;
    const prevK = k === -d || (k !== d && get(k - 1) < get(k + 1)) ? k + 1 : k - 1;
    const prevX = get(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      ops.push(EQ);
      x--;
      y--;
    }
    ops.push(x === prevX ? INS : DEL);
    x = prevX;
    y = prevY;
  }
  while (x > 0 && y > 0) {
    ops.push(EQ);
    x--;
    y--;
  }
  return ops.reverse();
}

// ─────────────────── Diff có giới hạn + dự phòng bằng neo ───────────────────

interface Ctx {
  out: Op[];
  maxD: number;
  coarse: boolean;
}

function pushN(out: Op[], op: Op, n: number) {
  for (let i = 0; i < n; i++) out.push(op);
}

/** Diff hai dãy số nguyên, luôn trả về kết quả (không treo). */
export function diffIds(a: Int32Array, b: Int32Array, maxD: number): { ops: Op[]; coarse: boolean } {
  const ctx: Ctx = { out: [], maxD, coarse: false };
  diffRange(a, b, ctx, 0);
  return { ops: ctx.out, coarse: ctx.coarse };
}

function diffRange(a: Int32Array, b: Int32Array, ctx: Ctx, depth: number) {
  const { out } = ctx;
  // Cắt phần đầu giống nhau
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  // Cắt phần cuối giống nhau
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf])
    suf++;
  pushN(out, EQ, pre);
  const A = a.subarray(pre, a.length - suf);
  const B = b.subarray(pre, b.length - suf);
  if (A.length === 0 || B.length === 0) {
    pushN(out, DEL, A.length);
    pushN(out, INS, B.length);
  } else {
    const ops = myers(A, B, ctx.maxD);
    if (ops) for (const o of ops) out.push(o);
    else diffByAnchors(A, B, ctx, depth);
  }
  pushN(out, EQ, suf);
}

/** Dự phòng: neo theo phần tử xuất hiện đúng một lần ở cả hai bên, giữ thứ tự (LIS). */
function diffByAnchors(a: Int32Array, b: Int32Array, ctx: Ctx, depth: number) {
  ctx.coarse = true;
  const anchors = depth < 6 ? uniqueAnchors(a, b) : [];
  if (!anchors.length) {
    pushN(ctx.out, DEL, a.length);
    pushN(ctx.out, INS, b.length);
    return;
  }
  let ai = 0;
  let bi = 0;
  for (const [x, y] of anchors) {
    diffRange(a.subarray(ai, x), b.subarray(bi, y), ctx, depth + 1);
    ctx.out.push(EQ);
    ai = x + 1;
    bi = y + 1;
  }
  diffRange(a.subarray(ai), b.subarray(bi), ctx, depth + 1);
}

function uniqueAnchors(a: Int32Array, b: Int32Array): [number, number][] {
  const ca = new Map<number, number>(); // id → vị trí (−1 nếu xuất hiện nhiều lần)
  for (let i = 0; i < a.length; i++) ca.set(a[i]!, ca.has(a[i]!) ? -1 : i);
  const cb = new Map<number, number>();
  for (let j = 0; j < b.length; j++) cb.set(b[j]!, cb.has(b[j]!) ? -1 : j);
  const pairs: [number, number][] = [];
  for (let i = 0; i < a.length; i++) {
    const pa = ca.get(a[i]!)!;
    const pb = cb.get(a[i]!);
    if (pa === i && pb !== undefined && pb >= 0) pairs.push([i, pb]);
  }
  return longestIncreasing(pairs);
}

/** Dãy con tăng dài nhất theo vị trí bên B (pairs đã tăng theo A). O(k log k). */
function longestIncreasing(pairs: [number, number][]): [number, number][] {
  const tails: number[] = []; // chỉ số trong pairs
  const prev = new Int32Array(pairs.length).fill(-1);
  for (let i = 0; i < pairs.length; i++) {
    const y = pairs[i]![1];
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pairs[tails[mid]!]![1] < y) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) prev[i] = tails[lo - 1]!;
    tails[lo] = i;
  }
  const out: [number, number][] = [];
  let k = tails.length ? tails[tails.length - 1]! : -1;
  while (k >= 0) {
    out.push(pairs[k]!);
    k = prev[k]!;
  }
  return out.reverse();
}

// ─────────────────────────── Diff theo dòng / từ ───────────────────────────

function lineKey(s: string, o: DiffOptions): string {
  let k = s;
  if (o.ignoreWhitespace) k = k.replace(/\s+/gu, ' ').trim();
  if (o.ignoreCase) k = k.toLocaleLowerCase('vi');
  return k;
}

function intern(keys: string[], dict: Map<string, number>): Int32Array {
  const out = new Int32Array(keys.length);
  for (let i = 0; i < keys.length; i++) {
    let id = dict.get(keys[i]!);
    if (id === undefined) {
      id = dict.size;
      dict.set(keys[i]!, id);
    }
    out[i] = id;
  }
  return out;
}

/** Tách dòng thành token: cụm chữ/số, cụm khoảng trắng, hoặc từng ký tự dấu câu. */
export function tokenize(line: string): string[] {
  return line.match(/[\p{L}\p{N}\p{M}_]+|\s+|[^\p{L}\p{N}\p{M}_\s]/gu) ?? [];
}

/** Diff theo từ trong một cặp dòng. Trả về null nếu quá phức tạp (khi đó cả dòng được tô). */
export function diffWords(
  a: string,
  b: string,
  o: DiffOptions = {},
): { a: Seg[]; b: Seg[]; similarity: number } | null {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.length > MAX_WORD_TOKENS || tb.length > MAX_WORD_TOKENS) return null;
  const key = (t: string) => {
    if (o.ignoreWhitespace && /^\s+$/u.test(t)) return ' ';
    return o.ignoreCase ? t.toLocaleLowerCase('vi') : t;
  };
  const dict = new Map<string, number>();
  const ia = intern(ta.map(key), dict);
  const ib = intern(tb.map(key), dict);
  const ops = myers(ia, ib, MAX_D_WORDS);
  if (!ops) return null;
  const sa: Seg[] = [];
  const sb: Seg[] = [];
  const push = (segs: Seg[], t: string, c: boolean) => {
    const last = segs[segs.length - 1];
    if (last && last.c === c) last.t += t;
    else segs.push({ t, c });
  };
  let i = 0;
  let j = 0;
  let same = 0;
  for (const op of ops) {
    if (op === EQ) {
      // Khoảng trắng chỉ khác về số lượng (khi bỏ qua khoảng trắng) vẫn hiển thị đúng văn bản gốc từng bên.
      push(sa, ta[i]!, false);
      push(sb, tb[j]!, false);
      same += ta[i]!.length;
      i++;
      j++;
    } else if (op === DEL) push(sa, ta[i++]!, true);
    else push(sb, tb[j++]!, true);
  }
  const total = Math.max(a.length, b.length) || 1;
  return { a: sa, b: sb, similarity: same / total };
}

export class DiffTooLargeError extends Error {
  code = 'tooLarge' as const;
  constructor(public lines: number) {
    super('too many lines');
  }
}

/** So sánh hai văn bản theo dòng, kèm chi tiết theo từ ở dòng bị sửa. */
export function diffTexts(textA: string, textB: string, o: DiffOptions = {}): DiffResult {
  const la = textA === '' ? [] : splitLines(textA);
  const lb = textB === '' ? [] : splitLines(textB);
  const maxLines = Math.max(la.length, lb.length);
  if (maxLines > MAX_DIFF_LINES) throw new DiffTooLargeError(maxLines);

  const dict = new Map<string, number>();
  const ia = intern(
    la.map((s) => lineKey(s, o)),
    dict,
  );
  const ib = intern(
    lb.map((s) => lineKey(s, o)),
    dict,
  );
  const { ops, coarse } = diffIds(ia, ib, MAX_D_LINES);

  const rows: DiffRow[] = [];
  const stats: DiffStats = { added: 0, removed: 0, modified: 0, unchanged: 0 };
  let i = 0;
  let j = 0;
  let k = 0;
  while (k < ops.length) {
    if (ops[k] === EQ) {
      rows.push({ kind: 'equal', a: { no: i + 1, text: la[i]! }, b: { no: j + 1, text: lb[j]! } });
      stats.unchanged++;
      i++;
      j++;
      k++;
      continue;
    }
    // Gom một khối thay đổi liên tiếp (xoá và thêm xen kẽ).
    const dels: DiffLine[] = [];
    const inss: DiffLine[] = [];
    while (k < ops.length && ops[k] !== EQ) {
      if (ops[k] === DEL) {
        dels.push({ no: i + 1, text: la[i]! });
        i++;
      } else {
        inss.push({ no: j + 1, text: lb[j]! });
        j++;
      }
      k++;
    }
    const pairs = Math.min(dels.length, inss.length);
    for (let p = 0; p < pairs; p++) {
      const a = dels[p]!;
      const b = inss[p]!;
      const w = diffWords(a.text, b.text, o);
      // Hai dòng gần như không liên quan → vẫn ghép hàng nhưng tô cả dòng.
      if (w && w.similarity >= 0.2) {
        a.segs = w.a;
        b.segs = w.b;
      } else {
        a.segs = [{ t: a.text, c: true }];
        b.segs = [{ t: b.text, c: true }];
      }
      rows.push({ kind: 'mod', a, b });
      stats.modified++;
    }
    for (let p = pairs; p < dels.length; p++) {
      rows.push({ kind: 'del', a: dels[p]! });
      stats.removed++;
    }
    for (let p = pairs; p < inss.length; p++) {
      rows.push({ kind: 'add', b: inss[p]! });
      stats.added++;
    }
  }
  return {
    rows,
    stats,
    identical: stats.added + stats.removed + stats.modified === 0,
    coarse,
  };
}

/** Văn bản dạng "unified" đơn giản (+/−/ khoảng trắng đầu dòng) để sao chép hoặc tải về. */
export function toUnifiedText(rows: DiffRow[]): string {
  const out: string[] = [];
  for (const r of rows) {
    if (r.kind === 'equal') out.push(`  ${r.b!.text}`);
    if (r.kind === 'del' || r.kind === 'mod') out.push(`- ${r.a!.text}`);
    if (r.kind === 'add' || r.kind === 'mod') out.push(`+ ${r.b!.text}`);
  }
  return out.join('\n');
}
