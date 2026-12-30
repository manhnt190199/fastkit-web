import type { Locale } from '@/tools/registry';

/**
 * Đường dẫn các trang tài khoản (vi/en). NGUỒN DUY NHẤT — API (server/src/pages.ts) cũng import file này
 * để tạo link trong email và redirect sau đăng nhập Google.
 * Không import gì khác ngoài type (API đóng gói file này).
 */
export const ACCOUNT_PATHS = {
  login: { vi: '/dang-nhap', en: '/en/login' },
  register: { vi: '/dang-ky', en: '/en/sign-up' },
  account: { vi: '/tai-khoan', en: '/en/account' },
  verifyEmail: { vi: '/xac-nhan-email', en: '/en/verify-email' },
  resetPassword: { vi: '/dat-lai-mat-khau', en: '/en/reset-password' },
} as const satisfies Record<string, Record<Locale, string>>;

export type AccountPageId = keyof typeof ACCOUNT_PATHS;

/** Đường dẫn trang quản trị (API render, chỉ tiếng Việt). */
export const ADMIN_PATH = '/quan-tri';

/**
 * Phiên bản Điều khoản + Chính sách quyền riêng tư người dùng đồng ý khi đăng ký (lưu vào users.consent_version).
 * Sửa 2 trang đó theo hướng ảnh hưởng quyền người dùng → đổi giá trị này (= ngày "updated" của trang).
 */
export const CONSENT_VERSION = '2026-12-05';
