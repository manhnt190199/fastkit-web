/**
 * Điểm trung bình tích luỹ (tín chỉ) và điểm trung bình môn THPT (hệ số).
 *
 * Quy ước làm tròn:
 *  - Điểm học phần hệ 10 được làm tròn 1 chữ số thập phân trước khi quy sang điểm chữ / hệ 4.
 *  - Điểm trung bình (hệ 10 và hệ 4) làm tròn 2 chữ số thập phân.
 *  - ĐTB môn THPT làm tròn 1 chữ số thập phân.
 * Bảng quy đổi mặc định là mức phổ biến ở nhiều trường đại học Việt Nam; người dùng có thể sửa.
 */
import { roundTo } from '@/lib/calc-kit/number';

export interface GradeRow {
  letter: string;
  /** Điểm hệ 10 tối thiểu (bao gồm). */
  min: number;
  /** Điểm hệ 4 tương ứng. */
  point: number;
}

export const DEFAULT_SCALE: GradeRow[] = [
  { letter: 'A', min: 8.5, point: 4 },
  { letter: 'B+', min: 8, point: 3.5 },
  { letter: 'B', min: 7, point: 3 },
  { letter: 'C+', min: 6.5, point: 2.5 },
  { letter: 'C', min: 5.5, point: 2 },
  { letter: 'D+', min: 5, point: 1.5 },
  { letter: 'D', min: 4, point: 1 },
  { letter: 'F', min: 0, point: 0 },
];

/** Bảng sắp xếp theo ngưỡng giảm dần (bỏ dòng sai). */
export function normalizeScale(scale: GradeRow[]): GradeRow[] {
  return scale
    .filter((r) => Number.isFinite(r.min) && Number.isFinite(r.point) && r.min >= 0 && r.min <= 10 && r.point >= 0 && r.point <= 4)
    .slice()
    .sort((a, b) => b.min - a.min);
}

/** Quy điểm hệ 10 (đã làm tròn 1 chữ số) sang điểm chữ + hệ 4. */
export function convertScore(score10: number, scale: GradeRow[]): GradeRow | null {
  const v = roundTo(score10, 1);
  return normalizeScale(scale).find((r) => v >= r.min) ?? null;
}

export interface Course {
  name: string;
  credits: number | null;
  score: number | null;
}

export interface GpaResult {
  /** Số môn được tính / tổng số tín chỉ. */
  counted: number;
  credits: number;
  avg10: number;
  /** Trung bình có trọng số của điểm hệ 4 từng môn (cách phổ biến). */
  gpa4: number;
  /** Quy đổi trực tiếp điểm trung bình hệ 10 sang thang chữ (một số trường dùng cách này). */
  direct: GradeRow | null;
  perCourse: (GradeRow | null)[];
}

export const validScore = (x: number | null): x is number => x != null && x >= 0 && x <= 10;
export const validCredits = (x: number | null): x is number => x != null && x > 0 && x <= 50;

export function computeGpa(courses: Course[], scale: GradeRow[]): GpaResult | null {
  let credits = 0;
  let sum10 = 0;
  let sum4 = 0;
  let counted = 0;
  const perCourse = courses.map((c) => {
    if (!validScore(c.score) || !validCredits(c.credits)) return null;
    const g = convertScore(c.score, scale);
    if (!g) return null;
    counted++;
    credits += c.credits;
    sum10 += c.credits * roundTo(c.score, 1);
    sum4 += c.credits * g.point;
    return g;
  });
  if (!counted || credits <= 0) return null;
  const avg10 = roundTo(sum10 / credits, 2);
  return {
    counted,
    credits: roundTo(credits, 2),
    avg10,
    gpa4: roundTo(sum4 / credits, 2),
    direct: convertScore(avg10, scale),
    perCourse,
  };
}

export type Rank = 'excellent' | 'veryGood' | 'good' | 'average' | 'weak' | 'poor';

/** Xếp loại theo thang 4 (mức phổ biến): ≥3,6 xuất sắc; 3,2–3,59 giỏi; 2,5–3,19 khá; 2,0–2,49 trung bình; 1,0–1,99 yếu; <1 kém. */
export function rank4(gpa: number): Rank {
  const v = roundTo(gpa, 2);
  if (v >= 3.6) return 'excellent';
  if (v >= 3.2) return 'veryGood';
  if (v >= 2.5) return 'good';
  if (v >= 2) return 'average';
  if (v >= 1) return 'weak';
  return 'poor';
}

/** Xếp loại theo thang 10 (mức phổ biến): ≥9 xuất sắc; 8–8,9 giỏi; 7–7,9 khá; 5–6,9 trung bình; 4–4,9 yếu; <4 kém. */
export function rank10(avg: number): Rank {
  const v = roundTo(avg, 2);
  if (v >= 9) return 'excellent';
  if (v >= 8) return 'veryGood';
  if (v >= 7) return 'good';
  if (v >= 5) return 'average';
  if (v >= 4) return 'weak';
  return 'poor';
}

/** Tách danh sách điểm "8 7,5 9;10" (phân cách bằng dấu cách, dấu chấm phẩy hoặc xuống dòng). */
export function parseScoreList(text: string, parse: (s: string) => number | null): { scores: number[]; invalid: string[] } {
  const scores: number[] = [];
  const invalid: string[] = [];
  for (const tok of text.split(/[\s;|/]+/).filter(Boolean)) {
    const v = parse(tok);
    if (v != null && v >= 0 && v <= 10) scores.push(v);
    else invalid.push(tok);
  }
  return { scores, invalid };
}

/** ĐTB môn = Σ(điểm × hệ số) / Σ hệ số, làm tròn 1 chữ số. */
export function weightedSubjectAverage(groups: { weight: number; scores: number[] }[]): number | null {
  let sum = 0;
  let w = 0;
  for (const g of groups)
    for (const s of g.scores) {
      sum += s * g.weight;
      w += g.weight;
    }
  return w > 0 ? roundTo(sum / w, 1) : null;
}
