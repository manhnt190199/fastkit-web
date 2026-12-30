/**
 * Main thread: giải mã ảnh (đúng hướng EXIF, kiểm tra megapixel) rồi thu nhỏ nếu vượt giới hạn vẽ đường,
 * lấy mảng điểm ảnh RGBA để chuyển sang Worker. Dùng chung cho Ảnh → SVG và Ảnh → DXF.
 */
import type { CheckedFile } from '@/lib/security/validate-files';
import { decodeImage } from '@/lib/image/decode';
import { ctx2d, makeCanvas, release } from '@/lib/image-kit/canvas';
import { traceSize } from './logic';

export interface PreparedImage {
  /** RGBA w×h (giữ ở main thread; mỗi lần vẽ đường gửi một bản sao sang Worker). */
  pixels: Uint8ClampedArray;
  w: number;
  h: number;
  origW: number;
  origH: number;
  scaled: boolean;
}

export async function prepareImage(cf: CheckedFile, maxPixels: number): Promise<PreparedImage> {
  const bmp = await decodeImage(cf.file, cf.kind);
  try {
    const { w, h, scaled } = traceSize(bmp.width, bmp.height, maxPixels);
    const c = makeCanvas(w, h);
    try {
      const ctx = ctx2d(c, { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h).data;
      return { pixels, w, h, origW: bmp.width, origH: bmp.height, scaled };
    } finally {
      release(c);
    }
  } finally {
    bmp.close();
  }
}

/** Bản sao ArrayBuffer để chuyển (transfer) sang Worker mà không mất dữ liệu gốc. */
export function copyBuffer(px: Uint8ClampedArray): ArrayBuffer {
  const out = new Uint8ClampedArray(px.length);
  out.set(px);
  return out.buffer;
}
