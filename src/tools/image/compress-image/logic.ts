/** Logic thuần của công cụ Nén ảnh (test được trong Node). */
import { withSuffix } from '@/lib/security/filename';
import { EXT_FOR, type OutputType } from '@/lib/image/decode';
import { clampQuality, fitLongEdge, fullSpec, keepFormatType } from '@/lib/image/plan';
import type { PlanInput, PlanOutput } from '@/lib/image/BatchImageTool';

export type CompressFormat = 'keep' | 'jpeg' | 'webp';

export interface CompressOptions {
  quality: number;
  /** Cạnh dài tối đa (px), 0 = không giới hạn. */
  maxEdge: number;
  format: CompressFormat;
}

export const PRESETS = [
  { id: 'light', quality: 0.9 },
  { id: 'balanced', quality: 0.8 },
  { id: 'strong', quality: 0.6 },
] as const;

export const MAX_EDGES = [0, 2560, 1920, 1280] as const;

export const DEFAULTS: CompressOptions = { quality: 0.8, maxEdge: 0, format: 'keep' };

/** Đọc lại tuỳ chọn đã lưu, bỏ giá trị không hợp lệ. */
export function sanitizeOptions(v: unknown): CompressOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<CompressOptions>;
  return {
    quality: clampQuality(typeof o.quality === 'number' ? o.quality : DEFAULTS.quality),
    maxEdge: MAX_EDGES.includes(o.maxEdge as (typeof MAX_EDGES)[number]) ? o.maxEdge! : DEFAULTS.maxEdge,
    format: o.format === 'jpeg' || o.format === 'webp' || o.format === 'keep' ? o.format : DEFAULTS.format,
  };
}

export function outputType(kind: PlanInput['kind'], format: CompressFormat, webpOk: boolean): OutputType {
  if (format === 'jpeg') return 'image/jpeg';
  if (format === 'webp') return webpOk ? 'image/webp' : 'image/jpeg';
  return keepFormatType(kind, webpOk);
}

export function compressPlan(
  src: PlanInput,
  opts: CompressOptions,
  webpOk: boolean,
  suffix: string,
): PlanOutput {
  const type = outputType(src.kind, opts.format, webpOk);
  const size = fitLongEdge(src.width, src.height, opts.maxEdge);
  return {
    spec: fullSpec(src.width, src.height, size.width, size.height, type, clampQuality(opts.quality)),
    filename: withSuffix(src.name, suffix, EXT_FOR[type]),
    keepIfLarger: true,
  };
}
