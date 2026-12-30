/**
 * Hàm thuần dùng chung cho nhóm công cụ ảnh: tính kích thước đầu ra, chọn định dạng xuất.
 * Không đụng DOM → test được trong Node.
 */
import { LIMITS } from '@/config/limits';
import type { FileKind } from '@/tools/registry';
import type { OutputType } from './decode';

/** Thông số vẽ + xuất một ảnh (gửi sang worker, nên chỉ chứa dữ liệu thuần). */
export interface RenderSpec {
  /** Kích thước ảnh đầu ra. */
  outW: number;
  outH: number;
  /** Vùng lấy từ ảnh nguồn (cho phép cắt). */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  type: OutputType;
  /** 0..1, chỉ dùng cho JPEG/WebP. */
  quality?: number;
  /** Màu nền tô trước khi vẽ. JPEG không có kênh alpha → luôn tô (mặc định trắng). */
  background?: string;
}

export interface Size {
  width: number;
  height: number;
}

/** Thu nhỏ để cạnh dài ≤ max (không phóng to). max ≤ 0 → giữ nguyên. */
export function fitLongEdge(w: number, h: number, max: number): Size {
  const long = Math.max(w, h);
  if (max <= 0 || long <= max) return { width: w, height: h };
  const k = max / long;
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

/**
 * Giới hạn kích thước theo khả năng canvas của trình duyệt (cạnh ≤ maxCanvasSide, tổng pixel ≤ maxImagePixels),
 * giữ tỉ lệ. Trả thêm cờ `limited` để báo cho người dùng biết.
 */
export function clampToCanvas(
  w: number,
  h: number,
  maxSide: number = LIMITS.maxCanvasSide,
  maxPixels: number = LIMITS.maxImagePixels,
): Size & { limited: boolean } {
  let k = 1;
  if (w > maxSide || h > maxSide) k = Math.min(maxSide / w, maxSide / h);
  if (w * k * (h * k) > maxPixels) k = Math.min(k, Math.sqrt(maxPixels / (w * h)));
  if (k >= 1)
    return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)), limited: false };
  return { width: Math.max(1, Math.floor(w * k)), height: Math.max(1, Math.floor(h * k)), limited: true };
}

/** Thông số xuất toàn bộ ảnh (không cắt) ở kích thước outW×outH. */
export function fullSpec(
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  type: OutputType,
  quality?: number,
  background?: string,
): RenderSpec {
  return {
    outW,
    outH,
    sx: 0,
    sy: 0,
    sw: srcW,
    sh: srcH,
    type,
    quality: type === 'image/png' ? undefined : quality,
    background: type === 'image/jpeg' ? (background ?? '#ffffff') : background,
  };
}

export const TYPE_FOR_KIND: Partial<Record<FileKind, OutputType>> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/**
 * "Giữ nguyên định dạng": JPG/PNG/WebP giữ nguyên. Định dạng trình duyệt không xuất được:
 * GIF → PNG (giữ trong suốt), BMP → JPG (ảnh chụp/scan), AVIF → WebP (hoặc JPG nếu không xuất được WebP).
 */
export function keepFormatType(kind: FileKind, webpOk: boolean): OutputType {
  if (kind === 'webp' || kind === 'avif') return webpOk ? 'image/webp' : 'image/jpeg';
  if (kind === 'png' || kind === 'gif' || kind === 'svg') return 'image/png';
  return 'image/jpeg';
}

/**
 * Nén ảnh: nếu bản mới không nhỏ hơn bản gốc thì giữ bản gốc ("giữ nguyên") — chỉ khi định dạng
 * không đổi và không thu nhỏ kích thước (nếu người dùng đổi định dạng/kích thước thì họ cần bản mới).
 */
export function shouldKeepOriginal(opts: {
  srcKind: FileKind;
  outType: OutputType;
  srcBytes: number;
  outBytes: number;
  resized: boolean;
}): boolean {
  if (opts.resized) return false;
  if (TYPE_FOR_KIND[opts.srcKind] !== opts.outType) return false;
  return opts.outBytes >= opts.srcBytes;
}

/** Chuẩn hoá chất lượng về [0.05, 1]. */
export function clampQuality(q: number): number {
  if (!Number.isFinite(q)) return 0.8;
  return Math.min(1, Math.max(0.05, Math.round(q * 100) / 100));
}
