/** Logic thuần của công cụ Đổi kích thước ảnh: tính kích thước đầu ra + vùng cắt nguồn. */
import { LIMITS } from '@/config/limits';
import { withSuffix } from '@/lib/security/filename';
import { EXT_FOR, type OutputType } from '@/lib/image/decode';
import { clampQuality, clampToCanvas, fullSpec, keepFormatType } from '@/lib/image/plan';
import type { PlanInput, PlanOutput } from '@/lib/image/BatchImageTool';

export type ResizeBy = 'pixels' | 'percent' | 'long';
/** Khi tỉ lệ khung khác tỉ lệ ảnh: vừa khít (giữ tỉ lệ, nằm trong khung) / cắt cho đầy khung / kéo giãn. */
export type FitMode = 'fit' | 'cover' | 'stretch';
export type ResizeFormat = 'keep' | 'jpeg' | 'png' | 'webp';

export interface ResizeOptions {
  by: ResizeBy;
  width: number | null;
  height: number | null;
  lock: boolean;
  mode: FitMode;
  percent: number;
  long: number;
  /** Không phóng to ảnh nhỏ hơn kích thước yêu cầu. */
  noEnlarge: boolean;
  format: ResizeFormat;
  quality: number;
}

export const DEFAULTS: ResizeOptions = {
  by: 'pixels',
  width: 1920,
  height: null,
  lock: true,
  mode: 'fit',
  percent: 50,
  long: 1080,
  noEnlarge: false,
  format: 'keep',
  quality: 0.9,
};

export interface Preset {
  id: string;
  patch: Partial<ResizeOptions>;
}

export const PRESETS: Preset[] = [
  { id: 'long1080', patch: { by: 'long', long: 1080 } },
  { id: 'long1920', patch: { by: 'long', long: 1920 } },
  { id: 'fhd', patch: { by: 'pixels', width: 1920, height: 1080, lock: false, mode: 'cover' } },
  { id: 'avatar', patch: { by: 'pixels', width: 400, height: 400, lock: false, mode: 'cover' } },
  { id: 'portrait', patch: { by: 'pixels', width: 1080, height: 1350, lock: false, mode: 'cover' } },
  { id: 'half', patch: { by: 'percent', percent: 50 } },
];

const MAX_INPUT = LIMITS.maxCanvasSide;

const posInt = (v: unknown, max: number = MAX_INPUT): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 1 ? Math.min(max, Math.round(v)) : null;

export function sanitizeOptions(v: unknown): ResizeOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<ResizeOptions>;
  return {
    by: o.by === 'percent' || o.by === 'long' || o.by === 'pixels' ? o.by : DEFAULTS.by,
    width: o.width === null ? null : (posInt(o.width) ?? DEFAULTS.width),
    height: o.height === null ? null : (posInt(o.height) ?? DEFAULTS.height),
    lock: typeof o.lock === 'boolean' ? o.lock : DEFAULTS.lock,
    mode: o.mode === 'cover' || o.mode === 'stretch' || o.mode === 'fit' ? o.mode : DEFAULTS.mode,
    percent: posInt(o.percent, 1000) ?? DEFAULTS.percent,
    long: posInt(o.long) ?? DEFAULTS.long,
    noEnlarge: typeof o.noEnlarge === 'boolean' ? o.noEnlarge : DEFAULTS.noEnlarge,
    format: ['keep', 'jpeg', 'png', 'webp'].includes(o.format as string) ? o.format! : DEFAULTS.format,
    quality: clampQuality(typeof o.quality === 'number' ? o.quality : DEFAULTS.quality),
  };
}

/** Tuỳ chọn đủ để chạy chưa (VD chế độ pixel cần ít nhất một cạnh). */
export function isValid(o: ResizeOptions): boolean {
  if (o.by === 'pixels') return o.width != null || o.height != null;
  if (o.by === 'percent') return o.percent >= 1;
  return o.long >= 1;
}

export interface Geometry {
  outW: number;
  outH: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Bị thu nhỏ lại vì vượt giới hạn canvas của trình duyệt. */
  limited: boolean;
}

/** Tính kích thước đầu ra và vùng lấy từ ảnh nguồn. */
export function planResize(srcW: number, srcH: number, o: ResizeOptions): Geometry {
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;
  let w: number;
  let h: number;
  // Hệ số phóng tối đa cho phép (1 nếu không phóng to)
  const cap = (k: number) => (o.noEnlarge ? Math.min(1, k) : k);

  if (o.by === 'percent') {
    const k = cap(o.percent / 100);
    w = srcW * k;
    h = srcH * k;
  } else if (o.by === 'long') {
    const k = cap(o.long / Math.max(srcW, srcH));
    w = srcW * k;
    h = srcH * k;
  } else if (o.width != null && o.height != null) {
    const W = o.width;
    const H = o.height;
    if (o.mode === 'stretch') {
      w = o.noEnlarge ? Math.min(W, srcW) : W;
      h = o.noEnlarge ? Math.min(H, srcH) : H;
    } else if (o.mode === 'cover') {
      // Cắt phần giữa ảnh theo tỉ lệ khung rồi co về đúng khung
      const r = W / H;
      if (srcW / srcH > r) {
        sw = srcH * r;
        sx = (srcW - sw) / 2;
      } else {
        sh = srcW / r;
        sy = (srcH - sh) / 2;
      }
      const k = cap(W / sw);
      w = sw * k;
      h = sh * k;
    } else {
      const k = cap(Math.min(W / srcW, H / srcH));
      w = srcW * k;
      h = srcH * k;
    }
  } else if (o.width != null) {
    const k = cap(o.width / srcW);
    w = srcW * k;
    h = srcH * k;
  } else {
    const k = cap((o.height ?? srcH) / srcH);
    w = srcW * k;
    h = srcH * k;
  }

  const c = clampToCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  return { outW: c.width, outH: c.height, sx, sy, sw, sh, limited: c.limited };
}

/** Chiều còn lại khi khoá tỉ lệ (theo tỉ lệ ảnh tham chiếu). */
export function linkedDimension(
  value: number,
  refW: number,
  refH: number,
  editing: 'width' | 'height',
): number {
  const v = editing === 'width' ? (value * refH) / refW : (value * refW) / refH;
  return Math.max(1, Math.round(v));
}

export function outputType(kind: PlanInput['kind'], format: ResizeFormat, webpOk: boolean): OutputType {
  if (format === 'jpeg') return 'image/jpeg';
  if (format === 'png') return 'image/png';
  if (format === 'webp') return webpOk ? 'image/webp' : 'image/jpeg';
  return keepFormatType(kind, webpOk);
}

export function resizePlan(src: PlanInput, o: ResizeOptions, webpOk: boolean): PlanOutput {
  const g = planResize(src.width, src.height, o);
  const type = outputType(src.kind, o.format, webpOk);
  const spec = { ...fullSpec(src.width, src.height, g.outW, g.outH, type, clampQuality(o.quality)) };
  spec.sx = g.sx;
  spec.sy = g.sy;
  spec.sw = g.sw;
  spec.sh = g.sh;
  return { spec, filename: withSuffix(src.name, `-${g.outW}x${g.outH}`, EXT_FOR[type]) };
}
