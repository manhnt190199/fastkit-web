/**
 * Tiện ích canvas cho nhóm công cụ ảnh mới (chạy ở main thread).
 * - DOM canvas (không dùng OffscreenCanvas) khi cần vẽ chữ: font Nunito của trang chắc chắn dùng được.
 * - Giải phóng canvas sớm (width = height = 0) để điện thoại không hết bộ nhớ.
 */
import { LIMITS } from '@/config/limits';
import { ImageError, canEncode, type OutputType } from '@/lib/image/decode';
import { keepFormatType } from '@/lib/image/plan';
import type { FileKind } from '@/tools/registry';

export type Canvas2D = HTMLCanvasElement;

/** Tạo DOM canvas w×h (kiểm tra giới hạn kích thước/pixel). */
export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const W = Math.max(1, Math.round(w));
  const H = Math.max(1, Math.round(h));
  if (W > LIMITS.maxCanvasSide || H > LIMITS.maxCanvasSide || W * H > LIMITS.maxImagePixels * 1.5)
    throw new ImageError('tooManyPixels');
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
}

export function ctx2d(c: HTMLCanvasElement, opts?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D {
  const ctx = c.getContext('2d', opts);
  if (!ctx) throw new ImageError('memory');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

export function release(c: HTMLCanvasElement | OffscreenCanvas | null | undefined): void {
  if (!c) return;
  c.width = 0;
  c.height = 0;
}

export function toBlob(c: HTMLCanvasElement, type: OutputType, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(new ImageError('memory'))),
      type,
      type === 'image/png' ? undefined : quality,
    ),
  );
}

/** Canvas → ImageBitmap rồi giải phóng canvas. */
export async function canvasToBitmap(c: HTMLCanvasElement): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(c);
  } finally {
    release(c);
  }
}

/** Định dạng đầu ra người dùng chọn. */
export type OutFmt = 'keep' | 'png' | 'jpeg' | 'webp';

export const MIME_FOR: Record<Exclude<OutFmt, 'keep'>, OutputType> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

/** Quy đổi lựa chọn định dạng → MIME thực tế (WebP không xuất được → JPG/PNG). */
export function resolveType(fmt: OutFmt, kind: FileKind, webpOk: boolean, needAlpha = false): OutputType {
  if (fmt === 'keep') {
    const t = keepFormatType(kind, webpOk);
    return needAlpha && t === 'image/jpeg' ? 'image/png' : t;
  }
  if (fmt === 'webp' && !webpOk) return needAlpha ? 'image/png' : 'image/jpeg';
  return MIME_FOR[fmt];
}

export { canEncode };

/**
 * Thu nhỏ bitmap để xem trước nhanh (cạnh dài ≤ maxEdge). Trả bitmap mới; không đóng bitmap gốc.
 */
export async function downscale(src: ImageBitmap, maxEdge: number): Promise<ImageBitmap> {
  const long = Math.max(src.width, src.height);
  if (long <= maxEdge) return createImageBitmap(src);
  const k = maxEdge / long;
  const w = Math.max(1, Math.round(src.width * k));
  const h = Math.max(1, Math.round(src.height * k));
  try {
    return await createImageBitmap(src, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
  } catch {
    const c = makeCanvas(w, h);
    ctx2d(c).drawImage(src, 0, 0, w, h);
    return canvasToBitmap(c);
  }
}

/**
 * Nạp font Nunito (đủ dấu tiếng Việt) trước khi vẽ chữ lên canvas. Font của trang dùng unicode-range,
 * nên truyền kèm chữ mẫu để trình duyệt tải đúng các phần (Latin + tiếng Việt).
 */
export async function ensureFonts(sample = 'AaĂăÂâĐđÊêÔôƠơƯư ếệộờữỹ'): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`400 32px Nunito`, sample),
      document.fonts.load(`700 32px Nunito`, sample),
    ]);
  } catch {
    /* dùng font dự phòng của hệ thống */
  }
}

export const FONT_STACK = `Nunito, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;

/**
 * Vẽ ảnh thu nhỏ mạnh (VD 2000 px → 16 px) mà không bị răng cưa: giảm dần từng nửa qua canvas tạm.
 */
export function drawDownscaled(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource & { width: number; height: number },
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  let cur: CanvasImageSource & { width: number; height: number } = src;
  const temps: HTMLCanvasElement[] = [];
  try {
    while (cur.width >= w * 2 * 1.0001 && cur.height >= h * 2 * 1.0001) {
      const c = makeCanvas(Math.max(1, Math.round(cur.width / 2)), Math.max(1, Math.round(cur.height / 2)));
      ctx2d(c).drawImage(cur, 0, 0, c.width, c.height);
      temps.push(c);
      cur = c;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, x, y, w, h);
  } finally {
    temps.forEach(release);
  }
}
