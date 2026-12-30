/**
 * Hình học khung cắt (đơn vị: pixel của ảnh). Hàm thuần, không đụng DOM → test được.
 * Quy ước: khung luôn nằm trong ảnh, kích thước ≥ min, giữ đúng tỉ lệ (nếu có) khi kéo góc/cạnh.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

export const RATIOS: { id: string; value: number | null }[] = [
  { id: 'free', value: null },
  { id: '1:1', value: 1 },
  { id: '4:3', value: 4 / 3 },
  { id: '3:4', value: 3 / 4 },
  { id: '16:9', value: 16 / 9 },
  { id: '9:16', value: 9 / 16 },
  { id: '3:2', value: 3 / 2 },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Kích thước tối thiểu của khung (không lớn hơn ảnh). */
export const minSize = (W: number, H: number) => Math.max(1, Math.min(16, W, H));

/** Làm tròn về pixel nguyên, rồi ép khung nằm trong ảnh. */
export function clampRect(r: Rect, W: number, H: number, min = minSize(W, H)): Rect {
  const w = clamp(Math.round(r.w), Math.min(min, W), W);
  const h = clamp(Math.round(r.h), Math.min(min, H), H);
  const x = clamp(Math.round(r.x), 0, W - w);
  const y = clamp(Math.round(r.y), 0, H - h);
  return { x, y, w, h };
}

/** Khung lớn nhất có tỉ lệ `ratio`, nằm giữa vùng (bx, by, bw, bh). */
function largestIn(bx: number, by: number, bw: number, bh: number, ratio: number): Rect {
  let w = bw;
  let h = w / ratio;
  if (h > bh) {
    h = bh;
    w = h * ratio;
  }
  return { x: bx + (bw - w) / 2, y: by + (bh - h) / 2, w, h };
}

/** Khung ban đầu: toàn ảnh (tự do) hoặc khung lớn nhất đúng tỉ lệ, đặt giữa ảnh. */
export function initialRect(W: number, H: number, ratio: number | null): Rect {
  if (!ratio) return { x: 0, y: 0, w: W, h: H };
  return clampRect(largestIn(0, 0, W, H, ratio), W, H);
}

/** Đổi tỉ lệ: khung lớn nhất đúng tỉ lệ nằm trong khung hiện tại (giữ tâm). Quá nhỏ → dùng khung ban đầu. */
export function fitRatio(r: Rect, ratio: number | null, W: number, H: number): Rect {
  if (!ratio) return clampRect(r, W, H);
  const out = largestIn(r.x, r.y, r.w, r.h, ratio);
  const min = minSize(W, H);
  if (out.w < min * 2 || out.h < min * 2) return initialRect(W, H, ratio);
  return clampRect(out, W, H);
}

/** Di chuyển khung, không cho ra ngoài ảnh. */
export function moveRect(r: Rect, dx: number, dy: number, W: number, H: number): Rect {
  return {
    x: clamp(Math.round(r.x + dx), 0, W - r.w),
    y: clamp(Math.round(r.y + dy), 0, H - r.h),
    w: r.w,
    h: r.h,
  };
}

/**
 * Kéo tay nắm `handle` một đoạn (dx, dy) tính từ khung lúc bắt đầu kéo (`start`).
 * Có tỉ lệ: kéo góc → giữ góc đối diện cố định; kéo cạnh → giữ cạnh đối diện + tâm theo chiều kia.
 */
