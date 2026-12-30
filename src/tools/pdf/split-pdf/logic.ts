/** Logic thuần của Tách PDF: chế độ tách → danh sách nhóm trang (chỉ số từ 0), mỗi nhóm là một file. */
import { chunkPages, parsePageRanges, rangesToIndices, type PageRangeError } from '@/lib/pdf/ranges';

export type SplitMode = 'ranges' | 'single' | 'every';

export interface SplitOptions {
  mode: SplitMode;
  /** Chế độ 'ranges': chuỗi người dùng nhập. */
  ranges: string;
  /** Chế độ 'ranges': gộp mọi khoảng thành MỘT file (true) hay mỗi khoảng một file (false). */
  mergeRanges: boolean;
  /** Chế độ 'every': số trang mỗi file. */
  every: number;
}

export type SplitPlan = { ok: true; groups: number[][] } | { ok: false; error: PageRangeError | { kind: 'every' } };

export function planSplit(opts: SplitOptions, pageCount: number): SplitPlan {
  if (opts.mode === 'single') return { ok: true, groups: chunkPages(pageCount, 1) };
  if (opts.mode === 'every') {
    const n = Math.floor(opts.every);
    if (!Number.isFinite(n) || n < 1 || n > pageCount) return { ok: false, error: { kind: 'every' } };
    return { ok: true, groups: chunkPages(pageCount, n) };
  }
  const parsed = parsePageRanges(opts.ranges, pageCount);
  if (!parsed.ok) return parsed;
  if (opts.mergeRanges) return { ok: true, groups: [rangesToIndices(parsed.ranges)] };
  return { ok: true, groups: parsed.ranges.map((r) => rangesToIndices([r])) };
}
