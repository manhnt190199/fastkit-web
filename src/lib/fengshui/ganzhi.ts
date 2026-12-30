/**
 * Can chi, ngũ hành, nạp âm và quan hệ hợp/xung giữa các tuổi — nền dùng chung cho nhóm "Phong thủy".
 *
 * Đây là quy tắc truyền thống (văn hoá dân gian), viết lại từ các bảng phổ biến; không phải khoa học.
 * Mọi hàm nhận NĂM ÂM LỊCH (năm sinh tính theo Tết). Người sinh trước Tết thuộc năm âm trước đó:
 * dùng `solarToLunar` trong `@/lib/vn/lunar` để đổi.
 */
import { CAN, CHI } from '@/lib/vn/lunar';

export { CAN, CHI };

export type Element = 'kim' | 'moc' | 'thuy' | 'hoa' | 'tho';
export const ELEMENTS: Element[] = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
export const ELEMENT_NAME: Record<Element, string> = { kim: 'Kim', moc: 'Mộc', thuy: 'Thủy', hoa: 'Hỏa', tho: 'Thổ' };

/** Hành của 10 thiên can: Giáp Ất Mộc, Bính Đinh Hỏa, Mậu Kỷ Thổ, Canh Tân Kim, Nhâm Quý Thủy. */
export const CAN_ELEMENT: Element[] = ['moc', 'moc', 'hoa', 'hoa', 'tho', 'tho', 'kim', 'kim', 'thuy', 'thuy'];
/** Hành của 12 địa chi. */
export const CHI_ELEMENT: Element[] = ['thuy', 'tho', 'moc', 'moc', 'tho', 'hoa', 'hoa', 'tho', 'kim', 'kim', 'tho', 'thuy'];

/** Tương sinh: Mộc → Hỏa → Thổ → Kim → Thủy → Mộc. */
export const GENERATES: Record<Element, Element> = { moc: 'hoa', hoa: 'tho', tho: 'kim', kim: 'thuy', thuy: 'moc' };
/** Tương khắc: Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim, Kim khắc Mộc. */
export const CONTROLS: Record<Element, Element> = { moc: 'tho', tho: 'thuy', thuy: 'hoa', hoa: 'kim', kim: 'moc' };

export type ElementRelation = 'same' | 'aGeneratesB' | 'bGeneratesA' | 'aControlsB' | 'bControlsA';

export function elementRelation(a: Element, b: Element): ElementRelation {
  if (a === b) return 'same';
  if (GENERATES[a] === b) return 'aGeneratesB';
  if (GENERATES[b] === a) return 'bGeneratesA';
  if (CONTROLS[a] === b) return 'aControlsB';
  return 'bControlsA';
}

/** Hành sinh ra `e` (mẹ của e). */
export const generatorOf = (e: Element): Element => ELEMENTS.find((x) => GENERATES[x] === e)!;
/** Hành khắc `e`. */
export const controllerOf = (e: Element): Element => ELEMENTS.find((x) => CONTROLS[x] === e)!;

const mod = (n: number, m: number) => ((n % m) + m) % m;

export interface YearPillar {
  year: number;
  can: number;
  chi: number;
  /** Vị trí trong hoa giáp 60 (0 = Giáp Tý). */
  cycle: number;
  name: string;
}

export function yearPillar(lunarYear: number): YearPillar {
  const can = mod(lunarYear + 6, 10);
  const chi = mod(lunarYear + 8, 12);
  return { year: lunarYear, can, chi, cycle: mod(lunarYear - 4, 60), name: `${CAN[can]} ${CHI[chi]}` };
}

/** Can chi từ chỉ số can, chi (cùng tính chẵn lẻ) → vị trí trong hoa giáp. */
export function cycleIndex(can: number, chi: number): number {
  for (let i = 0; i < 60; i++) if (i % 10 === can && i % 12 === chi) return i;
  throw new RangeError('Can và chi phải cùng âm hoặc cùng dương');
}

/** 30 cặp nạp âm theo thứ tự hoa giáp (mỗi cặp 2 năm liền nhau). */
const NAP_AM: [string, Element][] = [
  ['Hải Trung Kim', 'kim'], ['Lô Trung Hỏa', 'hoa'], ['Đại Lâm Mộc', 'moc'], ['Lộ Bàng Thổ', 'tho'], ['Kiếm Phong Kim', 'kim'],
  ['Sơn Đầu Hỏa', 'hoa'], ['Giản Hạ Thủy', 'thuy'], ['Thành Đầu Thổ', 'tho'], ['Bạch Lạp Kim', 'kim'], ['Dương Liễu Mộc', 'moc'],
  ['Tuyền Trung Thủy', 'thuy'], ['Ốc Thượng Thổ', 'tho'], ['Tích Lịch Hỏa', 'hoa'], ['Tùng Bách Mộc', 'moc'], ['Trường Lưu Thủy', 'thuy'],
  ['Sa Trung Kim', 'kim'], ['Sơn Hạ Hỏa', 'hoa'], ['Bình Địa Mộc', 'moc'], ['Bích Thượng Thổ', 'tho'], ['Kim Bạch Kim', 'kim'],
  ['Phúc Đăng Hỏa', 'hoa'], ['Thiên Hà Thủy', 'thuy'], ['Đại Trạch Thổ', 'tho'], ['Thoa Xuyến Kim', 'kim'], ['Tang Đố Mộc', 'moc'],
  ['Đại Khê Thủy', 'thuy'], ['Sa Trung Thổ', 'tho'], ['Thiên Thượng Hỏa', 'hoa'], ['Thạch Lựu Mộc', 'moc'], ['Đại Hải Thủy', 'thuy'],
];

