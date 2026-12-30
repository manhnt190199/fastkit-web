/** Chèn watermark PDF — tính vị trí (hàm thuần, đơn vị point, toạ độ hiển thị gốc dưới-trái). */

/** Góc chéo trang (từ góc dưới-trái lên góc trên-phải), độ. */
export function diagonalAngle(pageW: number, pageH: number): number {
  return (Math.atan2(pageH, pageW) * 180) / Math.PI;
}

/**
 * Tâm các ô watermark lát gạch phủ kín trang. Khoảng cách giữa các ô theo kích thước khối chữ/ảnh
 * (đã tính góc xoay: dùng khung bao). Hàng lẻ lệch nửa ô cho đều mắt. Giới hạn số ô để file không phình to.
 */
export function tileCenters(
  pageW: number,
  pageH: number,
  w: number,
  h: number,
  angleDeg: number,
  maxTiles = 120,
): { x: number; y: number }[] {
  const a = (angleDeg * Math.PI) / 180;
  const bw = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
  const bh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
  let stepX = Math.max(bw * 1.35, 36);
  let stepY = Math.max(bh * 1.8, 36);
  // Quá nhiều ô (chữ rất nhỏ) → giãn đều
  const est = (pageW / stepX + 2) * (pageH / stepY + 2);
  if (est > maxTiles) {
    const k = Math.sqrt(est / maxTiles);
    stepX *= k;
    stepY *= k;
  }
  const out: { x: number; y: number }[] = [];
  let row = 0;
  for (let y = stepY / 2; y < pageH + stepY / 2; y += stepY, row++) {
    const shift = row % 2 ? stepX / 2 : 0;
    for (let x = stepX / 2 - shift; x < pageW + stepX / 2; x += stepX) {
      if (out.length >= maxTiles) return out;
      out.push({ x, y });
    }
  }
  return out;
}

export const OPACITY_MIN = 0.05;
export const OPACITY_MAX = 1;
