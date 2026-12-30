/** SVG → ảnh raster: quy đổi lựa chọn kích thước (chiều rộng, hệ số, DPI) thành hệ số phóng. Hàm thuần, có test. */
import { SVG_FALLBACK_SIZE, svgRasterSize } from '@/lib/image/svg';

export type SizeMode = 'width' | 'scale' | 'dpi';

/** Hệ số phóng so với kích thước khai báo của SVG (1 đơn vị CSS = 1 px ở 96 DPI). */
export function scaleFor(mode: SizeMode, value: number, naturalW: number): number {
  const w0 = naturalW > 0 ? naturalW : SVG_FALLBACK_SIZE;
  const v = Number.isFinite(value) && value > 0 ? value : 1;
  if (mode === 'width') return v / w0;
  if (mode === 'dpi') return v / 96;
  return v;
}

/** Kích thước đầu ra (đã giới hạn theo canvas/megapixel). */
export function outputSize(mode: SizeMode, value: number, naturalW: number, naturalH: number) {
  return svgRasterSize(naturalW, naturalH, scaleFor(mode, value, naturalW));
}

export const SCALES = [1, 2, 3, 4, 8];
export const DPIS = [72, 96, 150, 300, 600];
