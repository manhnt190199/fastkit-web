/** Xử lý điểm ảnh RGBA (hàm thuần, test được trong Node): xoá nền trắng, tìm khung bao phần có nét. */

/**
 * Biến nền sáng thành trong suốt: điểm có độ sáng ≥ `threshold` (0..255) → alpha 0; vùng chuyển tiếp
 * (threshold-40 .. threshold) giảm alpha dần để nét không bị răng cưa. Sửa trực tiếp `data`.
 */
export function removeLightBackground(data: Uint8ClampedArray | Uint8Array, threshold: number): void {
  const hi = Math.max(1, Math.min(255, threshold));
  const lo = Math.max(0, hi - 40);
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!;
    if (lum >= hi) data[i + 3] = 0;
    else if (lum > lo) data[i + 3] = Math.round((data[i + 3]! * (hi - lum)) / (hi - lo));
  }
}

/** Khung bao các điểm có alpha > `minAlpha`. null nếu ảnh trống hoàn toàn. */
export function alphaBounds(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  minAlpha = 8,
): { x: number; y: number; w: number; h: number } | null {
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      if (data[row + x * 4 + 3]! > minAlpha) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Chuẩn hoá hình chữ nhật kéo bằng chuột (2 điểm bất kỳ, tỉ lệ 0..1) và kẹp trong trang. */
export function rectFromPoints(ax: number, ay: number, bx: number, by: number): { x: number; y: number; w: number; h: number } {
  const c = (n: number) => Math.min(1, Math.max(0, n));
  const x0 = c(Math.min(ax, bx));
  const y0 = c(Math.min(ay, by));
  return { x: x0, y: y0, w: c(Math.max(ax, bx)) - x0, h: c(Math.max(ay, by)) - y0 };
}
