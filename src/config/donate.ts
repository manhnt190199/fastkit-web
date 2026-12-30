/**
 * Thông tin nhận ủng hộ (trang /ung-ho). Đây là thông tin CÔNG KHAI (hiện trên trang), không phải bí mật.
 * Mã QR VietQR được tạo lúc build từ các giá trị này (src/lib/vn/vietqr.ts) — không gọi dịch vụ ngoài.
 */
export const DONATE = {
  /** Mã BIN Napas của ngân hàng (xem src/config/banks-vn.ts). */
  bin: '970407',
  bank: 'Techcombank',
  account: '19037038735014',
  holder: 'NGUYEN TIEN MANH',
  /** Nội dung chuyển khoản gợi ý (ASCII, không dấu). */
  message: 'Ung ho FastKit',
  /** Mức gợi ý (đồng). null = người ủng hộ tự nhập số tiền. */
  amounts: [null, 20_000, 50_000, 100_000] as (number | null)[],
} as const;

export const DONATE_PATH = '/ung-ho';

/** "19037038735014" → "1903 7038 7350 14" cho dễ đọc. */
export const groupDigits = (s: string) => s.replace(/(\d{4})(?=\d)/g, '$1 ');

export const formatVnd = (n: number) => `${new Intl.NumberFormat('vi-VN').format(n)} đ`;
