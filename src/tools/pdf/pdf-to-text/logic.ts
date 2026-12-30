/**
 * Ghép các mẩu chữ (text item) của pdf.js thành văn bản có xuống dòng — hàm thuần.
 * Giữ thứ tự nội dung của PDF (thường đúng thứ tự đọc, kể cả văn bản nhiều cột); xuống dòng khi toạ độ y
 * đổi rõ rệt, thêm dòng trống khi khoảng cách giữa hai dòng lớn (chuyển đoạn), thêm dấu cách khi hai mẩu chữ
 * trên cùng dòng cách xa nhau.
 */

export interface TextPiece {
  str: string;
  x: number;
  y: number;
  /** Chiều rộng mẩu chữ (đơn vị trang). */
  w: number;
  /** Chiều cao chữ ≈ cỡ chữ. */
  h: number;
  /** pdf.js báo hết dòng sau mẩu này. */
  eol?: boolean;
}

export function piecesToText(pieces: TextPiece[]): string {
  const lines: string[] = [];
  let line = '';
  let lastY: number | null = null;
  let lastEnd = 0;
  let lastH = 0;
  let forcedBreak = false;
  for (const p of pieces) {
    const h = Math.abs(p.h) || lastH || 10;
    if (lastY !== null) {
      const dy = Math.abs(p.y - lastY);
      const tol = Math.max(h, lastH) * 0.5;
      if (forcedBreak || dy > tol) {
        lines.push(line.replace(/\s+$/, ''));
        // Khoảng cách dòng lớn bất thường → coi là sang đoạn mới
        if (dy > Math.max(h, lastH) * 2.2) lines.push('');
        line = '';
      } else if (p.str && line && !/\s$/.test(line) && !/^\s/.test(p.str) && p.x - lastEnd > h * 0.2) {
        line += ' ';
      }
    }
    if (p.str) {
      line += p.str;
      lastY = p.y;
      lastEnd = p.x + p.w;
      lastH = h;
    }
    forcedBreak = !!p.eol && lastY !== null;
  }
  if (line) lines.push(line.replace(/\s+$/, ''));
  return lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Số ký tự "có nghĩa" (bỏ khoảng trắng) — để nhận biết trang scan không có lớp chữ. */
export const visibleChars = (s: string) => s.replace(/\s+/g, '').length;

/** Ghép văn bản các trang, tuỳ chọn có dòng phân cách "--- Trang n ---". */
export function joinPages(pages: string[], separator: ((n: number) => string) | null): string {
  if (!separator) return pages.filter((p) => p.trim()).join('\n\n');
  return pages.map((p, i) => `${separator(i + 1)}\n${p}`.trimEnd()).join('\n\n');
}
