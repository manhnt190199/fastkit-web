/** Lỗi đọc/ghi EPUB có mã + câu giải thích dễ hiểu (vi/en). */
import type { Locale } from '@/tools/registry';
import { fmt } from '@/i18n';
import { describePdfError } from '@/lib/pdf/strings';

export type EpubErrorCode = 'corrupt' | 'drm' | 'tooLarge' | 'empty';

export class EpubError extends Error {
  constructor(
    public code: EpubErrorCode,
    message: string = code,
  ) {
    super(message);
  }
}

const T = {
  vi: {
    corrupt: 'Không đọc được “{name}”. File EPUB có thể bị hỏng hoặc không đúng chuẩn.',
    drm: '“{name}” được bảo vệ bản quyền bằng DRM (mã hoá nội dung), nên không thể mở bên ngoài ứng dụng đọc sách đã mua. FastKit không gỡ DRM.',
    tooLarge: '“{name}” quá lớn khi giải nén (có thể là file bất thường). Hãy thử với sách nhỏ hơn.',
    empty: 'Không tìm thấy chữ hay ảnh nào trong “{name}”.',
  },
  en: {
    corrupt: 'Could not read “{name}”. The EPUB file may be damaged or not follow the standard.',
    drm: '“{name}” is protected by DRM (encrypted content), so it cannot be opened outside the reading app it was bought for. FastKit does not remove DRM.',
    tooLarge: '“{name}” is too large when unpacked (it may be an unusual file). Try a smaller book.',
    empty: 'No text or images were found in “{name}”.',
  },
} as const;

export function describeEpubError(e: unknown, locale: Locale, name = 'EPUB'): string {
  if (e instanceof EpubError) return fmt(T[locale][e.code], { name });
  return describePdfError(e, locale, name);
}
