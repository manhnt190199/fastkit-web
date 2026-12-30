/**
 * Chỉnh màu ảnh: tham số → chuỗi xử lý điểm ảnh (ma trận màu → làm mờ → làm nét → viền tối).
 * Mọi tham số tương đối theo kích thước ảnh → bản xem trước thu nhỏ và bản xuất đầy đủ cho kết quả giống nhau.
 */
import {
  IDENTITY,
  applyMatrix,
  boxBlur,
  brightnessMatrix,
  compose,
  contrastMatrix,
  hueMatrix,
  invertMatrix,
  saturationMatrix,
  sepiaMatrix,
  sharpen,
  vignette,
  type ColorMatrix,
  type Px,
} from '@/lib/image-kit/pixels';

export interface FilterParams {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  hue: number; // -180..180
  grayscale: number; // 0..100
  sepia: number; // 0..100
  invert: number; // 0..100
  blur: number; // 0..20 (px trên ảnh cạnh dài 1000 px)
  sharpen: number; // 0..100
  vignette: number; // 0..100
}

export type FilterKey = keyof FilterParams;

export const RANGES: Record<FilterKey, [number, number]> = {
  brightness: [-100, 100],
  contrast: [-100, 100],
  saturation: [-100, 100],
  hue: [-180, 180],
  grayscale: [0, 100],
  sepia: [0, 100],
  invert: [0, 100],
  blur: [0, 20],
  sharpen: [0, 100],
  vignette: [0, 100],
};

export const NEUTRAL: FilterParams = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  grayscale: 0,
  sepia: 0,
  invert: 0,
  blur: 0,
  sharpen: 0,
  vignette: 0,
};

export interface Preset {
  id: string;
  name: { vi: string; en: string };
  params: Partial<FilterParams>;
}

export const PRESETS: Preset[] = [
  { id: 'none', name: { vi: 'Gốc', en: 'Original' }, params: {} },
  { id: 'vivid', name: { vi: 'Tươi sáng', en: 'Vivid' }, params: { brightness: 5, contrast: 15, saturation: 35 } },
  { id: 'bw', name: { vi: 'Đen trắng', en: 'Black & white' }, params: { grayscale: 100, contrast: 15 } },
  { id: 'vintage', name: { vi: 'Cổ điển', en: 'Vintage' }, params: { sepia: 60, contrast: -10, brightness: 5, vignette: 45 } },
  { id: 'warm', name: { vi: 'Ấm áp', en: 'Warm' }, params: { sepia: 25, saturation: 15, brightness: 5 } },
  { id: 'cool', name: { vi: 'Lạnh', en: 'Cool' }, params: { hue: -12, saturation: -10, contrast: 5 } },
  { id: 'dramatic', name: { vi: 'Kịch tính', en: 'Dramatic' }, params: { contrast: 40, saturation: -20, vignette: 60, sharpen: 30 } },
  { id: 'soft', name: { vi: 'Mờ ảo', en: 'Soft' }, params: { blur: 2, brightness: 8, contrast: -15 } },
  { id: 'sharp', name: { vi: 'Sắc nét', en: 'Crisp' }, params: { sharpen: 60, contrast: 8 } },
  { id: 'negative', name: { vi: 'Âm bản', en: 'Negative' }, params: { invert: 100 } },
];

export function presetParams(id: string): FilterParams {
  return { ...NEUTRAL, ...(PRESETS.find((p) => p.id === id)?.params ?? {}) };
}

export function sanitize(v: unknown): FilterParams {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const out = { ...NEUTRAL };
  for (const k of Object.keys(RANGES) as FilterKey[]) {
    const n = Number(o[k]);
    const [lo, hi] = RANGES[k];
    if (Number.isFinite(n)) out[k] = Math.max(lo, Math.min(hi, Math.round(n)));
  }
  return out;
}

export function isNeutral(p: FilterParams): boolean {
  return (Object.keys(NEUTRAL) as FilterKey[]).every((k) => p[k] === 0);
}

/** Gộp các chỉnh màu thành một ma trận (áp một lượt duy nhất cho nhanh). */
export function buildMatrix(p: FilterParams): ColorMatrix {
  let m: ColorMatrix = IDENTITY;
  if (p.brightness) m = compose(m, brightnessMatrix(p.brightness));
  if (p.contrast) m = compose(m, contrastMatrix(p.contrast));
  if (p.saturation) m = compose(m, saturationMatrix(1 + p.saturation / 100));
  if (p.hue) m = compose(m, hueMatrix(p.hue));
  if (p.grayscale) m = compose(m, saturationMatrix(1 - p.grayscale / 100));
  if (p.sepia) m = compose(m, sepiaMatrix(p.sepia / 100));
  if (p.invert) m = compose(m, invertMatrix(p.invert / 100));
  return m;
}

/** Bán kính làm mờ thực tế (px) cho ảnh có cạnh dài `long`. */
export const blurRadius = (blur: number, long: number) => (blur * long) / 1000;

/** Áp toàn bộ bộ lọc lên dữ liệu RGBA (ghi đè). */
export function applyFilters(data: Px, w: number, h: number, p: FilterParams): void {
  const m = buildMatrix(p);
  if (m.some((v, i) => v !== IDENTITY[i])) applyMatrix(data, m);
  if (p.blur > 0) boxBlur(data, w, h, blurRadius(p.blur, Math.max(w, h)));
  if (p.sharpen > 0) sharpen(data, w, h, p.sharpen / 50);
  if (p.vignette > 0) vignette(data, w, h, p.vignette / 100);
}
