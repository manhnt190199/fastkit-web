/**
 * Decode / encode ảnh dùng chung cho các công cụ ảnh, ảnh thẻ, ảnh → PDF.
 * - Kiểm tra số pixel SAU decode (lớp phòng thủ thứ 2, sau validateFiles đọc header).
 * - HEIC: dùng trình duyệt nếu hỗ trợ (Safari), không thì tải thư viện heic-to (bản /csp, không eval) khi cần.
 * - SVG: chỉ nạp qua <img> (script trong SVG KHÔNG chạy trong ngữ cảnh <img>), không chèn vào DOM.
 */
import { LIMITS } from '@/config/limits';
import type { FileKind } from '@/tools/registry';

export class ImageError extends Error {
  constructor(
    public code: 'decode' | 'tooManyPixels' | 'memory',
    message: string = code,
  ) {
    super(message);
  }
}

function checkPixels(w: number, h: number) {
  if (w * h > LIMITS.maxImagePixels) throw new ImageError('tooManyPixels');
}

function loadViaImg(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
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

/** Decode thành ImageBitmap (đã xoay đúng theo EXIF Orientation). Chỉ gọi ở main thread. */
export async function decodeImage(file: Blob, kind: FileKind): Promise<ImageBitmap> {
  try {
    if (kind === 'svg') {
      const img = await loadViaImg(file);
      // SVG không có kích thước nội tại → mặc định 1024
      const w = img.naturalWidth || 1024;
      const h = img.naturalHeight || 1024;
      checkPixels(w, h);
      return await createImageBitmap(img, { resizeWidth: w, resizeHeight: h });
    }
    if (kind === 'heic') {
      try {
        const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        checkPixels(bmp.width, bmp.height);
        return bmp;
      } catch (e) {
        if (e instanceof ImageError) throw e;
        const { heicTo } = await import('heic-to/csp');
        const bmp = await heicTo({ blob: file, type: 'bitmap', options: { imageOrientation: 'from-image' } });
        checkPixels(bmp.width, bmp.height);
        return bmp;
      }
    }
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      checkPixels(bmp.width, bmp.height);
      return bmp;
    } catch (e) {
      if (e instanceof ImageError) throw e;
      // Dự phòng: một số trình duyệt decode được qua <img> nhưng không qua createImageBitmap(Blob)
      const img = await loadViaImg(file);
      checkPixels(img.naturalWidth, img.naturalHeight);
      return await createImageBitmap(img);
    }
  } catch (e) {
    if (e instanceof ImageError) throw e;
    if (e instanceof RangeError) throw new ImageError('memory');
    throw new ImageError('decode', String(e));
  }
}

export type OutputType = 'image/jpeg' | 'image/png' | 'image/webp';

export function createCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (w > LIMITS.maxCanvasSide || h > LIMITS.maxCanvasSide) throw new ImageError('tooManyPixels');
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function get2d(c: HTMLCanvasElement | OffscreenCanvas) {
  const ctx = c.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw new ImageError('memory');
  return ctx;
}

/** Xuất canvas ra Blob. Lưu ý: JPEG không có kênh alpha → người gọi phải tô nền trước (drawToCanvas(..., background)). */
export async function canvasToBlob(
  c: HTMLCanvasElement | OffscreenCanvas,
  type: OutputType,
  quality?: number,
): Promise<Blob> {
  if ('convertToBlob' in c) return c.convertToBlob({ type, quality });
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new ImageError('memory'))), type, quality),
  );
}

/** Vẽ bitmap lên canvas mới (có thể đổi kích thước); `background` dùng cho JPEG. */
export function drawToCanvas(
  src: CanvasImageSource & { width: number; height: number },
  w = src.width,
  h = src.height,
  background?: string,
) {
  const c = createCanvas(w, h);
  const ctx = get2d(c);
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

/** Trình duyệt có xuất được định dạng này không (Safari cũ không xuất WebP). */
export async function canEncode(type: OutputType): Promise<boolean> {
  try {
    const c = createCanvas(2, 2);
    const b = await canvasToBlob(c, type, 0.8);
    return b.type === type;
  } catch {
    return false;
  }
}

export const EXT_FOR: Record<OutputType, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
