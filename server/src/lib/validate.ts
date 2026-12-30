/** Kiểm tra dữ liệu vào. Trả mã lỗi (giao diện tự dịch sang vi/en). */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

export function normalizeEmail(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const e = v.trim().toLowerCase();
  return e.length <= 254 && EMAIL_RE.test(e) ? e : null;
}

// Mật khẩu quá phổ biến (rút gọn) — chặn những cái hay bị đoán nhất.
const COMMON = new Set([
  '12345678', '123456789', '1234567890', 'password', 'password1', 'qwertyui', 'qwerty123', '11111111',
  '00000000', 'abc12345', 'iloveyou', 'matkhau123', 'matkhau', '88888888', '66666666', '12341234',
  'admin123', 'abcd1234', '1qaz2wsx', 'zaq12wsx', 'fastkit123', 'fastkit1',
]);

export type PasswordError = 'PASSWORD_TOO_SHORT' | 'PASSWORD_TOO_LONG' | 'PASSWORD_TOO_COMMON';

export function checkPassword(pw: unknown, email?: string): PasswordError | 'PASSWORD_INVALID' | null {
  if (typeof pw !== 'string') return 'PASSWORD_INVALID';
  if ([...pw].length < PASSWORD_MIN) return 'PASSWORD_TOO_SHORT';
  if (pw.length > PASSWORD_MAX) return 'PASSWORD_TOO_LONG';
  const low = pw.toLowerCase();
  if (COMMON.has(low) || (email && low === email.toLowerCase()) || /^(.)\1+$/.test(pw)) return 'PASSWORD_TOO_COMMON';
  return null;
}

export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  // Bỏ ký tự điều khiển, gộp khoảng trắng, tối đa 80 ký tự.
  return v
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

export const cleanLocale = (v: unknown): 'vi' | 'en' => (v === 'en' ? 'en' : 'vi');

/**
 * Đường dẫn quay lại sau đăng nhập: chỉ chấp nhận path nội bộ ("/..."), chặn "//evil", "/\evil", scheme.
 * Trả về fallback nếu không hợp lệ (chống open redirect).
 */
export function safeReturnPath(v: unknown, fallback = '/'): string {
  if (typeof v !== 'string' || v.length > 300) return fallback;
  if (!/^\/(?![/\\])[A-Za-z0-9._~\-/%?=&]*$/.test(v)) return fallback;
  return v;
}

/** Danh sách id công cụ (yêu thích / gần đây) từ client: chỉ giữ chuỗi id hợp lệ, bỏ trùng, giới hạn số lượng. */
export function cleanIdList(v: unknown, max: number): string[] | null {
  if (!Array.isArray(v)) return null;
  const out: string[] = [];
  for (const x of v) {
    if (typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(x) && !out.includes(x)) out.push(x);
    if (out.length >= max) break;
  }
  return out;
}
