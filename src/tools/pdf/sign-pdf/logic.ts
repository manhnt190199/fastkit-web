/** Ký tên PDF — hàm thuần. */

/**
 * Vị trí ban đầu của ảnh chữ ký khi bấm vào trang tại (fx, fy) (tỉ lệ 0..1): rộng `widthFrac` chiều rộng trang,
 * cao theo tỉ lệ ảnh (tính theo point vì trang không vuông), tâm tại điểm bấm, kẹp trong trang.
 */
export function initialPlacement(
  fx: number,
  fy: number,
  imgW: number,
  imgH: number,
  pageW: number,
  pageH: number,
  widthFrac = 0.25,
): { x: number; y: number; w: number; h: number } {
  let w = Math.min(1, Math.max(0.02, widthFrac));
  let h = (w * pageW * (imgH / Math.max(1, imgW))) / pageH;
  if (h > 0.5) {
    w *= 0.5 / h;
    h = 0.5;
  }
  const x = Math.min(1 - w, Math.max(0, fx - w / 2));
  const y = Math.min(1 - h, Math.max(0, fy - h / 2));
  return { x, y, w, h };
}

/** Điểm giữa hai điểm — dùng làm điểm cuối đường cong bậc hai khi vẽ nét mượt. */
export const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Ánh xạ chỉ số chữ ký đang dùng → danh sách ảnh gửi sang worker (bỏ chữ ký không dùng, giữ thứ tự). */
export function compactImages(used: number[]): { order: number[]; map: Map<number, number> } {
  const order = [...new Set(used)].sort((a, b) => a - b);
  return { order, map: new Map(order.map((v, i) => [v, i])) };
}
