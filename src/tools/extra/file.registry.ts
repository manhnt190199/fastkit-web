/**
 * Công cụ nhóm "file" (nén / giải nén, đổi định dạng file nén, font). Mục registry (gộp vào TOOLS trong ../registry.ts).
 * Chỉ import KIỂU từ ../registry.
 */
import type { FileKind, Tool } from '../registry';

const D = '2026-12-09';
const ARCHIVES: FileKind[] = ['zip', 'rar', '7z', 'gz', 'tar', 'bz2', 'xz'];
const FONTS: FileKind[] = ['ttf', 'otf', 'woff', 'woff2'];
const pair = (from: string, to: string, fromLabel = from.toUpperCase(), toLabel = to.toUpperCase()) => ({
  key: `${from}-${to}`,
  slug: { vi: `${from}-sang-${to}`, en: `${from}-to-${to}` },
  label: { vi: `${fromLabel} → ${toLabel}`, en: `${fromLabel} → ${toLabel}` },
});

export const TOOLS_FILE: Tool[] = [
  {
    id: 'extract-archive',
    category: 'file',
    icon: 'fl-extract',
    slug: { vi: 'giai-nen-file', en: 'extract-archive' },
    name: { vi: 'Giải nén file ZIP, RAR, 7Z', en: 'Extract ZIP, RAR, 7Z' },
    short: {
      vi: 'Mở file ZIP, RAR, 7Z, TAR.GZ ngay trên trình duyệt, tải từng file ra.',
      en: 'Open ZIP, RAR, 7Z and TAR.GZ files in your browser and save what you need.',
    },
    keywords: {
      vi: ['giai nen online', 'mo file rar', 'giai nen 7z', 'giai nen zip', 'mo file nen', 'unzip'],
      en: ['unzip online', 'open rar', 'extract 7z', 'extract tar gz', 'unrar', 'archive extractor'],
    },
    accepts: ARCHIVES,
    updated: D,
    related: ['create-zip', 'archive-converter'],
  },
  {
    id: 'create-zip',
    category: 'file',
    icon: 'fl-zip',
    slug: { vi: 'nen-file-zip', en: 'create-zip' },
    name: { vi: 'Nén file thành ZIP', en: 'Create ZIP file' },
    short: {
      vi: 'Gom nhiều file thành một file ZIP để gửi email, Zalo cho gọn.',
      en: 'Bundle several files into one ZIP to share or email.',
    },
    keywords: {
      vi: ['nen file', 'tao file zip', 'gom file', 'nen nhieu file', 'zip online'],
      en: ['zip files', 'create zip', 'compress files to zip', 'zip online'],
    },
    updated: D,
    related: ['extract-archive', 'archive-converter'],
  },
  {
    id: 'archive-converter',
    category: 'file',
    icon: 'fl-convert',
    slug: { vi: 'chuyen-doi-file-nen', en: 'archive-converter' },
    name: { vi: 'Đổi định dạng file nén', en: 'Archive converter' },
    short: {
      vi: 'Chuyển RAR, 7Z, TAR.GZ sang ZIP hoặc ZIP sang TAR.GZ.',
      en: 'Convert RAR, 7Z or TAR.GZ to ZIP, or ZIP to TAR.GZ.',
    },
    keywords: {
      vi: ['rar sang zip', '7z sang zip', 'doi file nen', 'chuyen tar gz sang zip'],
      en: ['rar to zip', '7z to zip', 'tar gz to zip', 'zip to tar gz', 'archive converter'],
    },
    accepts: ARCHIVES,
    updated: D,
    related: ['extract-archive', 'create-zip'],
    variants: [pair('rar', 'zip'), pair('7z', 'zip')],
  },
  {
    id: 'font-converter',
    category: 'file',
    icon: 'fl-font',
    slug: { vi: 'chuyen-doi-font', en: 'font-converter' },
    name: { vi: 'Chuyển đổi font', en: 'Font converter' },
    short: {
      vi: 'Đổi font TTF, OTF, WOFF, WOFF2 qua lại, kèm mã @font-face cho web.',
      en: 'Convert TTF, OTF, WOFF and WOFF2 fonts, with ready @font-face CSS.',
    },
    keywords: {
      vi: ['doi font', 'ttf sang woff2', 'woff sang ttf', 'font web', 'chuyen dinh dang font'],
      en: ['font converter', 'ttf to woff2', 'woff2 to ttf', 'otf to woff', 'webfont generator'],
    },
    accepts: FONTS,
    updated: D,
    related: ['create-zip'],
    variants: [pair('ttf', 'woff2'), pair('woff', 'ttf'), pair('woff2', 'ttf')],
  },
];
