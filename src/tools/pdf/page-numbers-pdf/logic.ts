/** Đánh số trang PDF — hàm thuần. */
import type { PageNumberOpts } from '@/lib/pdf-kit/tasks';

/**
 * Trang nào được đánh số và số bao nhiêu. `selected`: chỉ số trang (0..n-1) trong phạm vi chọn;
 * bỏ qua `skip` trang ĐẦU TIÊN của tài liệu. Số đầu tiên = `start`, tăng dần theo thứ tự trang.
 * Trả về Map chỉ số trang → số hiển thị, và `last` (số lớn nhất, dùng cho dạng "1/10").
 */
export function numberPlan(selected: number[], skip: number, start: number): { map: Map<number, number>; last: number } {
  const s = Math.max(0, Math.floor(skip) || 0);
  const first = Number.isFinite(start) ? Math.floor(start) : 1;
  const pages = [...new Set(selected)].filter((i) => i >= s).sort((a, b) => a - b);
  const map = new Map<number, number>();
  pages.forEach((p, k) => map.set(p, first + k));
  return { map, last: pages.length ? first + pages.length - 1 : first };
}

export function formatPageNumber(format: PageNumberOpts['format'], word: string, n: number, total: number): string {
  switch (format) {
    case 'n':
      return String(n);
    case 'page-n':
      return `${word} ${n}`;
    case 'n-of':
      return `${n}/${total}`;
    case 'page-n-of':
      return `${word} ${n} / ${total}`;
  }
}

/**
 * Gốc vẽ (đường chân chữ, cạnh trái) cho số trang ở 6 vị trí. Toạ độ hiển thị (gốc dưới-trái).
 * `ascent`: chiều cao phần trên đường chân chữ (≈ 0.75 cỡ chữ).
 */
export function numberAnchor(
  position: PageNumberOpts['position'],
  pageW: number,
  pageH: number,
  textW: number,
  ascent: number,
  margin: number,
): { u: number; v: number } {
  const col = position[1];
  const u = col === 'l' ? margin : col === 'r' ? pageW - margin - textW : (pageW - textW) / 2;
  const v = position[0] === 't' ? pageH - margin - ascent : margin;
  return { u, v };
}
