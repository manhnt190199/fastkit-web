/**
 * Tiện ích XML tối thiểu cho bộ ghi OOXML — hàm thuần, chạy được trong Node lẫn trình duyệt.
 */

/**
 * Ký tự KHÔNG hợp lệ trong XML 1.0. Hợp lệ: #x9 | #xA | #xD | [#x20-#xD7FF] | [#xE000-#xFFFD] | [#x10000-#x10FFFF].
 * Cờ `u` → surrogate lẻ (nửa cặp UTF-16 bị cắt) cũng bị bắt và loại bỏ.
 */
const ILLEGAL_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

/** Bỏ ký tự điều khiển / ký tự cấm trong XML (VD U+0000, U+000B, U+001F, U+FFFE, surrogate lẻ). */
export function stripInvalidXml(s: string): string {
  return s.replace(ILLEGAL_XML, '');
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

/** Thoát chuỗi để đặt trong nội dung phần tử HOẶC giá trị thuộc tính XML (đã bỏ ký tự cấm). */
export function esc(s: string): string {
  return stripInvalidXml(s).replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);
}

/** Khai báo đầu mọi phần XML của gói OOXML. */
export const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

/** Số nguyên an toàn để ghi vào thuộc tính (làm tròn, kẹp trong [min, max]). */
export function int(n: number, min = -2147483648, max = 2147483647): number {
  if (!Number.isFinite(n)) return Math.max(min, Math.min(max, 0));
  return Math.max(min, Math.min(max, Math.round(n)));
}
