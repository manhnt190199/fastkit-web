/** Đếm số trang PDF — thống kê khổ giấy, xuất bảng CSV/TSV (hàm thuần). */
import { detectPaper } from '@/lib/pdf-kit/paper';

/** Nhãn khổ giấy của một trang: "A4", "A4 ngang", hoặc "200 × 200 mm" nếu không phải khổ chuẩn. */
export function pageSizeLabel(widthPt: number, heightPt: number, landscapeWord: string): string {
  const m = detectPaper(widthPt, heightPt);
  if (m.paper) return m.landscape ? `${m.paper.name} ${landscapeWord}` : m.paper.name;
  return `${Math.round(m.wMm)} × ${Math.round(m.hMm)} mm`;
}

/** Đếm số lần xuất hiện, sắp xếp giảm dần theo số lượng rồi theo tên. */
export function tally(labels: Iterable<string>): [string, number][] {
  const m = new Map<string, number>();
  for (const l of labels) m.set(l, (m.get(l) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Gộp nhiều bảng thống kê. */
export function mergeTallies(list: [string, number][][]): [string, number][] {
  const m = new Map<string, number>();
  for (const t of list) for (const [k, v] of t) m.set(k, (m.get(k) ?? 0) + v);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export const formatTally = (t: [string, number][]) => t.map(([k, v]) => `${k} × ${v}`).join(', ');

/** CSV chuẩn RFC 4180 (dấu phẩy, ngoặc kép khi cần). Ô bắt đầu bằng = + - @ được thêm ' để tránh công thức khi mở bằng Excel. */
export function toCsv(rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s) && typeof v === 'string') s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

/** TSV để dán vào Excel/Google Sheets (bỏ tab/xuống dòng trong ô). */
export function toTsv(rows: (string | number)[][]): string {
  return rows.map((r) => r.map((v) => String(v).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
}
