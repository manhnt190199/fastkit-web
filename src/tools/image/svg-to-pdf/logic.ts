/** Logic thuần của công cụ SVG → PDF: đọc kích thước SVG (đơn vị khác nhau, chỉ có viewBox…), bố cục trang. */

export type PageSize = 'fit' | 'a4' | 'a3' | 'letter';
export type Orientation = 'auto' | 'portrait' | 'landscape';
export type OutputMode = 'merge' | 'separate';

export interface PdfOptions {
  size: PageSize;
  orientation: Orientation;
  /** Lề (mm) khi chọn khổ giấy. */
  marginMm: number;
  output: OutputMode;
}

export const DEFAULTS: PdfOptions = { size: 'fit', orientation: 'auto', marginMm: 10, output: 'merge' };

export function sanitizeOptions(v: unknown): PdfOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<PdfOptions>;
  const m = Number(o.marginMm);
  return {
    size: o.size === 'a4' || o.size === 'a3' || o.size === 'letter' ? o.size : 'fit',
    orientation: o.orientation === 'portrait' || o.orientation === 'landscape' ? o.orientation : 'auto',
    marginMm: Number.isFinite(m) ? Math.min(50, Math.max(0, Math.round(m))) : DEFAULTS.marginMm,
    output: o.output === 'separate' ? 'separate' : 'merge',
  };
}

/** Khổ giấy (điểm PDF, 1 pt = 1/72 inch), chiều dọc. */
export const PAPER: Record<Exclude<PageSize, 'fit'>, [number, number]> = {
  a4: [595.28, 841.89],
  a3: [841.89, 1190.55],
  letter: [612, 792],
};

/** Cạnh trang tối đa mà PDF/jsPDF chấp nhận (200 inch). */
export const MAX_PAGE_PT = 14_400;
export const PX_TO_PT = 0.75; // 1 px CSS = 1/96 inch = 0.75 pt
export const MM_TO_PT = 72 / 25.4;

const UNIT_PX: Record<string, number> = {
  '': 1,
  px: 1,
  pt: 96 / 72,
  pc: 16,
  mm: 96 / 25.4,
  cm: 96 / 2.54,
  q: 96 / 101.6,
  in: 96,
  em: 16,
  rem: 16,
  ex: 8,
};

/** Độ dài SVG (width/height) → px CSS. Không có, phần trăm, âm hoặc sai cú pháp → null. */
export function parseLength(v: string | null | undefined): number | null {
  if (v == null) return null;
  const m = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z]*)\s*$/i.exec(v);
  if (!m) return null;
  const n = Number(m[1]);
  const k = UNIT_PX[(m[2] ?? '').toLowerCase()];
  if (!k || !Number.isFinite(n) || n <= 0) return null;
  return n * k;
}

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function parseViewBox(v: string | null | undefined): ViewBox | null {
  if (!v) return null;
  const parts = v.trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [x, y, w, h] = parts as [number, number, number, number];
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

export interface IntrinsicSize {
  /** px CSS (96 DPI). */
  w: number;
  h: number;
  /** Không xác định được kích thước → dùng mặc định 300 × 150 px như trình duyệt. */
  guessed: boolean;
}

/** Kích thước "thật" của SVG như trình duyệt hiển thị qua thẻ <img>. */
export function intrinsicSize(width: string | null, height: string | null, viewBox: string | null): IntrinsicSize {
  const w = parseLength(width);
  const h = parseLength(height);
  const vb = parseViewBox(viewBox);
  if (w && h) return { w, h, guessed: false };
  if (w && vb) return { w, h: (w * vb.h) / vb.w, guessed: false };
  if (h && vb) return { w: (h * vb.w) / vb.h, h, guessed: false };
  if (vb) return { w: vb.w, h: vb.h, guessed: false };
  return { w: w ?? 300, h: h ?? 150, guessed: true };
}

export interface PageLayout {
  /** Kích thước trang (pt). */
  pageW: number;
  pageH: number;
  /** Vị trí/kích thước vẽ SVG trên trang (pt, gốc góc trên-trái). */
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Bố cục một trang:
 * - fit: trang đúng bằng kích thước SVG (thu nhỏ nếu vượt giới hạn PDF).
 * - khổ giấy: SVG được co/giãn vừa vùng trong lề, giữ tỉ lệ, căn giữa. Hướng "auto" theo tỉ lệ SVG.
 */
export function layoutPage(svgWpx: number, svgHpx: number, o: Pick<PdfOptions, 'size' | 'orientation' | 'marginMm'>): PageLayout {
  const sw = Math.max(1e-3, svgWpx) * PX_TO_PT;
  const sh = Math.max(1e-3, svgHpx) * PX_TO_PT;
  if (o.size === 'fit') {
    const k = Math.min(1, MAX_PAGE_PT / Math.max(sw, sh));
    const w = Math.max(1, sw * k);
    const h = Math.max(1, sh * k);
    return { pageW: w, pageH: h, x: 0, y: 0, w, h };
  }
  const [pw, ph] = PAPER[o.size];
  const landscape = o.orientation === 'landscape' || (o.orientation === 'auto' && sw > sh);
  const pageW = landscape ? ph : pw;
  const pageH = landscape ? pw : ph;
  const m = Math.min(Math.max(0, o.marginMm) * MM_TO_PT, pageW / 2 - 1, pageH / 2 - 1);
  const aw = pageW - 2 * m;
  const ah = pageH - 2 * m;
  const k = Math.min(aw / sw, ah / sh);
  const w = sw * k;
  const h = sh * k;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}

/** "120 × 80 mm" từ px CSS. */
export function sizeMm(wPx: number, hPx: number): { w: number; h: number } {
  return { w: (wPx * 25.4) / 96, h: (hPx * 25.4) / 96 };
}
