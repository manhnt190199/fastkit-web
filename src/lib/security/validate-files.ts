/**
 * Kiểm tra danh sách file người dùng chọn: số lượng, dung lượng, loại file (magic bytes),
 * số pixel ảnh (đọc header, không decode). Trả về file hợp lệ + danh sách lỗi đã dịch sẵn.
 */
import { LIMITS } from '@/config/limits';
import type { FileKind, Locale } from '@/tools/registry';
import { KIND_LABEL, sniffFile } from './magic-bytes';
import { readDimensions } from './image-dimensions';
import { formatBytes } from '@/lib/format';
import type { Dict } from '@/i18n/vi';
import { fmt } from '@/i18n/fmt';

export interface CheckedFile {
  file: File;
  kind: FileKind;
  width?: number;
  height?: number;
}

export interface ValidateOptions {
  accept: FileKind[];
  /** Ngôn ngữ của giao diện: dùng để định dạng dung lượng trong thông báo lỗi ("1,5 MB" / "1.5 MB"). Bắt buộc để không quên. */
  locale: Locale;
  maxFiles?: number;
  maxFileBytes?: number;
  maxTotalBytes?: number;
  maxPixels?: number;
}

export interface ValidateResult {
  ok: CheckedFile[];
  errors: string[];
}

const IMAGE_KINDS: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'];

export async function validateFiles(files: File[], opts: ValidateOptions, ui: Dict['ui']): Promise<ValidateResult> {
  const maxFiles = opts.maxFiles ?? LIMITS.maxFiles;
  const maxFileBytes = opts.maxFileBytes ?? LIMITS.maxFileBytes;
  const maxTotalBytes = opts.maxTotalBytes ?? LIMITS.maxTotalBytes;
  const maxPixels = opts.maxPixels ?? LIMITS.maxImagePixels;
  const E = ui.errors;
  const errors: string[] = [];
  const ok: CheckedFile[] = [];

  let list = files;
  if (list.length > maxFiles) {
    errors.push(fmt(E.tooMany, { max: maxFiles }));
    list = list.slice(0, maxFiles);
  }
  const types = [...new Set(opts.accept.map((k) => KIND_LABEL[k]))].join(', ');
  let total = 0;

  for (const file of list) {
    const name = file.name || 'file';
    if (file.size === 0) {
      errors.push(fmt(E.empty, { name }));
      continue;
    }
    if (file.size > maxFileBytes) {
      errors.push(fmt(E.tooLarge, { name, size: formatBytes(file.size, opts.locale), max: formatBytes(maxFileBytes, opts.locale) }));
      continue;
    }
    if (total + file.size > maxTotalBytes) {
      errors.push(fmt(E.totalTooLarge, { max: formatBytes(maxTotalBytes, opts.locale) }));
      break;
    }
    const kind: FileKind | null = await sniffFile(file).catch(() => null);
    if (!kind || !opts.accept.includes(kind)) {
      errors.push(fmt(E.wrongType, { name, types }));
      continue;
    }
    const entry: CheckedFile = { file, kind };
    if (IMAGE_KINDS.includes(kind)) {
      const d = await readDimensions(file, kind).catch(() => null);
      if (d) {
        if (!(d.width > 0 && d.height > 0)) {
          // Header ghi kích thước 0 (hoặc vô nghĩa): file hỏng, không phải "quá lớn".
          errors.push(fmt(E.decode, { name }));
          continue;
        }
        if (d.width * d.height > maxPixels) {
          errors.push(
            fmt(E.tooManyPixels, { name, w: d.width, h: d.height, max: Math.round(maxPixels / 1_000_000) }),
          );
          continue;
        }
        entry.width = d.width;
        entry.height = d.height;
      }
      // Không đọc được kích thước từ header: vẫn cho qua, nhưng hàm decode (lib/image/decode.ts)
      // sẽ kiểm tra lại số pixel trước khi vẽ ra canvas.
    }
    total += file.size;
    ok.push(entry);
  }
  return { ok, errors };
}

/** File nhận ở chế độ "mọi loại file" (VD nén ZIP): không kiểm tra loại, chỉ kiểm tra số lượng/dung lượng. */
export interface AnyFile {
  file: File;
  /** Đường dẫn tương đối khi chọn cả thư mục (webkitRelativePath), ngược lại là tên file. */
  path: string;
}

export interface ValidateAnyOptions {
  /** Như ValidateOptions.locale. */
  locale: Locale;
  maxFiles?: number;
  maxFileBytes?: number;
  maxTotalBytes?: number;
}

/**
 * Như validateFiles nhưng nhận MỌI loại file (không đọc magic bytes, không giải mã). Vẫn chặn:
 * quá số file, file quá lớn, tổng quá lớn, và "file" không đọc được (VD thư mục bị kéo thả vào).
 * File rỗng (0 byte) được nhận vì vẫn hợp lệ trong file nén.
 */
export async function validateAnyFiles(
  files: File[],
  opts: ValidateAnyOptions,
  ui: Dict['ui'],
): Promise<{ ok: AnyFile[]; errors: string[] }> {
  const maxFiles = opts.maxFiles ?? LIMITS.maxFiles;
  const maxFileBytes = opts.maxFileBytes ?? LIMITS.maxFileBytes;
  const maxTotalBytes = opts.maxTotalBytes ?? LIMITS.maxTotalBytes;
  const E = ui.errors;
  const errors: string[] = [];
  const ok: AnyFile[] = [];
  let list = files;
  if (list.length > maxFiles) {
    errors.push(fmt(E.tooMany, { max: maxFiles }));
    list = list.slice(0, maxFiles);
  }
  let total = 0;
  for (const file of list) {
    const name = file.name || 'file';
    if (file.size > maxFileBytes) {
      errors.push(fmt(E.tooLarge, { name, size: formatBytes(file.size, opts.locale), max: formatBytes(maxFileBytes, opts.locale) }));
      continue;
    }
    if (total + file.size > maxTotalBytes) {
      errors.push(fmt(E.totalTooLarge, { max: formatBytes(maxTotalBytes, opts.locale) }));
      break;
    }
    // Thư mục kéo thả vào trông như một File nhưng không đọc được → loại ra.
    const readable = await file
      .slice(0, 1)
      .arrayBuffer()
      .then(
        () => true,
        () => false,
      );
    if (!readable) {
      errors.push(fmt(E.decode, { name }));
      continue;
    }
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
    total += file.size;
    ok.push({ file, path: rel || name });
  }
  return { ok, errors };
}