export interface NapAm {
  name: string;
  element: Element;
}

/** Mệnh nạp âm theo vị trí hoa giáp (0–59). */
export function napAmOfCycle(cycle: number): NapAm {
  const [name, element] = NAP_AM[Math.floor(mod(cycle, 60) / 2)]!;
  return { name, element };
}

/** Mệnh nạp âm của năm âm lịch (VD 1990 Canh Ngọ → Lộ Bàng Thổ). */
export const napAm = (lunarYear: number): NapAm => napAmOfCycle(yearPillar(lunarYear).cycle);

// ───────────── Quan hệ địa chi ─────────────

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const LUC_HOP = new Set(['0-1', '2-11', '3-10', '4-9', '5-8', '6-7']);
const LUC_HAI = new Set([pairKey(0, 7), pairKey(1, 6), pairKey(2, 5), pairKey(3, 4), pairKey(8, 11), pairKey(9, 10)]);
const TUONG_HINH = new Set([pairKey(2, 5), pairKey(5, 8), pairKey(2, 8), pairKey(1, 10), pairKey(10, 7), pairKey(1, 7), pairKey(0, 3)]);
/** Chi tự hình: Thìn, Ngọ, Dậu, Hợi. */
const TU_HINH = new Set([4, 6, 9, 11]);

/** Nhóm tam hợp chứa chi (VD Thân–Tý–Thìn). */
export const tamHopGroup = (chi: number): number[] => [mod(chi, 4), mod(chi, 4) + 4, mod(chi, 4) + 8];
/** Nhóm tứ hành xung chứa chi (Dần Thân Tỵ Hợi / Tý Ngọ Mão Dậu / Thìn Tuất Sửu Mùi). */
export const tuHanhXungGroup = (chi: number): number[] => [mod(chi, 3), mod(chi, 3) + 3, mod(chi, 3) + 6, mod(chi, 3) + 9];

export type ChiRelation = 'tamHop' | 'lucHop' | 'lucXung' | 'tuongHinh' | 'lucHai' | 'same' | 'neutral';

/** Chi đối xung (lục xung) — cách 6 vị trí. */
export const xungChi = (chi: number): number => mod(chi + 6, 12);

/** Quan hệ hai địa chi, ưu tiên điều xấu nặng nhất rồi mới đến điều tốt. */
export function chiRelation(a: number, b: number): ChiRelation {
  const k = pairKey(a, b);
  if (a !== b && mod(a - b, 12) === 6) return 'lucXung';
  // Tỵ–Thân vừa lục hợp vừa tương hình ("hình hợp"): theo cách xem tuổi phổ biến, tính là lục hợp.
  if (LUC_HOP.has(k)) return 'lucHop';
  if (TUONG_HINH.has(k) || (a === b && TU_HINH.has(a))) return 'tuongHinh';
  if (LUC_HAI.has(k)) return 'lucHai';
  if (a !== b && mod(a - b, 4) === 0) return 'tamHop';
  if (a === b) return 'same';
  return 'neutral';
}

export type CanRelation = 'hop' | 'khac' | 'neutral';

/** Thiên can: ngũ hợp (Giáp–Kỷ, Ất–Canh, Bính–Tân, Đinh–Nhâm, Mậu–Quý); khắc khi hành của hai can khắc nhau. */
export function canRelation(a: number, b: number): CanRelation {
  if (mod(a - b, 10) === 5) return 'hop';
  const r = elementRelation(CAN_ELEMENT[a]!, CAN_ELEMENT[b]!);
  return r === 'aControlsB' || r === 'bControlsA' ? 'khac' : 'neutral';
}

// ───────────── Màu và số theo ngũ hành ─────────────

export const ELEMENT_COLORS: Record<Element, string[]> = {
  kim: ['trắng', 'xám', 'ghi', 'bạc'],
  moc: ['xanh lá', 'xanh lục'],
  thuy: ['đen', 'xanh dương', 'xanh nước biển'],
  hoa: ['đỏ', 'hồng', 'cam', 'tím'],
  tho: ['vàng', 'nâu đất', 'vàng đất'],
};

/** Số theo Hà Đồ: 1-6 Thủy, 2-7 Hỏa, 3-8 Mộc, 4-9 Kim, 5-0 Thổ. */
export const DIGIT_ELEMENT: Element[] = ['tho', 'thuy', 'hoa', 'moc', 'kim', 'tho', 'thuy', 'hoa', 'moc', 'kim'];
export const ELEMENT_DIGITS: Record<Element, number[]> = { thuy: [1, 6], hoa: [2, 7], moc: [3, 8], kim: [4, 9], tho: [5, 0] };

/** Màu hợp (bản mệnh + hành sinh ra mệnh), màu nên hạn chế (hành khắc mệnh). */
export function colorsFor(e: Element): { good: { element: Element; colors: string[] }[]; avoid: { element: Element; colors: string[] } } {
  const mother = generatorOf(e);
  const enemy = controllerOf(e);
  return {
    good: [
      { element: mother, colors: ELEMENT_COLORS[mother] },
      { element: e, colors: ELEMENT_COLORS[e] },
    ],
    avoid: { element: enemy, colors: ELEMENT_COLORS[enemy] },
  };
}
