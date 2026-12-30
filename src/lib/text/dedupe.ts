/** Xoá dòng trùng / tìm dòng trùng, kèm sắp xếp. Hàm thuần, không phụ thuộc DOM. */
import { splitLines } from './lines';

export type SortMode = 'none' | 'asc' | 'desc' | 'length';

export interface DedupeOptions {
  /** Không phân biệt hoa/thường khi so trùng. */
  ignoreCase?: boolean;
  /** Bỏ khoảng trắng đầu/cuối mỗi dòng (cả khi so sánh lẫn ở kết quả). */
  trim?: boolean;
  /** Bỏ các dòng trống. */
  removeEmpty?: boolean;
  sort?: SortMode;
  /** true: chỉ giữ các dòng xuất hiện từ 2 lần trở lên (mỗi dòng một lần). */
  onlyDuplicates?: boolean;
}

export interface DedupeResult {
  lines: string[];
  before: number;
  after: number;
  removed: number;
  /** Số nhóm dòng bị trùng (dòng xuất hiện ≥ 2 lần). */
  duplicateGroups: number;
}

export function dedupeLines(text: string, opts: DedupeOptions = {}): DedupeResult {
  const input = text === '' ? [] : splitLines(text);
  const before = input.length;
  const firstSeen = new Map<string, { line: string; count: number }>();
  const order: string[] = [];
  for (const raw of input) {
    const line = opts.trim ? raw.trim() : raw;
    if (opts.removeEmpty && line.trim() === '') continue;
    const key = opts.ignoreCase ? line.toLocaleLowerCase('vi') : line;
    const e = firstSeen.get(key);
    if (e) e.count++;
    else {
      firstSeen.set(key, { line, count: 1 });
      order.push(key);
    }
  }
  let duplicateGroups = 0;
  let lines: string[] = [];
  for (const key of order) {
    const e = firstSeen.get(key)!;
    if (e.count > 1) duplicateGroups++;
    if (!opts.onlyDuplicates || e.count > 1) lines.push(e.line);
  }
  lines = sortLines(lines, opts.sort ?? 'none');
  return { lines, before, after: lines.length, removed: before - lines.length, duplicateGroups };
}

export function sortLines(lines: string[], mode: SortMode): string[] {
  if (mode === 'none') return lines;
  const coll = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
  const out = lines.slice();
  if (mode === 'asc') out.sort(coll.compare);
  else if (mode === 'desc') out.sort((a, b) => coll.compare(b, a));
  else out.sort((a, b) => a.length - b.length || coll.compare(a, b));
  return out;
}
