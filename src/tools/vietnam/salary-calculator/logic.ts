/**
 * Lương Gross ↔ Net — phần thuần (test được trong Node): đọc số tiền người dùng nhập và đơn vị tiền theo ngôn ngữ.
 */
import { parseNum, type Loc } from '@/lib/calc-kit/number';

/** Số tiền tối đa nhận (không kể): 10^13 đồng — đủ xa mọi mức lương thật, tránh sai số khi tính. */
export const MAX_MONEY = 1e13;

/**
 * Số tiền (đồng) từ chuỗi người dùng gõ theo thói quen của ngôn ngữ ("30.000.000", "30,000,000", "30 000 000 đ").
 * Chỉ nhận số nguyên không âm; số âm, có phần lẻ ("30.000.000,5"), quá lớn hoặc không phải số → null
 * (không lặng lẽ bỏ dấu "-" hay ghép phần thập phân vào phần nguyên).
 */
export function parseMoney(text: string, locale: Loc): number | null {
  const v = parseNum(text, locale);
  return v !== null && Number.isInteger(v) && v >= 0 && v < MAX_MONEY ? v : null;
}

/** Đơn vị tiền hiển thị cạnh số: "đ" trên trang tiếng Việt, "VND" trên trang tiếng Anh. */
export const moneyUnit = (locale: Loc) => (locale === 'vi' ? 'đ' : 'VND');
