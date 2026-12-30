/**
 * Tách nền trắng của chữ ký / con dấu: điểm sáng (giấy) → trong suốt, nét mực giữ lại (có thể đổi màu mực).
 * Hàm thuần trên RGBA, có test.
 */
import { luma, type Px } from '@/lib/image-kit/pixels';

export type Ink = 'original' | 'black' | 'blue' | 'red' | 'custom';

export const INK_COLORS: Record<Exclude<Ink, 'original' | 'custom'>, [number, number, number]> = {
  black: [17, 17, 17],
  blue: [16, 52, 166],
  red: [200, 16, 46],
};

export interface SigOptions {
  /** Ngưỡng 0..255: điểm có độ sáng ≥ ngưỡng thành trong suốt. */
  threshold: number;
  /** Độ mềm mép 0..100 (dải chuyển tiếp dưới ngưỡng). */
  softness: number;
  /** Tự cân bằng sáng tối (kéo nét mực về đen, giấy về trắng) trước khi tách. */
  autoLevels: boolean;
  ink: Ink;
  customInk: string;
  /** Cắt sát nội dung. */
  crop: boolean;
  /** Lề khi cắt, % cạnh dài vùng nội dung (0..20). */
  margin: number;
}

export const DEFAULTS: SigOptions = {
  threshold: 200,
  softness: 40,
  autoLevels: true,
  ink: 'original',
  customInk: '#1034a6',
  crop: true,
  margin: 4,
};

const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : d;
};

export function sanitize(v: unknown): SigOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<SigOptions>;
  return {
    threshold: num(o.threshold, 1, 255, DEFAULTS.threshold),
    softness: num(o.softness, 0, 100, DEFAULTS.softness),
    autoLevels: o.autoLevels !== false,
    ink: (['original', 'black', 'blue', 'red', 'custom'] as const).includes(o.ink as Ink) ? (o.ink as Ink) : 'original',
    customInk: typeof o.customInk === 'string' && /^#[0-9a-f]{6}$/i.test(o.customInk) ? o.customInk : DEFAULTS.customInk,
    crop: o.crop !== false,
    margin: num(o.margin, 0, 20, DEFAULTS.margin),
  };
}

/**
 * Điểm đen/trắng tự động từ biểu đồ độ sáng: lấy phân vị `lowPct` (mực) và `highPct` (giấy).
 * Trả { lo, hi } với hi > lo.
 */
export function autoLevels(data: Px, lowPct = 0.005, highPct = 0.6): { lo: number; hi: number } {
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 16) continue;
    hist[Math.round(luma(data[i]!, data[i + 1]!, data[i + 2]!))]!++;
    n++;
  }
  if (!n) return { lo: 0, hi: 255 };
  const at = (p: number) => {
    const target = p * n;
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v]!;
      if (acc >= target) return v;
    }
    return 255;
  };
  let lo = at(lowPct);
  // Giấy thường chiếm phần lớn ảnh: điểm trắng = trung vị trở lên của phần sáng
  let hi = at(1 - (1 - highPct) / 2);
  if (hi - lo < 16) {
    lo = Math.max(0, lo - 8);
    hi = Math.min(255, lo + 16);
  }
  return { lo, hi };
}

/** Độ đục (0..1) theo độ sáng l (0..255). */
export function alphaFor(l: number, threshold: number, softness: number): number {
  const s = Math.max(1, softness);
  return Math.min(1, Math.max(0, (threshold - l) / s));
}

/** Màu mực RGB từ tuỳ chọn; null = giữ màu gốc. */
export function inkRgb(o: Pick<SigOptions, 'ink' | 'customInk'>): [number, number, number] | null {
  if (o.ink === 'original') return null;
  if (o.ink === 'custom') {
    const n = parseInt(o.customInk.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return INK_COLORS[o.ink];
}

/** Áp tách nền lên dữ liệu RGBA (ghi đè). `levels` lấy từ autoLevels (có thể tính trên ảnh thu nhỏ). */
export function removeBackground(data: Px, o: SigOptions, levels: { lo: number; hi: number } | null): void {
  const ink = inkRgb(o);
  const lo = levels?.lo ?? 0;
  const span = levels ? Math.max(1, levels.hi - levels.lo) : 255;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    let l = luma(r, g, b);
    if (levels) l = Math.min(255, Math.max(0, ((l - lo) * 255) / span));
    const a = alphaFor(l, o.threshold, o.softness) * data[i + 3]!;
    if (ink) {
      data[i] = ink[0];
      data[i + 1] = ink[1];
      data[i + 2] = ink[2];
    } else if (levels) {
      // Giữ sắc mực nhưng đậm hơn: kéo màu theo cùng hệ số cân bằng
      const k = 255 / span;
      data[i] = (r - lo) * k;
      data[i + 1] = (g - lo) * k;
      data[i + 2] = (b - lo) * k;
    }
    data[i + 3] = a;
  }
}

/** Khung bao phần có nội dung (alpha ≥ minAlpha). Không có → null. */
export function contentBounds(data: Px, w: number, h: number, minAlpha = 24) {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[row + x * 4 + 3]! >= minAlpha) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Thêm lề quanh khung nội dung (theo % cạnh dài), giữ trong ảnh. */
export function withMargin(r: { x: number; y: number; w: number; h: number }, pct: number, W: number, H: number) {
  const m = Math.round((Math.max(r.w, r.h) * pct) / 100);
  const x = Math.max(0, r.x - m);
  const y = Math.max(0, r.y - m);
  return { x, y, w: Math.min(W, r.x + r.w + m) - x, h: Math.min(H, r.y + r.h + m) - y };
}
