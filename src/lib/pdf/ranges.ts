/**
 * Phân tích khoảng trang do người dùng nhập: "1-3, 5, 8-10", "7-" (tới trang cuối), "-4" (từ trang 1).
 * Hàm thuần — dùng cho Tách PDF và PDF sang ảnh. Số trang trả về tính từ 1.
 */

export interface PageRange {
  start: number;
  end: number;
}

export type PageRangeError =
  | { kind: 'empty' }
  | { kind: 'syntax'; token: string }
  | { kind: 'outOfRange'; token: string; max: number }
  | { kind: 'reversed'; token: string };

export type ParseResult = { ok: true; ranges: PageRange[] } | { ok: false; error: PageRangeError };

const TOKEN = /^(\d+)?\s*-\s*(\d+)?$|^(\d+)$/;

export function parsePageRanges(input: string, pageCount: number): ParseResult {
  // Chấp nhận gạch nối dài (–, —) và dấu chấm phẩy làm dấu phân cách
  const text = input.replace(/[–—−]/g, '-').trim();
  if (!text) return { ok: false, error: { kind: 'empty' } };
  const ranges: PageRange[] = [];
  for (const raw of text.split(/[,;]/)) {
    const token = raw.trim();
    if (!token) continue;
    const m = TOKEN.exec(token);
    if (!m) return { ok: false, error: { kind: 'syntax', token } };
    let start: number;
    let end: number;
    if (m[3] !== undefined) {
      start = end = Number(m[3]);
    } else {
      if (m[1] === undefined && m[2] === undefined) return { ok: false, error: { kind: 'syntax', token } };
      start = m[1] !== undefined ? Number(m[1]) : 1;
      end = m[2] !== undefined ? Number(m[2]) : pageCount;
    }
    if (start < 1 || end < 1 || start > pageCount || end > pageCount)
      return { ok: false, error: { kind: 'outOfRange', token, max: pageCount } };
    if (start > end) return { ok: false, error: { kind: 'reversed', token } };
    ranges.push({ start, end });
  }
  if (!ranges.length) return { ok: false, error: { kind: 'empty' } };
  return { ok: true, ranges };
}

/** Khoảng → danh sách chỉ số trang (tính từ 0), giữ thứ tự nhập. `unique` bỏ trang trùng. */
export function rangesToIndices(ranges: PageRange[], unique = false): number[] {
  const out: number[] = [];
  const seen = new Set<number>();
  for (const r of ranges) {
    for (let p = r.start; p <= r.end; p++) {
      if (unique) {
        if (seen.has(p)) continue;
        seen.add(p);
      }
      out.push(p - 1);
    }
  }
  return out;
}

/** Chia `pageCount` trang thành các nhóm mỗi nhóm `size` trang (chỉ số từ 0). */
export function chunkPages(pageCount: number, size: number): number[][] {
  const n = Math.max(1, Math.floor(size));
  const groups: number[][] = [];
  for (let i = 0; i < pageCount; i += n) {
    const g: number[] = [];
    for (let j = i; j < Math.min(pageCount, i + n); j++) g.push(j);
    groups.push(g);
  }
  return groups;
}

/** Nhãn ngắn cho một nhóm trang (dùng trong tên file): [0,1,2] → "1-3", [0,1,4] → "1-2_5". */
export function groupLabel(indices: number[], maxLen = 40): string {
  const runs: string[] = [];
  let i = 0;
  while (i < indices.length) {
    let j = i;
    while (j + 1 < indices.length && indices[j + 1] === indices[j]! + 1) j++;
    const a = indices[i]! + 1;
    const b = indices[j]! + 1;
    runs.push(a === b ? String(a) : `${a}-${b}`);
    i = j + 1;
  }
  const s = runs.join('_');
  return s.length > maxLen ? `${s.slice(0, maxLen).replace(/[_-]\d*$/, '')}_` : s;
}
