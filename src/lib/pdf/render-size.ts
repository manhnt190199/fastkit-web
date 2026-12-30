/**
 * Tính tỉ lệ render trang PDF ra ảnh sao cho canvas không vượt giới hạn (cạnh dài, tổng số pixel).
 * Hàm thuần — test được trong Node.
 */
import { LIMITS } from '@/config/limits';

export interface RenderSize {
  /** Hệ số nhân với kích thước trang (đơn vị point, 72/inch). */
  scale: number;
  width: number;
  height: number;
  /** DPI thực tế sau khi hạ (nếu phải hạ). */
  dpi: number;
  reduced: boolean;
}

export function fitRenderSize(
  widthPt: number,
  heightPt: number,
  dpi: number,
  maxSide: number = LIMITS.maxCanvasSide,
  maxPixels: number = LIMITS.maxImagePixels,
): RenderSize {
  const w0 = Math.max(1, widthPt);
  const h0 = Math.max(1, heightPt);
  let scale = dpi / 72;
  let reduced = false;
  const longest = Math.max(w0, h0) * scale;
  if (longest > maxSide) {
    scale = maxSide / Math.max(w0, h0);
    reduced = true;
  }
  if (w0 * h0 * scale * scale > maxPixels) {
    scale = Math.sqrt(maxPixels / (w0 * h0));
    reduced = true;
  }
  // Làm tròn xuống để không vượt giới hạn vì sai số dấu phẩy động
  let width = Math.max(1, Math.floor(w0 * scale));
  let height = Math.max(1, Math.floor(h0 * scale));
  while (width * height > maxPixels || Math.max(width, height) > maxSide) {
    scale *= 0.99;
    width = Math.max(1, Math.floor(w0 * scale));
    height = Math.max(1, Math.floor(h0 * scale));
  }
  return { scale, width, height, dpi: Math.round(scale * 72), reduced };
}
