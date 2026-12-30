/** Logic thuần của công cụ HEIC sang JPG. */
import { withExtension } from '@/lib/security/filename';
import { EXT_FOR } from '@/lib/image/decode';
import { clampQuality, fullSpec } from '@/lib/image/plan';
import type { PlanInput, PlanOutput } from '@/lib/image/BatchImageTool';

export type HeicFormat = 'jpeg' | 'png';

export interface HeicOptions {
  format: HeicFormat;
  quality: number;
}

export const DEFAULTS: HeicOptions = { format: 'jpeg', quality: 0.9 };

export function sanitizeOptions(v: unknown): HeicOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<HeicOptions>;
  return {
    format: o.format === 'png' ? 'png' : 'jpeg',
    quality: clampQuality(typeof o.quality === 'number' ? o.quality : DEFAULTS.quality),
  };
}

/** Trang biến thể heic-png → chọn sẵn PNG; trang chính → undefined (giữ lựa chọn đã lưu). */
export function variantFormat(variant: string | undefined): HeicFormat | undefined {
  if (variant === 'heic-png') return 'png';
  if (variant === 'heic-jpg') return 'jpeg';
  return undefined;
}

export function heicPlan(src: PlanInput, opts: HeicOptions): PlanOutput {
  const type = opts.format === 'png' ? 'image/png' : 'image/jpeg';
  return {
    spec: fullSpec(src.width, src.height, src.width, src.height, type, clampQuality(opts.quality)),
    // IMG_0001.HEIC → IMG_0001.jpg
    filename: withExtension(src.name, EXT_FOR[type]),
  };
}
