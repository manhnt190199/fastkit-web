/** Logic thuần của Ảnh → PDF: tính khổ trang và vị trí ảnh (đơn vị point, 72 pt = 1 inch). */
import type { ImagePlacement } from '@/lib/pdf/tasks';

export type PageSize = 'a4' | 'letter' | 'fit';
export type Orientation = 'auto' | 'portrait' | 'landscape';
export type Margin = 'none' | 'small' | 'medium';

export interface LayoutOptions {
  size: PageSize;
  orientation: Orientation;
  margin: Margin;
}

/** Khổ giấy dọc (rộng × cao). */
export const PAGE_SIZES: Record<Exclude<PageSize, 'fit'>, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/** Lề: nhỏ ≈ 6 mm, vừa ≈ 12,7 mm. */
export const MARGINS: Record<Margin, number> = { none: 0, small: 18, medium: 36 };

/** Ảnh "vừa khít": 1 px = 0,75 pt (96 DPI) — kích thước hiển thị giống trên màn hình. */
export const PX_TO_PT = 0.75;
/** Giới hạn cạnh trang của chuẩn PDF (200 inch). */
export const MAX_PAGE_PT = 14_400;

export function computePlacement(imgW: number, imgH: number, opts: LayoutOptions): ImagePlacement {
  const w0 = Math.max(1, imgW);
  const h0 = Math.max(1, imgH);
  const m = MARGINS[opts.margin];

  if (opts.size === 'fit') {
    // Trang ôm sát ảnh (+ lề), thu nhỏ nếu vượt giới hạn cạnh trang PDF
    let w = w0 * PX_TO_PT;
    let h = h0 * PX_TO_PT;
    const k = Math.min(1, (MAX_PAGE_PT - 2 * m) / Math.max(w, h));
    w *= k;
    h *= k;
    return { pageW: w + 2 * m, pageH: h + 2 * m, x: m, y: m, w, h };
  }

  const [a, b] = PAGE_SIZES[opts.size];
  const landscape = opts.orientation === 'landscape' || (opts.orientation === 'auto' && w0 > h0);
  const pageW = landscape ? b : a;
  const pageH = landscape ? a : b;
  const boxW = pageW - 2 * m;
  const boxH = pageH - 2 * m;
  // Co giãn để ảnh vừa khung (giữ tỉ lệ), căn giữa
  const k = Math.min(boxW / w0, boxH / h0);
  const w = w0 * k;
  const h = h0 * k;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}
