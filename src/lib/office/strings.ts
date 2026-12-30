/** Chuỗi giao diện dùng chung cho 3 công cụ Word/Excel/PowerPoint sang PDF + diễn giải lỗi. */
import type { FileKind, Locale } from '@/tools/registry';
import { fmt } from '@/i18n';
import { describeKitError } from '@/lib/pdf-kit/strings';
import type { LoUnsupported } from './lo';

export const OFFICE_T = {
  vi: {
    summary: '{pages} trang · {size}',
    converting: 'Đang chuyển đổi…',
    building: 'Đang tạo PDF…',
    lightBadge: 'Chế độ nhanh',
    privacy: 'File được xử lý ngay trong trình duyệt, không tải lên máy chủ.',
    legacy: 'File {type} là định dạng cũ (Office 97–2003), chế độ nhanh không đọc được.',
    legacyHq:
      'Hãy dùng chế độ chất lượng cao bên dưới, hoặc mở file bằng Office/LibreOffice rồi lưu lại thành {modern} để dùng chế độ nhanh.',
    legacyNoHq:
      'Máy này không dùng được chế độ chất lượng cao ({reason}). Hãy mở file bằng Microsoft Office hoặc LibreOffice, chọn Lưu thành định dạng {modern}, rồi thử lại.',
    errors: {
      encrypted: 'File có mật khẩu hoặc bị mã hoá. Hãy gỡ mật khẩu trong Office rồi thử lại.',
      corrupt: 'Không đọc được “{name}”. File có thể bị hỏng hoặc không đúng định dạng.',
      tooLarge:
        'File quá lớn hoặc có quá nhiều nội dung để xử lý trong trình duyệt. Hãy thử chế độ chất lượng cao hoặc tách nhỏ file.',
      empty: 'Không tìm thấy nội dung nào để in trong file.',
      render: 'Không dựng được nội dung “{name}” để chụp thành trang PDF. Hãy thử chế độ chất lượng cao.',
    },
    hq: {
      title: 'Chất lượng cao (LibreOffice)',
      offer: 'Bố cục chưa giống bản gốc? Thử chế độ chất lượng cao',
      offerPrimary: 'Chuyển bằng chế độ chất lượng cao (LibreOffice)',
      intro: 'Dùng LibreOffice chạy ngay trong trình duyệt để dàn trang giống phần mềm văn phòng hơn.',
      warnTitle: 'Trước khi bắt đầu',
      warnDownload:
        'Lần đầu dùng sẽ tải khoảng {mb} MB (sau đó trình duyệt lưu lại, lần sau không phải tải lại).',
      warnRam: 'Cần máy tính có RAM từ 4 GB (nên có 8 GB). Nên đóng bớt tab khác trong lúc chạy.',
      warnTime: 'Khởi động mất khoảng 30–90 giây tuỳ máy.',
      warnPrivacy: 'File vẫn được xử lý ngay trên máy bạn, không tải lên máy chủ.',
      start: 'Bắt đầu',
      cancel: 'Huỷ',
      loading: 'Đang tải và khởi động LibreOffice…',
      convertingHq: 'LibreOffice đang chuyển đổi…',
      doneTitle: 'Bản chất lượng cao',
      summary: 'Chất lượng cao: {pages} trang · {size}',
      retry: 'Thử lại',
      memory:
        'Trình duyệt đã hết bộ nhớ hoặc LibreOffice bị dừng giữa chừng. Hãy đóng bớt tab/ứng dụng rồi thử lại, hoặc dùng kết quả chế độ nhanh.',
      failed: 'LibreOffice không chuyển được file này. Bạn có thể dùng kết quả chế độ nhanh.',
      failedLegacy:
        'LibreOffice không chuyển được file này. Hãy mở file bằng Office, lưu lại định dạng mới rồi thử lại.',
      loadFailed: 'Không tải được LibreOffice. Hãy kiểm tra kết nối mạng rồi thử lại.',
      reasons: {
        mobile: 'chỉ dùng được trên máy tính vì cần nhiều bộ nhớ',
        memory: 'máy có dưới 4 GB RAM',
        isolation:
          'trình duyệt chưa hỗ trợ chế độ cách ly cần thiết — hãy thử Chrome, Edge hoặc Firefox bản mới',
        wasm: 'trình duyệt không hỗ trợ WebAssembly đa luồng',
      } satisfies Record<LoUnsupported, string>,
      unavailable: 'Chế độ chất lượng cao (LibreOffice) không dùng được trên máy này: {reason}.',
    },
  },
  en: {
    summary: '{pages} pages · {size}',
    converting: 'Converting…',
    building: 'Building PDF…',
    lightBadge: 'Fast mode',
    privacy: 'Files are processed in your browser and never uploaded.',
    legacy: '{type} is a legacy format (Office 97–2003) that fast mode cannot read.',
    legacyHq:
      'Use the high-quality mode below, or open the file in Office/LibreOffice and save it as {modern} to use fast mode.',
    legacyNoHq:
      'High-quality mode is not available on this device ({reason}). Open the file in Microsoft Office or LibreOffice, save it as {modern}, then try again.',
    errors: {
      encrypted: 'The file is password-protected or encrypted. Remove the password in Office and try again.',
      corrupt: 'Could not read “{name}”. The file may be damaged or in the wrong format.',
      tooLarge:
        'The file is too large or has too much content to process in the browser. Try high-quality mode or split the file.',
      empty: 'There is nothing to print in this file.',
      render: 'Could not render “{name}” into PDF pages. Try high-quality mode.',
    },
    hq: {
      title: 'High quality (LibreOffice)',
      offer: 'Layout not quite like the original? Try high-quality mode',
      offerPrimary: 'Convert with high-quality mode (LibreOffice)',
      intro: 'Runs LibreOffice inside your browser for a layout closer to office software.',
      warnTitle: 'Before you start',
      warnDownload:
        'The first use downloads about {mb} MB (then your browser keeps it, so it is not downloaded again).',
      warnRam:
        'Needs a computer with at least 4 GB of RAM (8 GB recommended). Close other tabs while it runs.',
      warnTime: 'Starting up takes about 30–90 seconds depending on your computer.',
      warnPrivacy: 'The file is still processed on your device and never uploaded.',
      start: 'Start',
      cancel: 'Cancel',
      loading: 'Downloading and starting LibreOffice…',
      convertingHq: 'LibreOffice is converting…',
      doneTitle: 'High-quality version',
      summary: 'High quality: {pages} pages · {size}',
      retry: 'Try again',
      memory:
        'The browser ran out of memory or LibreOffice stopped unexpectedly. Close other tabs/apps and try again, or use the fast-mode result.',
      failed: 'LibreOffice could not convert this file. You can use the fast-mode result.',
      failedLegacy:
        'LibreOffice could not convert this file. Open it in Office, save it in the newer format and try again.',
      loadFailed: 'Could not download LibreOffice. Check your connection and try again.',
      reasons: {
        mobile: 'it only works on computers because it needs a lot of memory',
        memory: 'this device has less than 4 GB of RAM',
        isolation:
          'this browser does not support the required isolation mode — try a recent Chrome, Edge or Firefox',
        wasm: 'this browser does not support multi-threaded WebAssembly',
      } satisfies Record<LoUnsupported, string>,
      unavailable: 'High-quality mode (LibreOffice) is not available on this device: {reason}.',
    },
  },
} as const;

/** Đuôi định dạng mới tương ứng với định dạng cũ. */
export const MODERN_OF: Partial<Record<FileKind, string>> = { doc: '.docx', xls: '.xlsx', ppt: '.pptx' };
export const LEGACY_LABEL: Partial<Record<FileKind, string>> = { doc: '.doc', xls: '.xls', ppt: '.ppt' };

export const isLegacy = (kind: FileKind) => kind === 'doc' || kind === 'xls' || kind === 'ppt';

/** Câu lỗi dễ hiểu cho lỗi chế độ nhanh. */
export function describeOfficeError(e: unknown, locale: Locale, name: string): string {
  const E = OFFICE_T[locale].errors;
  const code = (e as { code?: unknown })?.code;
  if (code === 'encrypted') return E.encrypted;
  if (code === 'corrupt') return fmt(E.corrupt, { name });
  if (code === 'tooLarge') return E.tooLarge;
  if (code === 'empty') return E.empty;
  if (code === 'render') return fmt(E.render, { name });
  return describeKitError(e, locale, name);
}
