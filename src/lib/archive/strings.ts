/** Thông báo lỗi dễ hiểu cho các thao tác file nén (vi/en). */
import type { Locale } from '@/tools/registry';
import { fmt, t } from '@/i18n';
import { describeError } from '@/ui/errors';
import { formatBytes } from '@/lib/format';
import { ARCHIVE_LIMITS } from './limits';

const T = {
  vi: {
    needPassword: 'File trong “{name}” được đặt mật khẩu. Hãy nhập mật khẩu để giải nén.',
    badPassword: 'Mật khẩu không đúng. Hãy kiểm tra lại (phân biệt chữ hoa/thường).',
    encryptedUnsupported:
      '“{name}” được mã hoá theo cách công cụ chưa giải được (thường là RAR hoặc 7Z có mật khẩu). Hãy mở bằng WinRAR/7-Zip trên máy.',
    unsupported: '“{name}” không phải file nén được hỗ trợ, hoặc đã bị hỏng.',
    corrupt: '“{name}” bị hỏng hoặc tải về chưa trọn vẹn nên không đọc được. Hãy tải lại file gốc rồi thử lại.',
    singleCompressed:
      '“{name}” là một file đơn được nén bằng BZ2/XZ (không phải TAR). Công cụ hiện chỉ mở được .tar.bz2 / .tar.xz và .gz.',
    tooBig: 'Dữ liệu sau giải nén vượt giới hạn {max} mỗi lần (chống “bom nén” làm treo máy). Hãy chọn ít file hơn.',
    memory: 'Trình duyệt không đủ bộ nhớ để xử lý file nén này. Hãy thử trên máy tính hoặc chọn ít file hơn.',
    timeout: 'Xử lý quá lâu nên đã dừng. Hãy thử với ít file hơn.',
  },
  en: {
    needPassword: 'Files in “{name}” are password-protected. Enter the password to extract them.',
    badPassword: 'Wrong password. Please check it (it is case-sensitive).',
    encryptedUnsupported:
      '“{name}” uses encryption this tool can’t open (usually a password-protected RAR or 7Z). Please use WinRAR/7-Zip on your computer.',
    unsupported: '“{name}” is not a supported archive, or it is damaged.',
    corrupt: '“{name}” is damaged or incompletely downloaded, so it can’t be read. Download the original again and retry.',
    singleCompressed:
      '“{name}” is a single file compressed with BZ2/XZ (not a TAR). The tool currently opens .tar.bz2 / .tar.xz and .gz only.',
    tooBig: 'The extracted data would exceed the {max} limit per run (protection against “zip bombs”). Select fewer files.',
    memory: 'Your browser ran out of memory for this archive. Try on a computer or select fewer files.',
    timeout: 'Processing took too long and was stopped. Try with fewer files.',
  },
} as const;

export type ArchiveErrorKey = keyof (typeof T)['vi'];

export function archiveErrorCode(e: unknown): string {
  return String((e as { code?: string })?.code ?? '');
}

export function describeArchiveError(e: unknown, locale: Locale, name: string): string {
  const L = T[locale];
  const code = archiveErrorCode(e);
  if (code in L) return fmt(L[code as ArchiveErrorKey], { name, max: formatBytes(ARCHIVE_LIMITS.maxUnzippedBytes, locale) });
  return describeError(e, t(locale).ui, name);
}
