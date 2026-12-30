/**
 * Ảnh người dùng (watermark, chữ ký) → PNG để nhúng vào PDF. Giải mã bằng createImageBitmap (tự xoay theo EXIF),
 * thu nhỏ nếu quá lớn, tuỳ chọn xoá nền trắng và cắt sát phần có nét.
 */
import { alphaBounds, removeLightBackground } from './image-logic';

export interface PngImage {
  bytes: ArrayBuffer;
  width: number;
  height: number;
  /** Object URL để xem trước (người gọi chịu trách nhiệm revoke). */
  url: string;
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'));
}

export async function canvasToPng(canvas: HTMLCanvasElement): Promise<PngImage> {
  const blob = await toBlob(canvas);
  return { bytes: await blob.arrayBuffer(), width: canvas.width, height: canvas.height, url: URL.createObjectURL(blob) };
}

/** Cắt canvas sát phần có nét (alpha > 0), chừa `pad` px. null nếu trống. */
export function trimCanvas(src: HTMLCanvasElement, pad = 4): HTMLCanvasElement | null {
  const ctx = src.getContext('2d');
  if (!ctx) return null;
  const data = ctx.getImageData(0, 0, src.width, src.height).data;
  const b = alphaBounds(data, src.width, src.height);
  if (!b) return null;
  const x = Math.max(0, b.x - pad);
  const y = Math.max(0, b.y - pad);
  const w = Math.min(src.width - x, b.w + pad * 2);
  const h = Math.min(src.height - y, b.h + pad * 2);
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d')!.drawImage(src, x, y, w, h, 0, 0, w, h);
  return out;
}

/**
 * Đọc file ảnh → PNG. `maxSide`: cạnh dài tối đa (px). `whiteThreshold` (0..255): có thì xoá nền sáng rồi cắt sát.
 */
export async function imageFileToPng(file: Blob, opts: { maxSide?: number; whiteThreshold?: number } = {}): Promise<PngImage> {
  const bmp = await createImageBitmap(file);
  try {
    const max = opts.maxSide ?? 2400;
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width * k));
    canvas.height = Math.max(1, Math.round(bmp.height * k));
    const ctx = canvas.getContext('2d', { willReadFrequently: opts.whiteThreshold != null });
    if (!ctx) throw new Error('canvas');
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    if (opts.whiteThreshold != null) {
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      removeLightBackground(img.data, opts.whiteThreshold);
      ctx.putImageData(img, 0, 0);
      const trimmed = trimCanvas(canvas);
      if (trimmed) return canvasToPng(trimmed);
    }
    return canvasToPng(canvas);
  } finally {
    bmp.close();
  }
}
