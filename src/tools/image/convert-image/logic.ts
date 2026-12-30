/** Logic thuần của công cụ Đổi định dạng ảnh. */
import { withSuffix } from '@/lib/security/filename';
import { EXT_FOR, type OutputType } from '@/lib/image/decode';
import { clampQuality, fullSpec } from '@/lib/image/plan';
import type { PlanInput, PlanOutput } from '@/lib/image/BatchImageTool';

export type ConvertFormat = 'jpeg' | 'png' | 'webp';

export interface ConvertOptions {
  format: ConvertFormat;
  quality: number;
  /** Màu nền khi chuyển ảnh trong suốt sang JPG. */
  background: string;
  /** Hệ số phóng khi raster hoá SVG. */
  svgScale: number;
}

export const SVG_SCALES = [1, 2, 3, 4] as const;
export const DEFAULTS: ConvertOptions = { format: 'jpeg', quality: 0.9, background: '#ffffff', svgScale: 2 };

const isHexColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export function sanitizeOptions(v: unknown): ConvertOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<ConvertOptions>;
  return {
    format: o.format === 'png' || o.format === 'webp' || o.format === 'jpeg' ? o.format : DEFAULTS.format,
    quality: clampQuality(typeof o.quality === 'number' ? o.quality : DEFAULTS.quality),
    background: isHexColor(o.background) ? o.background : DEFAULTS.background,
    svgScale: SVG_SCALES.includes(o.svgScale as (typeof SVG_SCALES)[number])
      ? o.svgScale!
      : DEFAULTS.svgScale,
  };
}

/**
 * Trang biến thể "<từ>-<sang>" (webp-png, avif-jpg…) → định dạng đầu ra chọn sẵn.
 * Trang chính (không có biến thể) → undefined: giữ lựa chọn đã lưu như cũ.
 */
export function variantFormat(variant: string | undefined): ConvertFormat | undefined {
  const to = variant?.split('-')[1];
  if (to === 'png') return 'png';
  if (to === 'jpg' || to === 'jpeg') return 'jpeg';
  if (to === 'webp') return 'webp';
  return undefined;
}

export const MIME: Record<ConvertFormat, OutputType> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export function convertPlan(src: PlanInput, opts: ConvertOptions, suffix: string): PlanOutput {
  const type = MIME[opts.format];
  return {
    spec: fullSpec(
      src.width,
      src.height,
      src.width,
      src.height,
      type,
      clampQuality(opts.quality),
      type === 'image/jpeg' ? opts.background : undefined,
    ),
    filename: withSuffix(src.name, suffix, EXT_FOR[type]),
  };
}
