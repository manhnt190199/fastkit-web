/** Đặt mật khẩu PDF — đánh giá độ mạnh mật khẩu (ước lượng đơn giản, hàm thuần). */

export type Strength = 'empty' | 'weak' | 'fair' | 'strong';

/** Số nhóm ký tự: chữ thường, chữ hoa, số, ký hiệu/chữ có dấu. */
export function charClasses(pw: string): number {
  let n = 0;
  if (/[a-z]/.test(pw)) n++;
  if (/[A-Z]/.test(pw)) n++;
  if (/[0-9]/.test(pw)) n++;
  if (/[^A-Za-z0-9]/.test(pw)) n++;
  return n;
}

/**
 * Ước lượng: < 8 ký tự hoặc toàn một loại ký tự lặp lại/dãy phổ biến → yếu; 8–11 ký tự nhiều loại → khá;
 * ≥ 12 ký tự có ít nhất 2 loại, hoặc ≥ 16 ký tự (cụm từ dài) → mạnh.
 */
export function passwordStrength(pw: string): Strength {
  if (!pw) return 'empty';
  const len = [...pw].length;
  if (/^(.)\1+$/.test(pw) || /^(0123|1234|abcd|qwerty|password|matkhau)/i.test(pw)) return 'weak';
  const classes = charClasses(pw);
  if (len >= 16 || (len >= 12 && classes >= 2)) return 'strong';
  if (len >= 8 && classes >= 2) return 'fair';
  return 'weak';
}

/** AES-128 (chế độ tương thích) chỉ nhận mật khẩu ASCII in được. */
export const isPrintableAscii = (s: string) => /^[\x20-\x7e]*$/.test(s);

export const MAX_PASSWORD = 127;
