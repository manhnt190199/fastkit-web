/** Logic thuần của công cụ nén ZIP (có test). */
import { safeSegments } from '@/lib/archive/paths';
import { sanitizeFilename, splitExt } from '@/lib/security/filename';

/** Số file tối đa mỗi lần (thư mục có thể có nhiều file nhỏ); tổng dung lượng vẫn theo LIMITS.maxTotalBytes. */
export const CREATE_ZIP_MAX_FILES = 1000;

export const ZIP_LEVELS = [
  { value: 0, key: 'store' },
  { value: 1, key: 'fast' },
  { value: 6, key: 'normal' },
  { value: 9, key: 'max' },
] as const;

/** Tên gợi ý cho file ZIP: cùng một thư mục gốc → tên thư mục; một file → tên file; còn lại → mặc định. */
export function suggestName(paths: string[], fallback: string): string {
  if (!paths.length) return fallback;
  const roots = new Set(paths.map((p) => (safeSegments(p).length > 1 ? safeSegments(p)[0] : null)));
  if (roots.size === 1) {
    const r = [...roots][0];
    if (r) return r;
  }
  if (paths.length === 1) return splitExt(safeSegments(paths[0]!).pop() ?? fallback)[0];
  return fallback;
}

/** Tên file ZIP cuối cùng: làm sạch, luôn có đuôi .zip. */
export function zipFileName(name: string, fallback: string): string {
  const clean = sanitizeFilename(name.trim().replace(/\.zip$/i, ''), fallback);
  return `${clean}.zip`;
}

/** Tỉ lệ giảm dung lượng (0–100, làm tròn), âm nếu file ZIP lớn hơn. */
export function savedPercent(original: number, zipped: number): number {
  if (original <= 0) return 0;
  return Math.round((1 - zipped / original) * 100);
}
