/**
 * PDF sang Excel — phần thuần (test được trong Node): dựng bảng từ các mẩu chữ của pdf.js.
 *
 * 1. Hàng: gom mẩu chữ có cùng đường chân chữ (sai lệch theo chiều cao chữ).
 * 2. Ô: trong một hàng, mẩu cách nhau xa (≥ ~0,8 cỡ chữ) hoặc có ≥ 2 dấu cách liền là hai ô khác nhau.
 * 3. Cột: hợp các khoảng x của ô ở mọi hàng có ≥ 2 ô; chỗ trống chung giữa các hàng là ranh giới cột.
 *    Ô quá rộng (tiêu đề, đoạn văn) không tham gia xác định cột, được xếp theo mép trái của nó.
 * 4. Số: nhận dạng kiểu Việt Nam "1.234.567,89" và kiểu Anh "1,234,567.89", phần trăm, số âm trong ngoặc;
 *    mã có số 0 đứng đầu (số điện thoại, CCCD) hoặc chuỗi số dài giữ nguyên dạng chữ.
 *
 * Toạ độ: hệ thiết bị của viewport pdf.js (point, gốc trên trái, y = đường chân chữ, tăng xuống dưới).
 */
import type { NumFormat, XlsxCell, XlsxSheet } from '@/lib/ooxml/xlsx';

export interface XPiece {
  str: string;
  x: number;
  y: number;
  w: number;
  /** Chiều cao ≈ cỡ chữ. */
  h: number;
}

export interface Chunk {
  text: string;
  x0: number;
  x1: number;
}

export interface Row {
  y: number;
  h: number;
  chunks: Chunk[];
}

/**
 * Chuyển text item của pdf.js sang mẩu chữ hệ thiết bị (viewport.transform × item.transform).
 * Bỏ chữ xoay/dọc (không thuộc bảng nằm ngang).
 */
