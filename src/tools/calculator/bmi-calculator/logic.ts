/**
 * BMI = cân nặng (kg) / chiều cao² (m²), làm tròn 1 chữ số thập phân trước khi xếp loại.
 * Ngưỡng châu Á: WHO khu vực Tây Thái Bình Dương (2000). Ngưỡng toàn cầu: WHO.
 * Chỉ dành cho người trưởng thành; không áp dụng cho trẻ em, phụ nữ mang thai.
 */
import { roundTo } from '@/lib/calc-kit/number';

export type Scheme = 'asia' | 'who';

export type ClassId =
  | 'under'
  | 'normal'
  | 'over'
  | 'obese1'
  | 'obese2'
  | 'obese3'
  | 'thin3'
  | 'thin2'
  | 'thin1';

export interface Band {
  id: ClassId;
  /** Ngưỡng dưới (bao gồm), BMI đã làm tròn 1 chữ số. */
  min: number;
  /** Ngưỡng trên (không bao gồm); null = không giới hạn. */
  max: number | null;
}

export const BANDS: Record<Scheme, Band[]> = {
  asia: [
    { id: 'under', min: 0, max: 18.5 },
    { id: 'normal', min: 18.5, max: 23 },
    { id: 'over', min: 23, max: 25 },
    { id: 'obese1', min: 25, max: 30 },
    { id: 'obese2', min: 30, max: null },
  ],
  who: [
    { id: 'thin3', min: 0, max: 16 },
    { id: 'thin2', min: 16, max: 17 },
    { id: 'thin1', min: 17, max: 18.5 },
    { id: 'normal', min: 18.5, max: 25 },
    { id: 'over', min: 25, max: 30 },
    { id: 'obese1', min: 30, max: 35 },
    { id: 'obese2', min: 35, max: 40 },
    { id: 'obese3', min: 40, max: null },
  ],
};

/** Khoảng BMI "bình thường" (cận trên hiển thị: 22,9 hoặc 24,9). */
export const NORMAL: Record<Scheme, [number, number]> = { asia: [18.5, 22.9], who: [18.5, 24.9] };

export const LIMITS = { minHeightCm: 50, maxHeightCm: 250, minWeightKg: 2, maxWeightKg: 400 };

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function classify(value: number, scheme: Scheme): Band {
  const v = roundTo(value, 1);
  const list = BANDS[scheme];
  return list.find((b) => v >= b.min && (b.max == null || v < b.max)) ?? list[list.length - 1]!;
}

/** Cân nặng ứng với khoảng BMI bình thường cho chiều cao đã cho (kg, làm tròn 1 chữ số). */
export function healthyRange(heightCm: number, scheme: Scheme): [number, number] {
  const m2 = (heightCm / 100) ** 2;
  const [lo, hi] = NORMAL[scheme];
  return [roundTo(lo * m2, 1), roundTo(hi * m2, 1)];
}

export type BmiError = 'height' | 'weight';

export function evaluate(weightKg: number, heightCm: number, scheme: Scheme) {
  const errors: BmiError[] = [];
  if (!(heightCm >= LIMITS.minHeightCm && heightCm <= LIMITS.maxHeightCm)) errors.push('height');
  if (!(weightKg >= LIMITS.minWeightKg && weightKg <= LIMITS.maxWeightKg)) errors.push('weight');
  if (errors.length) return { ok: false as const, errors };
  const value = bmi(weightKg, heightCm);
  const range = healthyRange(heightCm, scheme);
  const band = classify(value, scheme);
  const rounded = roundTo(value, 1);
  /** Số kg chênh so với khoảng bình thường (âm = cần tăng, dương = vượt). 0 nếu đang trong khoảng. */
  const delta = weightKg < range[0] ? roundTo(weightKg - range[0], 1) : weightKg > range[1] ? roundTo(weightKg - range[1], 1) : 0;
  return { ok: true as const, bmi: rounded, band, range, delta };
}
