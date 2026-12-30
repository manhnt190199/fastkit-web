import { clampToCanvas } from '@/lib/image/plan';
import type { OutFmt } from '@/lib/image-kit/canvas';

export type Quarter = 0 | 90 | 180 | 270;

export interface RotateOptions {
  quarter: Quarter;
  /** Góc tự do thêm vào (−45..45, bước 0,5°). */
  fine: number;
  flipH: boolean;
  flipV: boolean;
  /** Tô vùng góc trống khi xoay góc lẻ: trong suốt hoặc màu. */
  fill: 'transparent' | 'color';
  color: string;
  format: OutFmt;
  quality: number;
}

export const DEFAULTS: RotateOptions = {
  quarter: 90,
  fine: 0,
  flipH: false,
  flipV: false,
  fill: 'transparent',
  color: '#ffffff',
  format: 'keep',
  quality: 0.92,
};

const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export function sanitize(v: unknown): RotateOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<RotateOptions>;
  const fine = Number(o.fine);
  const q = Number(o.quality);
  return {
    quarter: ([0, 90, 180, 270] as const).includes(o.quarter as Quarter) ? (o.quarter as Quarter) : DEFAULTS.quarter,
    fine: Number.isFinite(fine) ? Math.max(-45, Math.min(45, Math.round(fine * 2) / 2)) : 0,
    flipH: o.flipH === true,
    flipV: o.flipV === true,
    fill: o.fill === 'color' ? 'color' : 'transparent',
    color: isHex(o.color) ? o.color : DEFAULTS.color,
    format: (['keep', 'png', 'jpeg', 'webp'] as const).includes(o.format as OutFmt) ? (o.format as OutFmt) : 'keep',
    quality: Number.isFinite(q) && q >= 0.1 && q <= 1 ? q : DEFAULTS.quality,
  };
}

/** Tổng góc xoay (độ), chuẩn hoá về [0, 360). */
export function totalAngle(o: Pick<RotateOptions, 'quarter' | 'fine'>): number {
  return (((o.quarter + o.fine) % 360) + 360) % 360;
}

/** Góc là bội của 90° → không có góc trống. */
export const isRightAngle = (deg: number) => Math.abs(deg % 90) < 1e-9;

/** Kích thước khung bao ảnh w×h sau khi xoay `deg` độ. */
export function rotatedSize(w: number, h: number, deg: number): { width: number; height: number } {
  const n = ((deg % 360) + 360) % 360;
  if (n === 0 || n === 180) return { width: w, height: h };
  if (n === 90 || n === 270) return { width: h, height: w };
  const r = (n * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  return { width: Math.max(1, Math.round(w * c + h * s)), height: Math.max(1, Math.round(w * s + h * c)) };
}

/** Kích thước đầu ra + hệ số thu nhỏ nếu vượt giới hạn canvas (VD xoay 45° ảnh rất lớn). */
export function outputGeometry(w: number, h: number, deg: number) {
  const box = rotatedSize(w, h, deg);
  const c = clampToCanvas(box.width, box.height);
  return { width: c.width, height: c.height, scale: c.width / box.width, limited: c.limited };
}
