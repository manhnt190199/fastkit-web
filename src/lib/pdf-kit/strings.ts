/** Chuỗi giao diện dùng chung cho bộ công cụ PDF mở rộng + diễn giải lỗi. */
import type { Locale } from '@/tools/registry';
import { describePdfError } from '@/lib/pdf/strings';

export const KIT_T = {
  vi: {
    applyTo: 'Áp dụng cho',
    allPages: 'Tất cả trang',
    somePages: 'Chọn trang',
    rangeLabel: 'Khoảng trang',
    rangePh: 'VD: 1-3, 5, 8-',
    selectedCount: 'Đã chọn {count}/{total} trang.',
    color: 'Màu chữ',
    fontSize: 'Cỡ chữ (pt)',
    marginMm: 'Lề (mm)',
    bold: 'Chữ đậm',
    prev: 'Trang trước',
    next: 'Trang sau',
    pageNav: 'Trang {n}/{total}',
    goPage: 'Chuyển tới trang',
    remove: 'Xoá',
    loadingPage: 'Đang hiển thị trang…',
    saving: 'Đang lưu…',
    preview: 'Xem trước',
    errors: {
      font: 'Không tải được font tiếng Việt. Hãy kiểm tra kết nối mạng rồi thử lại.',
      badImage: 'Không đọc được ảnh. Hãy dùng ảnh PNG hoặc JPG khác.',
      badSize: 'Kích thước trang không hợp lệ.',
      wrongPassword: 'Mật khẩu không đúng. Hãy kiểm tra chữ hoa/chữ thường, bộ gõ tiếng Việt và thử lại.',
      unlockFailed: 'Không gỡ được mật khẩu bằng cách giữ nguyên nội dung (file dùng kiểu mã hoá chưa hỗ trợ).',
    },
  },
  en: {
    applyTo: 'Apply to',
    allPages: 'All pages',
    somePages: 'Select pages',
    rangeLabel: 'Page ranges',
    rangePh: 'e.g. 1-3, 5, 8-',
    selectedCount: '{count} of {total} pages selected.',
    color: 'Text color',
    fontSize: 'Font size (pt)',
    marginMm: 'Margin (mm)',
    bold: 'Bold',
    prev: 'Previous page',
    next: 'Next page',
    pageNav: 'Page {n} of {total}',
    goPage: 'Go to page',
    remove: 'Delete',
    loadingPage: 'Rendering page…',
    saving: 'Saving…',
    preview: 'Preview',
    errors: {
      font: 'Could not load the PDF font. Check your connection and try again.',
      badImage: 'Could not read the image. Try another PNG or JPG.',
      badSize: 'The page size is not valid.',
      wrongPassword: 'Wrong password. Check upper/lower case and your keyboard layout, then try again.',
      unlockFailed: 'The password could not be removed while keeping the content (unsupported encryption type).',
    },
  },
} as const;

/** Câu lỗi dễ hiểu cho lỗi của worker bộ công cụ (mã riêng) hoặc lỗi PDF chung. */
export function describeKitError(e: unknown, locale: Locale, name = ''): string {
  const code = (e as { code?: unknown })?.code;
  const E = KIT_T[locale].errors;
  if (code === 'font' || code === 'badFont') return E.font;
  if (code === 'badImage') return E.badImage;
  if (code === 'badSize') return E.badSize;
  if (code === 'wrongPassword') return E.wrongPassword;
  if (code === 'unlockFailed') return E.unlockFailed;
  return describePdfError(e, locale, name);
}
