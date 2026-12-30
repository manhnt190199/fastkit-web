/**
 * Khổ giấy chuẩn (mm) và nhận diện khổ giấy của trang PDF (có dung sai). Hàm thuần.
 */
import { mmToPt, ptToMm } from './geometry';

export interface Paper {
  id: string;
  /** Tên hiển thị (giống nhau ở mọi ngôn ngữ). */
  name: string;
  /** Cạnh ngắn × cạnh dài, mm. */
  w: number;
  h: number;
}

export const PAPERS: Paper[] = [
  { id: 'a0', name: 'A0', w: 841, h: 1189 },
  { id: 'a1', name: 'A1', w: 594, h: 841 },
  { id: 'a2', name: 'A2', w: 420, h: 594 },
  { id: 'a3', name: 'A3', w: 297, h: 420 },
  { id: 'a4', name: 'A4', w: 210, h: 297 },
  { id: 'a5', name: 'A5', w: 148, h: 210 },
  { id: 'a6', name: 'A6', w: 105, h: 148 },
  { id: 'b4', name: 'B4', w: 250, h: 353 },
  { id: 'b5', name: 'B5', w: 176, h: 250 },
  { id: 'b5jis', name: 'B5 (JIS)', w: 182, h: 257 },
  { id: 'letter', name: 'Letter', w: 215.9, h: 279.4 },
  { id: 'legal', name: 'Legal', w: 215.9, h: 355.6 },
  { id: 'tabloid', name: 'Tabloid', w: 279.4, h: 431.8 },
];

export const paperById = (id: string): Paper | undefined => PAPERS.find((p) => p.id === id);

/** Kích thước khổ giấy (point) theo hướng: portrait → cạnh ngắn là chiều ngang. */
export function paperPt(p: { w: number; h: number }, landscape: boolean): { width: number; height: number } {
  const a = mmToPt(Math.min(p.w, p.h));
  const b = mmToPt(Math.max(p.w, p.h));
  return landscape ? { width: b, height: a } : { width: a, height: b };
}

export interface PaperMatch {
  /** Khổ giấy khớp, null nếu không khớp khổ chuẩn nào. */
  paper: Paper | null;
  landscape: boolean;
  /** Kích thước mm (làm tròn 1 chữ số thập phân). */
  wMm: number;
  hMm: number;
}

/**
 * Nhận diện khổ giấy từ kích thước trang (point, đã tính góc xoay). Dung sai mặc định 3 mm mỗi cạnh
 * (file scan/xuất từ nhiều phần mềm thường lệch 1–2 mm). Trang vuông được coi là dọc.
 */
export function detectPaper(widthPt: number, heightPt: number, toleranceMm = 3): PaperMatch {
  const wMm = ptToMm(widthPt);
  const hMm = ptToMm(heightPt);
  const short = Math.min(wMm, hMm);
  const long = Math.max(wMm, hMm);
  let best: Paper | null = null;
  let bestErr = Infinity;
  for (const p of PAPERS) {
    const e1 = Math.abs(short - p.w);
    const e2 = Math.abs(long - p.h);
    if (e1 <= toleranceMm && e2 <= toleranceMm && e1 + e2 < bestErr) {
      best = p;
      bestErr = e1 + e2;
    }
  }
  return { paper: best, landscape: wMm > hMm + 0.5, wMm: Math.round(wMm * 10) / 10, hMm: Math.round(hMm * 10) / 10 };
}
