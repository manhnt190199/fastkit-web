/** Cắt ảnh tròn/vuông cho ảnh đại diện: khung vuông trong ảnh gốc, kéo + phóng to. Hàm thuần, có test. */

export interface Square {
  /** Góc trên trái và cạnh khung (px ảnh gốc). */
  x: number;
  y: number;
  s: number;
}

export type Shape = 'circle' | 'rounded' | 'square';
export const MAX_ZOOM = 10;
export const SIZES = [128, 256, 400, 512, 800, 1024] as const;

/** Khung lớn nhất, ở giữa ảnh. */
export function initialSquare(W: number, H: number): Square {
  const s = Math.min(W, H);
  return { x: (W - s) / 2, y: (H - s) / 2, s };
}

/** Giữ khung trong ảnh, cạnh trong [min(W,H)/MAX_ZOOM, min(W,H)]. */
export function clampSquare(q: Square, W: number, H: number): Square {
  const max = Math.min(W, H);
  const s = Math.min(max, Math.max(max / MAX_ZOOM, q.s));
  return {
    s,
    x: Math.min(W - s, Math.max(0, q.x)),
    y: Math.min(H - s, Math.max(0, q.y)),
  };
}

export const zoomOf = (q: Square, W: number, H: number) => Math.min(W, H) / q.s;

/** Đặt mức phóng (1..MAX_ZOOM), giữ nguyên điểm neo (mặc định tâm khung). */
export function setZoom(q: Square, W: number, H: number, zoom: number, ax = 0.5, ay = 0.5): Square {
  const z = Math.min(MAX_ZOOM, Math.max(1, zoom));
  const s = Math.min(W, H) / z;
  const px = q.x + q.s * ax;
  const py = q.y + q.s * ay;
  return clampSquare({ s, x: px - s * ax, y: py - s * ay }, W, H);
}

/** Kéo ảnh: di chuyển ngón tay sang phải → khung đi sang trái (giống kéo ảnh trong khung). */
export function pan(q: Square, dxView: number, dyView: number, viewSize: number, W: number, H: number): Square {
  const k = q.s / viewSize;
  return clampSquare({ ...q, x: q.x - dxView * k, y: q.y - dyView * k }, W, H);
}

/** Kích thước đầu ra: số px cố định hoặc 'original' = đúng số điểm ảnh của khung (tối đa 4096). */
export function outputSize(choice: number | 'original', q: Square): number {
  if (choice === 'original') return Math.max(1, Math.min(4096, Math.round(q.s)));
  return choice;
}

/** Bán kính bo góc cho hình 'rounded' (tỉ lệ cạnh). */
export const ROUNDED_RATIO = 0.18;
