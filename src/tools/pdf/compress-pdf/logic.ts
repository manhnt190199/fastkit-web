/** Logic thuần của Nén PDF. */
import type { CompressLevel } from '@/lib/pdf/compress';

export type CompressMode = 'images' | 'scan';

/** Chế độ "scan": render mỗi trang thành JPEG ở DPI/chất lượng này. */
export const SCAN_SETTINGS: Record<CompressLevel, { dpi: number; quality: number }> = {
  low: { dpi: 150, quality: 0.75 },
  medium: { dpi: 120, quality: 0.62 },
  high: { dpi: 96, quality: 0.5 },
};

export interface SizeChange {
  /** Kết quả nhỏ hơn bản gốc đáng kể (≥ 1%). */
  smaller: boolean;
  /** Phần trăm giảm (làm tròn, có thể âm nếu lớn hơn). */
  pct: number;
}

export function sizeChange(before: number, after: number): SizeChange {
  if (before <= 0) return { smaller: false, pct: 0 };
  const pct = Math.round((1 - after / before) * 100);
  return { smaller: after < before && pct >= 1, pct };
}
