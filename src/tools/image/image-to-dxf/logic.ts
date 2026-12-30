/** Tuỳ chọn của công cụ Ảnh → DXF (hàm thuần, có test). */
import type { Segment } from 'imagetracerjs';
import { pathData, smoothParams, type TraceParams } from '../image-to-svg/logic';

export interface DxfOptions {
  /** Ngưỡng sáng/tối 1–254: điểm tối hơn ngưỡng là nét. */
  threshold: number;
  /** Đảo: lấy vùng sáng làm nét (hình trắng trên nền tối). */
  invert: boolean;
  /** Lọc chấm nhỏ 1–5 (càng cao càng bỏ nhiều đốm nhiễu). */
  despeckle: number;
  /** Độ mượt 1–5. */
  smoothing: number;
  sizeBy: 'width' | 'height';
  /** Kích thước phần hình (mm). */
  sizeMm: number;
}

export const DEFAULTS: DxfOptions = { threshold: 128, invert: false, despeckle: 3, smoothing: 2, sizeBy: 'width', sizeMm: 100 };
export const MAX_DXF_PIXELS = 4_000_000;
export const MAX_MM = 10_000;

const clamp = (v: unknown, lo: number, hi: number, d: number, int = true) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return d;
  const c = Math.min(hi, Math.max(lo, n));
  return int ? Math.round(c) : Math.round(c * 100) / 100;
};

export function sanitizeOptions(v: unknown): DxfOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<DxfOptions>;
  return {
    threshold: clamp(o.threshold, 1, 254, DEFAULTS.threshold),
    invert: o.invert === true,
    despeckle: clamp(o.despeckle, 1, 5, DEFAULTS.despeckle),
    smoothing: clamp(o.smoothing, 1, 5, DEFAULTS.smoothing),
    sizeBy: o.sizeBy === 'height' ? 'height' : 'width',
    sizeMm: clamp(o.sizeMm, 1, MAX_MM, DEFAULTS.sizeMm, false),
  };
}

/** Lọc chấm nhỏ cao → bỏ các đường viền ngắn hơn (pathomit lớn hơn). */
export function dxfTraceParams(o: DxfOptions): TraceParams {
  const detail = 6 - o.despeckle; // despeckle 1 ↔ chi tiết 5
  const p = smoothParams(detail, o.smoothing);
  return {
    pathomit: p.pathomit,
    ltres: p.ltres,
    qtres: p.qtres,
    rightangleenhance: true,
    blurradius: 0,
    blurdelta: 20,
    colorquantcycles: 1,
  };
}

/**
 * SVG xem trước dạng bản vẽ CAD: nền trắng, vùng nét tô nhạt, đường viền mảnh (đúng những đường sẽ ghi vào DXF).
 * Chuỗi chỉ gồm số toạ độ do FastKit tạo; hiển thị qua <img>.
 */
export function outlineSvg(paths: Segment[][], w: number, h: number, outW: number, outH: number): string {
  const W = Math.max(1, Math.round(outW));
  const H = Math.max(1, Math.round(outH));
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}">\n` +
    `<rect width="${w}" height="${h}" fill="#ffffff"/>\n` +
    `<path fill="#bfdbfe" fill-rule="evenodd" stroke="#1d4ed8" stroke-width="1.2" stroke-linejoin="round" ` +
    `vector-effect="non-scaling-stroke" d="${pathData(paths, 2)}"/>\n</svg>\n`
  );
}
