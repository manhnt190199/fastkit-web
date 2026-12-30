import type { Locale } from '@/tools/registry';

export type StaticPageId = 'about' | 'privacy' | 'terms';

/** Đường dẫn trang tĩnh song ngữ (Giới thiệu, Quyền riêng tư, Điều khoản). */
export const STATIC_PATHS: Record<StaticPageId, Record<Locale, string>> = {
  about: { vi: '/gioi-thieu', en: '/en/about' },
  privacy: { vi: '/chinh-sach-quyen-rieng-tu', en: '/en/privacy-policy' },
  terms: { vi: '/dieu-khoan-su-dung', en: '/en/terms-of-use' },
};
