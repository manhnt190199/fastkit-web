/**
 * Bát trạch: cung phi (quái số) theo năm sinh âm lịch + giới tính, Đông/Tây tứ mệnh, 8 hướng tốt xấu.
 * 8 hướng được suy ra bằng phép "biến hào" (du niên) từ quẻ bản mệnh, không chép bảng tay.
 */
import type { Element } from './ganzhi';

export type Gender = 'male' | 'female';
export type Direction = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
export const DIRECTIONS: Direction[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const DIRECTION_NAME: Record<Direction, string> = {
  N: 'Bắc',
  NE: 'Đông Bắc',
  E: 'Đông',
  SE: 'Đông Nam',
  S: 'Nam',
  SW: 'Tây Nam',
  W: 'Tây',
  NW: 'Tây Bắc',
};
/** Góc la bàn (độ) ở giữa mỗi hướng. */
export const DIRECTION_DEG: Record<Direction, number> = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 };

export interface Trigram {
  /** Số Lạc Thư (quái số): 1 Khảm … 9 Ly (không có 5). */
  kua: number;
  name: string;
  /** Hào từ dưới lên: 1 = dương, 0 = âm. */
  lines: [number, number, number];
  direction: Direction;
  element: Element;
  group: 'east' | 'west';
}

export const TRIGRAMS: Trigram[] = [
  { kua: 1, name: 'Khảm', lines: [0, 1, 0], direction: 'N', element: 'thuy', group: 'east' },
  { kua: 2, name: 'Khôn', lines: [0, 0, 0], direction: 'SW', element: 'tho', group: 'west' },
  { kua: 3, name: 'Chấn', lines: [1, 0, 0], direction: 'E', element: 'moc', group: 'east' },
  { kua: 4, name: 'Tốn', lines: [0, 1, 1], direction: 'SE', element: 'moc', group: 'east' },
  { kua: 6, name: 'Càn', lines: [1, 1, 1], direction: 'NW', element: 'kim', group: 'west' },
  { kua: 7, name: 'Đoài', lines: [1, 1, 0], direction: 'W', element: 'kim', group: 'west' },
  { kua: 8, name: 'Cấn', lines: [0, 0, 1], direction: 'NE', element: 'tho', group: 'west' },
  { kua: 9, name: 'Ly', lines: [1, 0, 1], direction: 'S', element: 'hoa', group: 'east' },
];

export const trigramByKua = (kua: number): Trigram => {
  const t = TRIGRAMS.find((x) => x.kua === kua);
  if (!t) throw new RangeError(`Quái số không hợp lệ: ${kua}`);
  return t;
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Quái số theo năm âm lịch: nam giảm dần 1 mỗi năm (1900 = 1), nữ tăng dần (1900 = 5).
 * Số 5 không có quẻ: nam → 2 (Khôn), nữ → 8 (Cấn).
 */
export function kuaNumber(lunarYear: number, gender: Gender): number {
  const raw = gender === 'male' ? mod(1 - (lunarYear - 1900), 9) : mod(5 + (lunarYear - 1900), 9);
  const n = raw === 0 ? 9 : raw;
  if (n === 5) return gender === 'male' ? 2 : 8;
  return n;
}

export type Star = 'sinhKhi' | 'thienY' | 'dienNien' | 'phucVi' | 'tuyetMenh' | 'nguQuy' | 'lucSat' | 'hoaHai';
export const GOOD_STARS: Star[] = ['sinhKhi', 'thienY', 'dienNien', 'phucVi'];
export const BAD_STARS: Star[] = ['tuyetMenh', 'nguQuy', 'lucSat', 'hoaHai'];
export const STAR_NAME: Record<Star, string> = {
  sinhKhi: 'Sinh Khí',
  thienY: 'Thiên Y',
  dienNien: 'Diên Niên',
  phucVi: 'Phục Vị',
  tuyetMenh: 'Tuyệt Mệnh',
  nguQuy: 'Ngũ Quỷ',
  lucSat: 'Lục Sát',
  hoaHai: 'Họa Hại',
};

/** Du niên: lần lượt đổi hào trên, giữa, dưới, giữa, trên, giữa, dưới, giữa. */
const WALK: [number, Star][] = [
  [2, 'sinhKhi'],
  [1, 'nguQuy'],
  [0, 'dienNien'],
  [1, 'lucSat'],
  [2, 'hoaHai'],
  [1, 'thienY'],
  [0, 'tuyetMenh'],
  [1, 'phucVi'],
];

/** 8 hướng của một quẻ bản mệnh: sao → hướng. */
export function eightMansions(kua: number): Record<Star, Direction> {
  const lines = [...trigramByKua(kua).lines] as [number, number, number];
  const out = {} as Record<Star, Direction>;
  for (const [pos, star] of WALK) {
    lines[pos] = 1 - lines[pos]!;
    const t = TRIGRAMS.find((x) => x.lines.every((v, i) => v === lines[i]))!;
    out[star] = t.direction;
  }
  return out;
}

/** Sao ứng với hướng `dir` của quẻ bản mệnh. */
export function starOfDirection(kua: number, dir: Direction): Star {
  const m = eightMansions(kua);
  return (Object.keys(m) as Star[]).find((s) => m[s] === dir)!;
}

/** Hai quẻ cùng nhóm (cùng Đông tứ mệnh hoặc cùng Tây tứ mệnh). */
export const sameGroup = (a: number, b: number) => trigramByKua(a).group === trigramByKua(b).group;
