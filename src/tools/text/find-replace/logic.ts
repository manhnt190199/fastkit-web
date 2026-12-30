/** Chia văn bản thành các đoạn thường / đoạn khớp để tô sáng (chỉ tạo text node, không bao giờ là HTML). */

export interface Segment {
  text: string;
  mark: boolean;
}

/**
 * `ranges`: các khoảng [index, end) đã sắp xếp tăng dần, không chồng nhau.
 * Chỉ xét `limit` ký tự đầu; khoảng rỗng (match độ dài 0) bị bỏ qua.
 */
export function highlightSegments(text: string, ranges: { index: number; end: number }[], limit: number): Segment[] {
  const max = Math.min(text.length, limit);
  const out: Segment[] = [];
  let pos = 0;
  for (const r of ranges) {
    if (r.index >= max) break;
    if (r.end <= r.index || r.index < pos) continue;
    if (r.index > pos) out.push({ text: text.slice(pos, r.index), mark: false });
    const end = Math.min(r.end, max);
    out.push({ text: text.slice(r.index, end), mark: true });
    pos = end;
  }
  if (pos < max) out.push({ text: text.slice(pos, max), mark: false });
  return out;
}
