/**
 * Hình học trang PDF — hàm thuần, test được trong Node.
 *
 * "Toạ độ hiển thị" (visual): hệ toạ độ của trang ĐÚNG NHƯ người dùng nhìn thấy (đã áp /Rotate),
 * gốc ở góc dưới-trái, đơn vị point. Mọi công cụ đặt chữ/ảnh tính vị trí trong hệ này rồi đổi sang
 * toạ độ thật của PDF (user space) bằng `toUserSpace`, và xoay nội dung thêm `rot` độ để chữ/ảnh đứng thẳng.
 *
 * /Rotate r xoay trang THEO chiều kim đồng hồ khi hiển thị. Vẽ nội dung với rotate = r (ngược chiều kim
 * đồng hồ, quy ước của pdf-lib) tại gốc toUserSpace(u, v) → nhìn thấy đứng thẳng, góc dưới-trái tại (u, v).
 */

export type Rot = 0 | 90 | 180 | 270;

/** Hộp trang (CropBox) trong user space. */
export interface PageBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function normRot(deg: number): Rot {
  if (!Number.isFinite(deg)) return 0;
  const q = Math.round(deg / 90);
  return ((((q % 4) + 4) % 4) * 90) as Rot;
}

/** Kích thước trang khi hiển thị (đã xoay). */
export function visualSize(box: PageBox, rot: number): { w: number; h: number } {
  return normRot(rot) % 180 === 0 ? { w: box.width, h: box.height } : { w: box.height, h: box.width };
}

/** Điểm (u, v) trong toạ độ hiển thị → (x, y) trong user space của PDF. */
export function toUserSpace(box: PageBox, rot: number, u: number, v: number): { x: number; y: number } {
  const W = box.width;
  const H = box.height;
  let x: number;
  let y: number;
  switch (normRot(rot)) {
    case 0:
      x = u;
      y = v;
      break;
    case 90:
      x = W - v;
      y = u;
      break;
    case 180:
      x = W - u;
      y = H - v;
      break;
    case 270:
      x = v;
      y = H - u;
      break;
  }
  return { x: box.x + x, y: box.y + y };
}

/** Xoay vector (x, y) ngược chiều kim đồng hồ `deg` độ. */
export function rotateVec(x: number, y: number, deg: number): { x: number; y: number } {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: x * c - y * s, y: x * s + y * c };
}

/**
 * Hình chữ nhật w×h xoay `deg` độ (ngược chiều kim đồng hồ) quanh gốc → độ dời (dx, dy) để hình sau khi
 * xoay nằm gọn trong góc phần tư dương (góc dưới-trái của khung bao trùng gốc toạ độ).
 */
export function rotatedOffset(w: number, h: number, deg: number): { dx: number; dy: number } {
  const pts = [rotateVec(0, 0, deg), rotateVec(w, 0, deg), rotateVec(0, h, deg), rotateVec(w, h, deg)];
  const minX = Math.min(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y));
  return { dx: clean(-minX), dy: clean(-minY) };
}

/** Bỏ sai số dấu phẩy động rất nhỏ (VD 1e-15 → 0). */
function clean(n: number): number {
  return Math.abs(n) < 1e-9 ? 0 : n;
}

/**
 * Gốc vẽ (góc dưới-trái của chữ trước khi xoay) để một khối w×h xoay `deg` độ có TÂM tại (cx, cy).
 * Dùng cho watermark chữ ở giữa trang / chéo trang / lát gạch.
 */
export function originForCenter(cx: number, cy: number, w: number, h: number, deg: number): { x: number; y: number } {
  const r = rotateVec(w / 2, h / 2, deg);
  return { x: cx - r.x, y: cy - r.y };
}

/** Hình chữ nhật theo tỉ lệ (0..1, gốc góc TRÊN-trái như trên màn hình) → toạ độ hiển thị (point, gốc dưới-trái). */
export function fracToVisual(
  f: { x: number; y: number; w: number; h: number },
  pageW: number,
  pageH: number,
): { u: number; v: number; w: number; h: number } {
  const w = f.w * pageW;
  const h = f.h * pageH;
  return { u: f.x * pageW, v: pageH - f.y * pageH - h, w, h };
}

export const MM_TO_PT = 72 / 25.4;
export const mmToPt = (mm: number) => mm * MM_TO_PT;
export const ptToMm = (pt: number) => pt / MM_TO_PT;

export const clamp = (n: number, min: number, max: number) => (Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min);
