/** Che thông tin PDF — hàm thuần. */

export interface FracRect {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const DPIS = [150, 200, 300] as const;

/** Các trang có ô che (tăng dần, không trùng). */
export function redactedPages(rects: FracRect[]): number[] {
  return [...new Set(rects.map((r) => r.page))].sort((a, b) => a - b);
}

/**
 * Ô che (tỉ lệ 0..1) → pixel trên ảnh W×H, làm tròn RA NGOÀI (floor đầu, ceil cuối) và nới thêm `pad` px
 * để không sót viền chữ do làm tròn. Kẹp trong ảnh.
 */
export function rectToPixels(r: { x: number; y: number; w: number; h: number }, W: number, H: number, pad = 1) {
  const x0 = Math.max(0, Math.floor(r.x * W) - pad);
  const y0 = Math.max(0, Math.floor(r.y * H) - pad);
  const x1 = Math.min(W, Math.ceil((r.x + r.w) * W) + pad);
  const y1 = Math.min(H, Math.ceil((r.y + r.h) * H) + pad);
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}