export function toXPiece(
  str: string,
  item: readonly number[],
  width: number,
  height: number,
  vp: readonly number[],
): XPiece | null {
  if (!str || item.length < 6 || vp.length < 6) return null;
  const [a, b, c, d, e, f] = vp as [number, number, number, number, number, number];
  const [ia, ib, ic, id, ie, iff] = item as [number, number, number, number, number, number];
  const m0 = a * ia + c * ib;
  const m1 = b * ia + d * ib;
  const m2 = a * ic + c * id;
  const m3 = b * ic + d * id;
  const x = a * ie + c * iff + e;
  const y = b * ie + d * iff + f;
  if (!(m0 > 0) || Math.abs(m1) > m0 * 0.1) return null;
  const h = Math.hypot(m2, m3) || Math.abs(height);
  if (!(h > 0) || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { str, x, y, w: Math.max(0, width), h };
}

/** Tách mẩu chữ có ≥ 2 dấu cách liền (hoặc tab) thành nhiều mẩu, ước vị trí x theo tỉ lệ ký tự. */
export function splitWideSpaces(p: XPiece): XPiece[] {
  if (!/\S(?: {2,}|\t)\S/.test(p.str)) return [p];
  const chars = Array.from(p.str);
  const cw = chars.length ? p.w / chars.length : 0;
  const out: XPiece[] = [];
  const re = /\S+(?: \S+)*/g;
  // Chỉ số theo code point để ước vị trí đúng với ký tự ngoài BMP
  for (const m of p.str.matchAll(re)) {
    const start = Array.from(p.str.slice(0, m.index)).length;
    const len = Array.from(m[0]).length;
    out.push({ str: m[0], x: p.x + start * cw, y: p.y, w: len * cw, h: p.h });
  }
  return out;
}

/** Gom mẩu chữ thành hàng rồi thành ô (chunk). */
export function buildRows(pieces: readonly XPiece[]): Row[] {
  const items = pieces.flatMap(splitWideSpaces).filter((p) => p.str.trim());
  items.sort((a, b) => a.y - b.y || a.x - b.x);
  const groups: XPiece[][] = [];
  let cur: XPiece[] = [];
  let y = 0;
  let h = 0;
  for (const p of items) {
    if (cur.length && Math.abs(p.y - y) <= 0.5 * Math.max(p.h, h)) {
      cur.push(p);
      h = Math.max(h, p.h);
      continue;
    }
    if (cur.length) groups.push(cur);
    cur = [p];
    y = p.y;
    h = p.h;
  }
  if (cur.length) groups.push(cur);

  return groups.map((g) => {
    g.sort((a, b) => a.x - b.x);
    const rowH = Math.max(...g.map((p) => p.h));
    const chunks: Chunk[] = [];
    let c: Chunk | null = null;
    for (const p of g) {
      const text = p.str.trim();
      const x0 = p.x + (p.str.length - p.str.trimStart().length) * (p.w / Math.max(1, p.str.length));
      const x1 = p.x + p.w;
      if (c && x0 - c.x1 <= 0.8 * p.h) {
        const gap = x0 - c.x1;
        c.text += gap > 0.15 * p.h && !/^\p{M}/u.test(text) ? ` ${text}` : text;
        c.x1 = Math.max(c.x1, x1);
      } else {
        c = { text, x0, x1 };
        chunks.push(c);
      }
    }
    for (const ch of chunks) ch.text = ch.text.normalize('NFC');
    return { y: g[0]!.y, h: rowH, chunks };
  });
}

export type Segment = [number, number];

/** Khoảng x của các cột, suy ra từ mọi hàng có ≥ 2 ô. */
export function columnSegments(rows: readonly Row[]): Segment[] {
  const all = rows.flatMap((r) => r.chunks);
  if (!all.length) return [];
  const minX = Math.min(...all.map((c) => c.x0));
  const maxX = Math.max(...all.map((c) => c.x1));
  const width = Math.max(1, maxX - minX);
  const hs = rows.map((r) => r.h).sort((a, b) => a - b);
  const medH = hs[hs.length >> 1] ?? 10;
  const minGap = Math.max(1, 0.25 * medH);
  const intervals = rows
    .filter((r) => r.chunks.length >= 2)
    .flatMap((r) => r.chunks)
    .filter((c) => c.x1 - c.x0 <= 0.4 * width)
    .map((c): Segment => [c.x0, c.x1])
    .sort((a, b) => a[0] - b[0]);
  if (!intervals.length) return [[minX, maxX]];
  const segs: Segment[] = [];
  for (const iv of intervals) {
    const last = segs[segs.length - 1];
    if (last && iv[0] <= last[1] + minGap) last[1] = Math.max(last[1], iv[1]);
    else segs.push([iv[0], iv[1]]);
  }
  return segs;
}

function overlap(c: Chunk, s: Segment): number {
  return Math.max(0, Math.min(c.x1, s[1]) - Math.max(c.x0, s[0]));
}

/** Chọn cột cho một ô. */
export function columnOf(c: Chunk, segs: readonly Segment[], width: number): number {
  if (segs.length <= 1) return 0;
  const touched = segs.filter((s) => overlap(c, s) > 0).length;
  if (c.x1 - c.x0 > 0.4 * width || touched > 1) {
    // Ô rộng/vắt qua nhiều cột (tiêu đề, đoạn văn): xếp vào cột cuối cùng bắt đầu trước mép trái của ô
    let i = 0;
    segs.forEach((s, k) => {
      if (s[0] <= c.x0 + 1) i = k;
    });
    return i;
  }
  let best = -1;
  let bestOv = 0;
  segs.forEach((s, i) => {
    const ov = overlap(c, s);
    if (ov > bestOv) [best, bestOv] = [i, ov];
  });
  if (best >= 0) return best;
  // Nằm trong khe giữa hai cột → cột gần nhất theo tâm
  const mid = (c.x0 + c.x1) / 2;
  let near = 0;
  let dist = Infinity;
  segs.forEach((s, i) => {
    const d = mid < s[0] ? s[0] - mid : mid > s[1] ? mid - s[1] : 0;
    if (d < dist) [near, dist] = [i, d];
  });
  return near;
}

/** Hàng → lưới chữ (mọi hàng cùng số cột), bỏ cột trống hoàn toàn. */
export function rowsToGrid(rows: readonly Row[]): string[][] {
  const segs = columnSegments(rows);
  const all = rows.flatMap((r) => r.chunks);
  if (!all.length) return [];
  const width = Math.max(1, Math.max(...all.map((c) => c.x1)) - Math.min(...all.map((c) => c.x0)));
  const n = Math.max(1, segs.length);
  const grid = rows.map((r) => {
    const cells: string[] = Array.from({ length: n }, () => '');
    for (const c of r.chunks) {
      const i = columnOf(c, segs, width);
      cells[i] = cells[i] ? `${cells[i]} ${c.text}` : c.text;
    }
    return cells;
  });
  const keep = Array.from({ length: n }, (_, i) => grid.some((row) => row[i]));
  return grid.map((row) => row.filter((_, i) => keep[i]));
}

// ───────────────────────────── Số ─────────────────────────────

/** "dot" = kiểu Việt Nam (1.234.567,89); "comma" = kiểu Anh (1,234,567.89). Tên theo dấu phân cách hàng nghìn. */
export type Convention = 'dot' | 'comma';

export interface ParsedNumber {
  value: number;
  fmt: NumFormat;
}

/** Đoán quy ước dấu số của tài liệu từ các chuỗi số rõ nghĩa; hoà → `fallback`. */
export function detectConvention(texts: Iterable<string>, fallback: Convention): Convention {
  let dot = 0;
  let comma = 0;
  for (const raw of texts) {
    const s = raw.trim();
    if (!/\d/.test(s)) continue;
    if (/\d\.\d{3}\.\d{3}(?!\d)/.test(s) || /\d\.\d{3},\d/.test(s)) dot += 3;
    else if (/(?:^|[^\d.,])\d+,\d{1,2}(?![\d.,])/.test(s)) dot += 1;
    if (/\d,\d{3},\d{3}(?!\d)/.test(s) || /\d,\d{3}\.\d/.test(s)) comma += 3;
    else if (/(?:^|[^\d.,])\d+\.\d{1,2}(?![\d.,])/.test(s)) comma += 1;
  }
  return dot > comma ? 'dot' : comma > dot ? 'comma' : fallback;
}

const CURRENCY_PRE = /^(?:[$€£¥₫]|VNĐ|VND|USD|EUR)\s*/i;
const CURRENCY_POST = /\s*(?:[$€£¥₫đ]|VNĐ|VND|USD|EUR|đồng)$/i;

/**
 * Đọc chuỗi thành số theo quy ước `conv`. Trả null nếu không phải số "an toàn" để chuyển
 * (ngày tháng, mã có số 0 đầu, chuỗi số dài ≥ 10 chữ số không có dấu phân cách, số mục 1.2.3…).
 */
export function parseNumber(raw: string, conv: Convention): ParsedNumber | null {
  let s = raw
    .normalize('NFKC')
    .replace(/[\u00a0\u2007\u2009\u202f]/g, ' ')
    .trim();
  if (!s || s.length > 40 || !/\d/.test(s)) return null;
  let neg = false;
  const paren = /^\((.*)\)$/.exec(s);
  if (paren) {
    neg = true;
    s = paren[1]!.trim();
  }
  let percent = false;
  // Dấu, ký hiệu tiền tệ, phần trăm có thể đứng trước/sau nhau: bóc lần lượt
  for (let i = 0; i < 3; i++) {
    const before = s;
    if (/^[-−–]/.test(s)) {
      if (neg) return null;
      neg = true;
      s = s.slice(1).trim();
    } else if (s.startsWith('+')) s = s.slice(1).trim();
    if (/[-−]$/.test(s) && !neg) {
      neg = true;
      s = s.slice(0, -1).trim();
    }
    if (s.endsWith('%')) {
      if (percent) return null;
      percent = true;
      s = s.slice(0, -1).trim();
    }
    s = s.replace(CURRENCY_PRE, '').replace(CURRENCY_POST, '').trim();
    if (s === before) break;
  }
  if (!/^\d[\d., ]*$/.test(s) || !/\d$/.test(s)) return null;
  // Dấu cách làm phân cách hàng nghìn: chỉ chấp nhận dạng "1 234 567"
  if (s.includes(' ')) {
    if (!/^\d{1,3}(?: \d{3})+(?:[.,]\d+)?$/.test(s)) return null;
    s = s.replace(/ /g, '');
  }
  // Mã có số 0 đứng đầu (0912…, 007) → giữ dạng chữ
  if (/^0\d/.test(s)) return null;

  const group = conv === 'dot' ? '.' : ',';
  const dots = (s.match(/\./g) ?? []).length;
  const commas = (s.match(/,/g) ?? []).length;
  let intPart = s;
  let frac = '';
  let grouped = false;
  if (dots && commas) {
    const g = s.lastIndexOf('.') > s.lastIndexOf(',') ? ',' : '.';
    const d = g === '.' ? ',' : '.';
    if ((s.match(new RegExp(`\\${d}`, 'g')) ?? []).length !== 1) return null;
    [intPart, frac] = s.split(d) as [string, string];
    if (!new RegExp(`^\\d{1,3}(?:\\${g}\\d{3})+$`).test(intPart)) return null;
    intPart = intPart.split(g).join('');
    grouped = true;
  } else if (dots || commas) {
    const c = dots ? '.' : ',';
    const n = dots || commas;
    const parts = s.split(c);
    if (n >= 2) {
      if (!new RegExp(`^\\d{1,3}(?:\\${c}\\d{3})+$`).test(s)) return null;
      intPart = parts.join('');
      grouped = true;
    } else {
      const [a, b] = parts as [string, string];
      const ambiguous = b.length === 3 && a.length <= 3 && a !== '0';
      if (ambiguous && c === group) {
        intPart = a + b;
        grouped = true;
      } else {
        // "12,5" / "3.14" / "1234.567" / "0.500", hoặc "1.234" khi dấu chấm là dấu thập phân của tài liệu
        intPart = a;
        frac = b;
      }
    }
  } else if (s.length >= 10) {
    // Chuỗi số dài không có dấu phân cách: thường là số tài khoản, mã số → giữ dạng chữ
    return null;
  }
  if (!/^\d+$/.test(intPart) || (frac && !/^\d+$/.test(frac))) return null;
  if (intPart.replace(/^0+/, '').length + frac.length > 15) return null; // vượt độ chính xác của Excel
  let value = Number(frac ? `${intPart}.${frac}` : intPart);
  if (!Number.isFinite(value)) return null;
  if (neg) value = -value;
  if (percent) {
    value /= 100;
    return { value: Number(value.toPrecision(15)), fmt: frac ? 'percent2' : 'percent0' };
  }
  const fmt: NumFormat = grouped
    ? frac
      ? frac.length <= 2
        ? 'grouped2'
        : 'general'
      : 'grouped0'
    : 'general';
  return { value, fmt };
}

// ───────────────────────────── Sheet ─────────────────────────────

/** Độ rộng cột (ký tự Excel) theo nội dung dài nhất, trong khoảng 6–60. */
export function estimateColWidths(grid: readonly (readonly string[])[]): number[] {
  const n = Math.max(0, ...grid.map((r) => r.length));
  return Array.from({ length: n }, (_, i) => {
    const longest = Math.max(0, ...grid.map((r) => Array.from(r[i] ?? '').length));
    return Math.min(60, Math.max(6, longest + 2));
  });
}

export function gridToCells(
  grid: readonly (readonly string[])[],
  conv: Convention,
  convertNumbers: boolean,
): XlsxCell[][] {
  return grid.map((row) =>
    row.map((text): XlsxCell => {
      if (!text) return null;
      if (convertNumbers) {
        const n = parseNumber(text, conv);
        if (n) return { v: n.value, fmt: n.fmt };
      }
      return text;
    }),
  );
}

export interface XPage {
  pieces: XPiece[];
}

export interface SheetsResult {
  sheets: XlsxSheet[];
  /** Lưới chữ của từng sheet (để xem trước). */
  grids: string[][][];
  /** Số trang không có chữ (thứ tự 1-based). */
  emptyPages: number[];
  convention: Convention;
}

export interface SheetsOptions {
  mode: 'per-page' | 'single';
  convertNumbers: boolean;
  /** Quy ước số khi tài liệu không đủ dấu hiệu (theo ngôn ngữ giao diện). */
  fallback: Convention;
  /** Tên sheet cho trang n (chế độ mỗi trang một sheet). */
  pageName: (n: number) => string;
  /** Tên sheet ở chế độ gộp. */
  singleName: string;
}

/** Từ các trang → sheet Excel. */
export function buildSheets(pages: readonly XPage[], opts: SheetsOptions): SheetsResult {
  const pageRows = pages.map((p) => buildRows(p.pieces));
  const emptyPages = pageRows.flatMap((r, i) => (r.length ? [] : [i + 1]));
  const texts = pageRows.flatMap((rows) => rows.flatMap((r) => r.chunks.map((c) => c.text)));
  const convention = detectConvention(texts, opts.fallback);
  const sheets: XlsxSheet[] = [];
  const grids: string[][][] = [];
  const add = (name: string, grid: string[][]) => {
    sheets.push({
      name,
      rows: gridToCells(grid, convention, opts.convertNumbers),
      colWidths: estimateColWidths(grid),
    });
    grids.push(grid);
  };
  if (opts.mode === 'single') {
    const all = pageRows.flat();
    if (all.length) add(opts.singleName, rowsToGrid(all));
  } else {
    pageRows.forEach((rows, i) => {
      if (rows.length) add(opts.pageName(i + 1), rowsToGrid(rows));
    });
  }
  return { sheets, grids, emptyPages, convention };
}
