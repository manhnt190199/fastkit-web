/** Thêm chữ vào PDF — hàm thuần. */

/** Khoảng cách dòng (bội số cỡ chữ) và vị trí đường chân chữ dòng đầu tính từ mép trên khối chữ. Khớp CSS xem trước. */
export const LINE_HEIGHT = 1.25;
export const BASELINE = 0.95;

/** Thay {date}, {page}, {total} trong tiêu đề/chân trang. Không phân biệt hoa thường; chấp nhận {ngay}, {trang}, {tong}. */
export function fillPlaceholders(tpl: string, v: { date: string; page: number; total: number }): string {
  return tpl
    .replace(/\{(date|ngay|ngày)\}/gi, v.date)
    .replace(/\{(page|trang)\}/gi, String(v.page))
    .replace(/\{(total|tong|tổng)\}/gi, String(v.total));
}

/** Ngày hôm nay theo định dạng ngôn ngữ: vi → 07/12/2026, en → Dec 7, 2026. */
export function formatToday(locale: 'vi' | 'en', d = new Date()): string {
  if (locale === 'vi') {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(d);
}

/** Vị trí ngang của một dòng chữ rộng `w` theo căn lề, trong trang rộng `pageW` có lề `margin`. */
export function alignX(align: 'left' | 'center' | 'right', pageW: number, w: number, margin: number): number {
  return align === 'left' ? margin : align === 'right' ? pageW - margin - w : (pageW - w) / 2;
}

export const TEXT_MAX_CHARS = 2000;
