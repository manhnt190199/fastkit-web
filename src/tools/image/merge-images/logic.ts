/** Ghép nhiều ảnh: tính bố cục ngang / dọc / lưới. Hàm thuần, có test. */
import { clampToCanvas } from '@/lib/image/plan';

export type Direction = 'horizontal' | 'vertical' | 'grid';
export type Align = 'start' | 'center' | 'end';

export interface MergeOptions {
  direction: Direction;
  /** Số cột khi xếp lưới (1..10). */
  cols: number;
  /** Khoảng cách giữa các ảnh (px ở kích thước gốc, 0..200). */
  spacing: number;
  /** Có chừa khoảng cách ở mép ngoài không. */
  outer: boolean;
  /** Đưa các ảnh về cùng chiều cao (ngang) / cùng chiều rộng (dọc, lưới) — lấy theo ảnh nhỏ nhất. */
  match: boolean;
  align: Align;
  background: 'transparent' | 'color';
  bgColor: string;
  format: 'png' | 'jpeg' | 'webp';
  quality: number;
}

export const DEFAULTS: MergeOptions = {
  direction: 'horizontal',
  cols: 2,
  spacing: 0,
  outer: false,
  match: true,
  align: 'center',
  background: 'color',
  bgColor: '#ffffff',
  format: 'jpeg',
  quality: 0.9,
};

const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n * 100) / 100)) : d;
};

export function sanitize(v: unknown): MergeOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<MergeOptions>;
  return {
    direction: o.direction === 'vertical' || o.direction === 'grid' ? o.direction : 'horizontal',
    cols: Math.round(num(o.cols, 1, 10, DEFAULTS.cols)),
    spacing: Math.round(num(o.spacing, 0, 200, 0)),
    outer: o.outer === true,
    match: o.match !== false,
    align: o.align === 'start' || o.align === 'end' ? o.align : 'center',
    background: o.background === 'transparent' ? 'transparent' : 'color',
    bgColor: typeof o.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(o.bgColor) ? o.bgColor : DEFAULTS.bgColor,
    format: o.format === 'png' || o.format === 'webp' ? o.format : 'jpeg',
    quality: num(o.quality, 0.1, 1, DEFAULTS.quality),
  };
}

export interface Size {
  w: number;
  h: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface MergeLayout {
  width: number;
  height: number;
  rects: Rect[];
  /** Hệ số thu nhỏ để vừa giới hạn canvas (1 = giữ nguyên). */
  scale: number;
}

const place = (free: number, align: Align) => (align === 'start' ? 0 : align === 'end' ? free : free / 2);

/** Kích thước từng ảnh sau khi (tuỳ chọn) đưa về cùng chiều cao/rộng. */
function scaledSizes(sizes: Size[], o: MergeOptions): Size[] {
  if (!o.match || !sizes.length) return sizes.map((s) => ({ ...s }));
  if (o.direction === 'horizontal') {
    const h = Math.min(...sizes.map((s) => s.h));
    return sizes.map((s) => ({ w: (s.w * h) / s.h, h }));
  }
  const w = Math.min(...sizes.map((s) => s.w));
  return sizes.map((s) => ({ w, h: (s.h * w) / s.w }));
}

export function mergeLayout(sizes: Size[], o: MergeOptions, maxSide?: number, maxPixels?: number): MergeLayout {
  if (!sizes.length) return { width: 1, height: 1, rects: [], scale: 1 };
  const sz = scaledSizes(sizes, o);
  const gap = o.spacing;
  const m = o.outer ? gap : 0;
  const rects: Rect[] = [];
  let width: number;
  let height: number;

  if (o.direction === 'horizontal') {
    const maxH = Math.max(...sz.map((s) => s.h));
    let x = m;
    for (const s of sz) {
      rects.push({ x, y: m + place(maxH - s.h, o.align), w: s.w, h: s.h });
      x += s.w + gap;
    }
    width = x - gap + m;
    height = maxH + 2 * m;
  } else if (o.direction === 'vertical') {
    const maxW = Math.max(...sz.map((s) => s.w));
    let y = m;
    for (const s of sz) {
      rects.push({ x: m + place(maxW - s.w, o.align), y, w: s.w, h: s.h });
      y += s.h + gap;
    }
    width = maxW + 2 * m;
    height = y - gap + m;
  } else {
    const cols = Math.max(1, Math.min(o.cols, sz.length));
    const rows = Math.ceil(sz.length / cols);
    const colW = Array.from({ length: cols }, (_, c) =>
      Math.max(0, ...sz.filter((_, i) => i % cols === c).map((s) => s.w)),
    );
    const rowH = Array.from({ length: rows }, (_, r) =>
      Math.max(0, ...sz.slice(r * cols, r * cols + cols).map((s) => s.h)),
    );
    const colX: number[] = [];
    let x = m;
    for (const w of colW) {
      colX.push(x);
      x += w + gap;
    }
    const rowY: number[] = [];
    let y = m;
    for (const h of rowH) {
      rowY.push(y);
      y += h + gap;
    }
    sz.forEach((s, i) => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      rects.push({
        x: colX[c]! + place(colW[c]! - s.w, o.align),
        y: rowY[r]! + place(rowH[r]! - s.h, o.align),
        w: s.w,
        h: s.h,
      });
    });
    width = x - gap + m;
    height = y - gap + m;
  }

  const c = clampToCanvas(width, height, maxSide, maxPixels);
  const k = c.limited ? c.width / width : 1;
  return {
    width: c.limited ? c.width : Math.round(width),
    height: c.limited ? c.height : Math.round(height),
    scale: k,
    rects: rects.map((r) => ({ x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k })),
  };
}
