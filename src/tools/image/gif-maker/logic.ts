/**
 * Tạo GIF động: tuỳ chọn, bố cục khung hình và bộ mã hoá (thư viện gifenc, chạy trong Worker).
 * Hàm thuần — test được trong Node.
 */
import { GIFEncoder, applyPalette, quantize } from 'gifenc';

export interface GifOptions {
  /** Cạnh dài của GIF (px). */
  size: number;
  /** Tỉ lệ khung: theo ảnh đầu tiên hoặc vuông. */
  aspect: 'first' | 'square';
  fit: 'contain' | 'cover';
  bgColor: string;
  /** Thời gian mỗi khung (ms). */
  delay: number;
  /** 0 = lặp mãi; n = phát n lần. */
  loops: number;
}

export const SIZES = [240, 320, 480, 640, 800];

export const DEFAULTS: GifOptions = { size: 480, aspect: 'first', fit: 'contain', bgColor: '#ffffff', delay: 500, loops: 0 };

export function sanitize(v: unknown): GifOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<GifOptions>;
  return {
    size: SIZES.includes(o.size as number) ? (o.size as number) : DEFAULTS.size,
    aspect: o.aspect === 'square' ? 'square' : 'first',
    fit: o.fit === 'cover' ? 'cover' : 'contain',
    bgColor: typeof o.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(o.bgColor) ? o.bgColor : DEFAULTS.bgColor,
    delay: clampDelay(Number(o.delay) || DEFAULTS.delay),
    loops: Number.isInteger(o.loops) && (o.loops as number) >= 0 && (o.loops as number) <= 100 ? (o.loops as number) : 0,
  };
}

/** GIF lưu thời gian theo 1/100 giây; nhiều trình duyệt coi < 20 ms là 100 ms → giới hạn 20..10000 ms, bội số 10. */
export function clampDelay(ms: number): number {
  return Math.min(10_000, Math.max(20, Math.round(ms / 10) * 10));
}

/** Số lần phát → giá trị `repeat` của gifenc (0 = mãi mãi, -1 = một lần, n = lặp thêm n lần). */
export function repeatFor(loops: number): number {
  if (loops <= 0) return 0;
  if (loops === 1) return -1;
  return loops - 1;
}

/** Kích thước GIF từ cạnh dài và tỉ lệ ảnh đầu tiên. */
export function gifSize(o: Pick<GifOptions, 'size' | 'aspect'>, firstW: number, firstH: number) {
  if (o.aspect === 'square' || !firstW || !firstH) return { w: o.size, h: o.size };
  const k = o.size / Math.max(firstW, firstH);
  return { w: Math.max(1, Math.round(firstW * k)), h: Math.max(1, Math.round(firstH * k)) };
}

/** Vị trí vẽ ảnh nguồn sw×sh vào khung dw×dh: contain (đủ ảnh, có viền nền) hoặc cover (lấp đầy, cắt giữa). */
export function placeFrame(sw: number, sh: number, dw: number, dh: number, fit: 'contain' | 'cover') {
  const k = fit === 'contain' ? Math.min(dw / sw, dh / sh) : Math.max(dw / sw, dh / sh);
  const w = sw * k;
  const h = sh * k;
  return { x: (dw - w) / 2, y: (dh - h) / 2, w, h };
}

/** Mã hoá các khung RGBA (cùng kích thước) thành GIF. Mỗi khung có bảng màu riêng 256 màu. */
export function encodeGif(
  frames: Uint8Array[],
  w: number,
  h: number,
  delay: number,
  loops: number,
  onProgress?: (v: number) => void,
): Uint8Array {
  const gif = GIFEncoder();
  const repeat = repeatFor(loops);
  frames.forEach((rgba, i) => {
    const palette = quantize(rgba, 256);
    const index = applyPalette(rgba, palette);
    gif.writeFrame(index, w, h, { palette, delay: clampDelay(delay), repeat });
    onProgress?.((i + 1) / frames.length);
  });
  gif.finish();
  return gif.bytes();
}
