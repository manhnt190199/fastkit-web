/**
 * Làm mờ / che vùng nhạy cảm. Hiệu ứng được "đóng dấu" thẳng vào điểm ảnh rồi lưu lại thành ảnh mới,
 * nên nội dung gốc trong vùng che không còn trong file.
 * - Đen: tô kín.
 * - Khảm: ô vuông lớn (≥ 1/8 cạnh ngắn của vùng).
 * - Làm mờ: khảm trước rồi mới làm mờ mạnh — chỉ làm mờ nhẹ có thể bị khôi phục một phần, khảm trước thì không.
 */
import { boxBlur, pixelate, type Px } from '@/lib/image-kit/pixels';

export type Mode = 'blur' | 'pixelate' | 'black';

export interface Region {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  mode: Mode;
}

export const MIN_SIZE = 4;

/** Hình chữ nhật từ hai điểm kéo (bất kể hướng kéo), giữ trong ảnh. */
export function rectFromDrag(x0: number, y0: number, x1: number, y1: number, W: number, H: number) {
  const cx = (v: number) => Math.min(W, Math.max(0, v));
  const cy = (v: number) => Math.min(H, Math.max(0, v));
  const ax = Math.round(cx(Math.min(x0, x1)));
  const ay = Math.round(cy(Math.min(y0, y1)));
  const bx = Math.round(cx(Math.max(x0, x1)));
  const by = Math.round(cy(Math.max(y0, y1)));
  return { x: ax, y: ay, w: bx - ax, h: by - ay };
}

/** Giữ vùng trong ảnh, kích thước tối thiểu MIN_SIZE. */
export function clampRegion<T extends { x: number; y: number; w: number; h: number }>(r: T, W: number, H: number): T {
  const w = Math.round(Math.min(W, Math.max(MIN_SIZE, r.w)));
  const h = Math.round(Math.min(H, Math.max(MIN_SIZE, r.h)));
  return { ...r, w, h, x: Math.round(Math.min(W - w, Math.max(0, r.x))), y: Math.round(Math.min(H - h, Math.max(0, r.y))) };
}

/** Độ mạnh 1..10 → kích thước ô khảm (px), tương đối theo cạnh ngắn của vùng. Tối thiểu 1/8 cạnh ngắn. */
export function blockSize(w: number, h: number, strength: number): number {
  const s = Math.min(w, h);
  const k = Math.max(1, Math.min(10, strength));
  return Math.max(4, Math.round(s * (0.125 + 0.0375 * (k - 1))));
}

/** Bán kính làm mờ (px) cho vùng w×h — luôn lớn để không đọc lại được chữ/số. */
export function blurRadiusFor(w: number, h: number, strength: number): number {
  return Math.max(6, Math.round(blockSize(w, h, strength) * 0.75));
}

/** Áp hiệu ứng lên dữ liệu RGBA của đúng vùng che (w×h). */
export function applyEffect(data: Px, w: number, h: number, mode: Mode, strength: number): void {
  if (mode === 'black') {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 255;
    }
    return;
  }
  const block = blockSize(w, h, strength);
  if (mode === 'pixelate') {
    pixelate(data, w, h, block);
    return;
  }
  pixelate(data, w, h, Math.max(2, Math.round(block / 2)));
  boxBlur(data, w, h, blurRadiusFor(w, h, strength));
}

/** Đổi toạ độ vùng giữa hai tỉ lệ (ảnh gốc ↔ ảnh xem trước). */
export function scaleRect<T extends { x: number; y: number; w: number; h: number }>(r: T, k: number) {
  const x = Math.floor(r.x * k);
  const y = Math.floor(r.y * k);
  return { x, y, w: Math.max(1, Math.ceil((r.x + r.w) * k) - x), h: Math.max(1, Math.ceil((r.y + r.h) * k) - y) };
}