export function resizeRect(
  start: Rect,
  handle: Handle,
  dx: number,
  dy: number,
  ratio: number | null,
  W: number,
  H: number,
  min = minSize(W, H),
): Rect {
  const hasE = handle.includes('e');
  const hasW = handle.includes('w');
  const hasN = handle.includes('n');
  const hasS = handle.includes('s');
  const x2 = start.x + start.w;
  const y2 = start.y + start.h;

  if (!ratio) {
    let left = start.x;
    let right = x2;
    let top = start.y;
    let bottom = y2;
    if (hasE) right = clamp(x2 + dx, left + min, W);
    if (hasW) left = clamp(start.x + dx, 0, right - min);
    if (hasS) bottom = clamp(y2 + dy, top + min, H);
    if (hasN) top = clamp(start.y + dy, 0, bottom - min);
    return clampRect({ x: left, y: top, w: right - left, h: bottom - top }, W, H, min);
  }

  const minW = Math.max(min, min * ratio);
  const corner = (hasE || hasW) && (hasN || hasS);
  if (corner) {
    // Góc cố định (đối diện tay nắm)
    const ax = hasE ? start.x : x2;
    const ay = hasS ? start.y : y2;
    const wx = hasE ? start.w + dx : start.w - dx;
    const hy = hasS ? start.h + dy : start.h - dy;
    // Theo trục người dùng kéo nhiều hơn (so sánh theo cùng đơn vị chiều rộng)
    let w = Math.abs(wx - start.w) >= Math.abs(hy * ratio - start.w) ? wx : hy * ratio;
    const availW = hasE ? W - ax : ax;
    const availH = hasS ? H - ay : ay;
    w = clamp(w, Math.min(minW, availW, availH * ratio), Math.min(availW, availH * ratio));
    const h = w / ratio;
    return clampRect({ x: hasE ? ax : ax - w, y: hasS ? ay : ay - h, w, h }, W, H, 1);
  }

  if (hasE || hasW) {
    const cy = start.y + start.h / 2;
    const ax = hasE ? start.x : x2;
    const availW = hasE ? W - ax : ax;
    const maxH = 2 * Math.min(cy, H - cy);
    let w = hasE ? start.w + dx : start.w - dx;
    w = clamp(w, Math.min(minW, availW, maxH * ratio), Math.min(availW, maxH * ratio));
    const h = w / ratio;
    return clampRect({ x: hasE ? ax : ax - w, y: cy - h / 2, w, h }, W, H, 1);
  }

  const cx = start.x + start.w / 2;
  const ay = hasS ? start.y : y2;
  const availH = hasS ? H - ay : ay;
  const maxW = 2 * Math.min(cx, W - cx);
  let h = hasS ? start.h + dy : start.h - dy;
  h = clamp(h, Math.min(minW / ratio, availH, maxW / ratio), Math.min(availH, maxW / ratio));
  const w = h * ratio;
  return clampRect({ x: cx - w / 2, y: hasS ? ay : ay - h, w, h }, W, H, 1);
}

/** Đổi kích thước bằng bàn phím (giữ góc trên-trái). Có tỉ lệ: đổi một chiều, chiều kia theo tỉ lệ. */
export function resizeBy(r: Rect, dw: number, dh: number, ratio: number | null, W: number, H: number): Rect {
  const min = minSize(W, H);
  if (!ratio) {
    return clampRect(
      { x: r.x, y: r.y, w: clamp(r.w + dw, min, W - r.x), h: clamp(r.h + dh, min, H - r.y) },
      W,
      H,
      min,
    );
  }
  let w = dw !== 0 ? r.w + dw : (r.h + dh) * ratio;
  const maxW = Math.min(W - r.x, (H - r.y) * ratio);
  w = clamp(w, Math.min(Math.max(min, min * ratio), maxW), maxW);
  return clampRect({ x: r.x, y: r.y, w, h: w / ratio }, W, H, 1);
}

export type RectField = 'x' | 'y' | 'w' | 'h';

/** Nhập số trực tiếp vào ô X/Y/Rộng/Cao. */
export function setRectField(
  r: Rect,
  field: RectField,
  value: number,
  ratio: number | null,
  W: number,
  H: number,
): Rect {
  if (!Number.isFinite(value)) return r;
  const min = minSize(W, H);
  if (field === 'x' || field === 'y') return clampRect({ ...r, [field]: value }, W, H, min);
  let w = r.w;
  let h = r.h;
  if (field === 'w') {
    w = clamp(value, min, W);
    if (ratio) {
      h = w / ratio;
      if (h > H) {
        h = H;
        w = h * ratio;
      }
    }
  } else {
    h = clamp(value, min, H);
    if (ratio) {
      w = h * ratio;
      if (w > W) {
        w = W;
        h = w / ratio;
      }
    }
  }
  // Giữ vị trí nếu được, nếu không thì dịch vào trong ảnh
  return clampRect({ x: Math.min(r.x, W - w), y: Math.min(r.y, H - h), w, h }, W, H, 1);
}

/** Toạ độ khung sau khi xoay ảnh 90° (dir = 1: theo chiều kim đồng hồ, -1: ngược). Ảnh W×H → H×W. */
export function rotateRect(r: Rect, W: number, H: number, dir: 1 | -1): Rect {
  if (dir === 1) return { x: H - (r.y + r.h), y: r.x, w: r.h, h: r.w };
  return { x: r.y, y: W - (r.x + r.w), w: r.h, h: r.w };
}

/** Toạ độ khung sau khi lật ảnh ngang/dọc. */
export function flipRect(r: Rect, W: number, H: number, axis: 'h' | 'v'): Rect {
  return axis === 'h' ? { ...r, x: W - r.x - r.w } : { ...r, y: H - r.y - r.h };
}

/** Bước di chuyển bằng phím mũi tên: ~1% cạnh dài ảnh. */
export const keyStep = (W: number, H: number) => Math.max(1, Math.round(Math.max(W, H) / 100));
