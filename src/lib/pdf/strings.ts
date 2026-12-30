/** Chuỗi giao diện dùng chung cho nhóm công cụ PDF + hàm diễn giải lỗi PDF. */
import { t, fmt } from '@/i18n';
import { describeError } from '@/ui/errors';
import { LIMITS } from '@/config/limits';
import type { Locale } from '@/tools/registry';
import type { PageRangeError } from './ranges';

export const PDF_T = {
  vi: {
    tooManyPages: '“{name}” có {count} trang, vượt giới hạn {max} trang mỗi lần. Hãy tách nhỏ file trước.',
    tooManyPagesTotal: 'Tổng số trang vượt giới hạn {max} trang mỗi lần.',
    noPages: '“{name}” không có trang nào.',
    invalidPdf: 'Không đọc được “{name}”. File PDF có thể bị hỏng.',
    page: 'Trang {n}',
    pageOf: 'Trang {n}/{total}',
    loadingPages: 'Đang tạo ảnh xem trước các trang…',
    reading: 'Đang đọc file…',
    changeFile: 'Chọn file khác',
    dragHandle: 'Kéo để đổi vị trí',
    privacy: 'File được xử lý ngay trong trình duyệt, không tải lên máy chủ.',
    resultPages: 'Kết quả: {pages} trang · {size}',
    cancelled: 'Đã huỷ.',
    rangeEmpty: 'Hãy nhập khoảng trang, ví dụ: 1-3, 5, 8-10.',
    rangeSyntax: '“{token}” chưa đúng cú pháp. Hãy viết dạng 1-3, 5, 8-10.',
    rangeOut: '“{token}” vượt quá số trang (file có {max} trang).',
    rangeReversed: '“{token}”: số trang đầu phải nhỏ hơn hoặc bằng số trang cuối.',
    rangeHint: 'Dùng dấu phẩy để phân cách, dấu gạch nối cho khoảng. “7-” nghĩa là từ trang 7 đến hết.',
  },
  en: {
    tooManyPages: '“{name}” has {count} pages, more than the {max}-page limit per run. Split it first.',
    tooManyPagesTotal: 'The total page count exceeds the {max}-page limit per run.',
    noPages: '“{name}” has no pages.',
    invalidPdf: 'Could not read “{name}”. The PDF may be damaged.',
    page: 'Page {n}',
    pageOf: 'Page {n} of {total}',
    loadingPages: 'Generating page previews…',
    reading: 'Reading file…',
    changeFile: 'Choose another file',
    dragHandle: 'Drag to move',
    privacy: 'Files are processed in your browser and never uploaded.',
    resultPages: 'Result: {pages} pages · {size}',
    cancelled: 'Cancelled.',
    rangeEmpty: 'Enter page ranges, for example: 1-3, 5, 8-10.',
    rangeSyntax: '“{token}” is not a valid range. Use a format like 1-3, 5, 8-10.',
    rangeOut: '“{token}” is outside the document (it has {max} pages).',
    rangeReversed: '“{token}”: the first page must not be greater than the last page.',
    rangeHint: 'Separate items with commas and use a hyphen for ranges. “7-” means page 7 to the end.',
  },
} as const;

/** Câu lỗi dễ hiểu cho mọi lỗi phát sinh khi xử lý PDF (pdf.js, pdf-lib, worker). */
export function describePdfError(e: unknown, locale: Locale, name = ''): string {
  const P = PDF_T[locale];
  const code = (e as { code?: unknown })?.code;
  const message = String((e as { message?: unknown })?.message ?? '');
  if (code === 'tooManyPages') {
    const count = Number(message);
    return Number.isFinite(count) && count > 0 && name
      ? fmt(P.tooManyPages, { name, count, max: LIMITS.maxPdfPages })
      : fmt(P.tooManyPagesTotal, { max: LIMITS.maxPdfPages });
  }
  if (code === 'empty') return fmt(P.noPages, { name: name || 'PDF' });
  if (code === 'decode' || (e as { name?: string })?.name === 'InvalidPDFException')
    return fmt(P.invalidPdf, { name: name || 'PDF' });
  return describeError(e, t(locale).ui, name || 'PDF');
}

export function describeRangeError(err: PageRangeError, locale: Locale): string {
  const P = PDF_T[locale];
  switch (err.kind) {
    case 'empty':
      return P.rangeEmpty;
    case 'syntax':
      return fmt(P.rangeSyntax, { token: err.token });
    case 'outOfRange':
      return fmt(P.rangeOut, { token: err.token, max: err.max });
    case 'reversed':
      return fmt(P.rangeReversed, { token: err.token });
  }
}
