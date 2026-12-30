/** Xoá trang PDF — hàm thuần (chỉ số trang từ 0). */
import { parsePageRanges, rangesToIndices, type PageRangeError } from '@/lib/pdf/ranges';

/** Các trang giữ lại (theo thứ tự gốc) sau khi xoá các trang trong `deleted`. */
export function keptPages(count: number, deleted: ReadonlySet<number>): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) if (!deleted.has(i)) out.push(i);
  return out;
}

/** Đánh dấu thêm các trang theo chuỗi khoảng trang ("2, 5-7"). */
export function markRanges(
  text: string,
  count: number,
  current: ReadonlySet<number>,
): { ok: true; set: Set<number>; added: number } | { ok: false; error: PageRangeError } {
  const r = parsePageRanges(text, count);
  if (!r.ok) return r;
  const set = new Set(current);
  let added = 0;
  for (const i of rangesToIndices(r.ranges, true)) {
    if (!set.has(i)) added++;
    set.add(i);
  }
  return { ok: true, set, added };
}

export function toggle(set: ReadonlySet<number>, i: number): Set<number> {
  const next = new Set(set);
  if (next.has(i)) next.delete(i);
  else next.add(i);
  return next;
}
