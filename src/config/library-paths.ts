/** Đường dẫn trang "Gần đây" và "Yêu thích" (trang cá nhân, chỉ đọc dữ liệu trên trình duyệt → luôn noindex). */
import type { Locale } from '@/tools/registry';

export const LIBRARY_PATHS = {
  recent: { vi: '/gan-day', en: '/en/recent' },
  favorites: { vi: '/yeu-thich', en: '/en/favorites' },
} as const satisfies Record<string, Record<Locale, string>>;

export type LibraryPageId = keyof typeof LIBRARY_PATHS;
