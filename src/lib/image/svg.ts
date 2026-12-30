/**
 * Nạp ảnh SVG AN TOÀN để chuyển sang ảnh raster.
 *
 * Vì sao an toàn: SVG là văn bản XML và có thể chứa <script>, onload=…, <foreignObject>. Nếu chèn SVG vào DOM
 * (innerHTML, <object>, <iframe>, DOMParser + appendChild) thì script có thể chạy. Ở đây ta KHÔNG đọc nội dung
 * SVG thành văn bản, KHÔNG phân tích, KHÔNG chèn vào trang: file chỉ được nạp qua phần tử <img> từ một object URL.
 * Theo chuẩn HTML, ảnh nạp qua <img> được hiển thị ở "secure animated mode": script không chạy, không tải tài
 * nguyên ngoài. Sau đó ảnh được vẽ lên canvas (thành pixel) — từ đây chỉ còn là ảnh bitmap.
 */
import type { FileKind } from '@/tools/registry';
import { LIMITS } from '@/config/limits';
import { ImageError } from './decode';

/** Cách nạp ảnh theo loại file — hàm thuần, có test: SVG luôn đi qua <img>, không bao giờ vào DOM. */
export type LoadStrategy = 'img-element' | 'heic-decoder' | 'bitmap';

export function loadStrategy(kind: FileKind): LoadStrategy {
  if (kind === 'svg') return 'img-element';
  if (kind === 'heic') return 'heic-decoder';
  return 'bitmap';
}

/** Kích thước mặc định khi SVG không khai báo width/height (giống decodeImage). */
export const SVG_FALLBACK_SIZE = 1024;

/** Kích thước raster của SVG theo hệ số phóng (giới hạn theo canvas + số pixel tối đa). */
export function svgRasterSize(naturalW: number, naturalH: number, scale: number) {
  const w0 = naturalW > 0 ? naturalW : SVG_FALLBACK_SIZE;
  const h0 = naturalH > 0 ? naturalH : SVG_FALLBACK_SIZE;
  let w = Math.round(w0 * scale);
  let h = Math.round(h0 * scale);
  const k = Math.min(1, LIMITS.maxCanvasSide / Math.max(w, h), Math.sqrt(LIMITS.maxImagePixels / (w * h)));
  if (k < 1) {
    w = Math.floor(w * k);
    h = Math.floor(h * k);
  }
  return { width: Math.max(1, w), height: Math.max(1, h), limited: k < 1 };
}

/** Nạp SVG qua <img> (script KHÔNG chạy trong ngữ cảnh này). Object URL luôn được thu hồi. */
function loadImg(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ImageError('decode'));
    };
    img.src = url;
  });
}

/**
 * Raster hoá SVG ở kích thước gốc × scale. Vẽ trực tiếp ảnh vector lên canvas ở kích thước đích
 * (nét vẫn sắc khi phóng to, khác với phóng một bitmap nhỏ).
 */
export async function rasterizeSvg(file: Blob, scale: number): Promise<ImageBitmap> {
  const img = await loadImg(file);
  const { width, height } = svgRasterSize(img.naturalWidth, img.naturalHeight, scale);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) throw new ImageError('memory');
  ctx.drawImage(img, 0, 0, width, height);
  try {
    return await createImageBitmap(c);
  } finally {
    c.width = 0;
    c.height = 0;
  }
}
