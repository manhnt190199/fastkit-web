/**
 * Logic thuần của công cụ Cắt ảnh thẻ: cỡ ảnh (mm) → pixel ở 300 DPI, đường căn chỉnh khuôn mặt,
 * biến đổi ảnh dưới khung (kéo / zoom / xoay), bố cục trang in nhiều ảnh. Không đụng DOM → test được.
 */

export const DPI = 300;
export const MM_PER_INCH = 25.4;

export type SizeId = '3x4' | '4x6' | '2x3' | '35x45' | '2x2in';

export interface PhotoSize {
  id: SizeId;
  wMm: number;
  hMm: number;
}

export const SIZES: Record<SizeId, PhotoSize> = {
  '3x4': { id: '3x4', wMm: 30, hMm: 40 },
  '4x6': { id: '4x6', wMm: 40, hMm: 60 },
  '2x3': { id: '2x3', wMm: 20, hMm: 30 },
  '35x45': { id: '35x45', wMm: 35, hMm: 45 },
  '2x2in': { id: '2x2in', wMm: 50.8, hMm: 50.8 },
};

/** Thứ tự hiển thị theo ngôn ngữ (bản tiếng Anh ưu tiên cỡ hộ chiếu quốc tế). */
export const SIZE_ORDER: Record<'vi' | 'en', SizeId[]> = {
  vi: ['3x4', '4x6', '2x3', '35x45', '2x2in'],
  en: ['2x2in', '35x45', '3x4', '4x6', '2x3'],
};

export function isSizeId(v: unknown): v is SizeId {
  return typeof v === 'string' && v in SIZES;
}

export const mmToPx = (mm: number, dpi = DPI) => Math.round((mm / MM_PER_INCH) * dpi);

/** Kích thước pixel của ảnh thẻ ở 300 DPI. VD 3×4 cm → 354×472 px. */
export function photoPx(size: PhotoSize, dpi = DPI) {
  return { width: mmToPx(size.wMm, dpi), height: mmToPx(size.hMm, dpi) };
}

/** Tỉ lệ cao/rộng của khung. */
export const aspectOf = (size: PhotoSize) => size.hMm / size.wMm;

// ───────────────────────── Đường căn chỉnh ─────────────────────────

export interface Guide {
  /** Vị trí theo tỉ lệ chiều cao khung, tính từ trên xuống. */
  crown: number;
  chin: number;
  eye: number;
  /** Bán kính ngang của hình bầu dục khuôn mặt, theo tỉ lệ chiều RỘNG khung. */
  faceRx: number;
}

/**
 * Đường hướng dẫn tham khảo (đỉnh đầu, cằm, mắt) theo cỡ ảnh. Chỉ để căn chỉnh tương đối —
 * mỗi nơi nhận hồ sơ có thể quy định khác, người dùng nên kiểm tra yêu cầu cụ thể.
 */
export function guideFor(size: PhotoSize): Guide {
  const [crown, chin] =
    size.id === '2x2in'
      ? [0.12, 0.74]
      : size.id === '35x45'
        ? [0.09, 0.82]
        : size.id === '3x4'
          ? [0.12, 0.72]
          : [0.12, 0.66];
  const head = chin - crown;
  // Mắt nằm khoảng giữa đầu; mặt rộng ~72% chiều cao đầu
  return { crown, chin, eye: crown + head * 0.47, faceRx: (head * 0.36 * size.hMm) / size.wMm };
}

// ───────────────────────── Biến đổi ảnh dưới khung ─────────────────────────

/** Toạ độ tính theo "đơn vị khung": chiều rộng khung = 1, chiều cao = aspect. */
export interface View {
  /** Tâm ảnh trong khung. */
  cx: number;
  cy: number;
  /** Hệ số zoom (1 = ảnh vừa phủ kín khung). */
  zoom: number;
  /** Góc xoay (độ). */
  rot: number;
}

export const ZOOM_MIN = 0.3;
export const ZOOM_MAX = 8;
export const ROT_MAX = 10;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function initialView(aspect: number): View {
  return { cx: 0.5, cy: aspect / 2, zoom: 1, rot: 0 };
}

/** Số đơn vị khung trên mỗi pixel ảnh ở zoom 1 (ảnh vừa phủ kín khung). */
export function coverUnit(imgW: number, imgH: number, aspect: number) {
  return Math.max(1 / imgW, aspect / imgH);
}

/** Giới hạn để ảnh không bị kéo mất khỏi khung. */
export function clampView(v: View, aspect: number): View {
  return {
    cx: clamp(v.cx, -0.5, 1.5),
    cy: clamp(v.cy, -0.5 * aspect, 1.5 * aspect),
    zoom: clamp(v.zoom, ZOOM_MIN, ZOOM_MAX),
    rot: clamp(v.rot, -ROT_MAX, ROT_MAX),
  };
}

/** Kéo ảnh (dx, dy tính theo đơn vị khung). */
export function panView(v: View, dx: number, dy: number, aspect: number): View {
  return clampView({ ...v, cx: v.cx + dx, cy: v.cy + dy }, aspect);
}

/** Zoom quanh điểm (fx, fy) của khung (mặc định tâm khung) — điểm đó đứng yên. */
export function zoomView(v: View, factor: number, aspect: number, fx = 0.5, fy = aspect / 2): View {
  const zoom = clamp(v.zoom * factor, ZOOM_MIN, ZOOM_MAX);
  const k = zoom / v.zoom;
  return clampView({ ...v, zoom, cx: fx + (v.cx - fx) * k, cy: fy + (v.cy - fy) * k }, aspect);
}

/** Thông số vẽ lên canvas rộng `canvasW` px: translate(tx, ty) → rotate(rad) → drawImage(-dw/2, -dh/2, dw, dh). */
export function drawParams(v: View, imgW: number, imgH: number, aspect: number, canvasW: number) {
  const u = coverUnit(imgW, imgH, aspect) * v.zoom * canvasW;
  const dw = imgW * u;
  const dh = imgH * u;
  return {
    tx: v.cx * canvasW,
    ty: v.cy * canvasW,
    rad: (v.rot * Math.PI) / 180,
    dx: -dw / 2,
    dy: -dh / 2,
    dw,
    dh,
  };
}

/** Ảnh có phủ kín khung không (không lộ nền trắng ở góc nào). */
export function coversFrame(v: View, imgW: number, imgH: number, aspect: number): boolean {
  const u = coverUnit(imgW, imgH, aspect) * v.zoom;
  const rad = (-v.rot * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const eps = 1e-9;
  for (const [px, py] of [
    [0, 0],
    [1, 0],
    [0, aspect],
    [1, aspect],
  ] as const) {
    const x = px - v.cx;
    const y = py - v.cy;
    // Xoay ngược về hệ toạ độ ảnh rồi đổi ra pixel ảnh
    const ix = (x * cos - y * sin) / u;
    const iy = (x * sin + y * cos) / u;
    if (Math.abs(ix) > imgW / 2 + eps || Math.abs(iy) > imgH / 2 + eps) return false;
  }
  return true;
}

// ───────────────────────── Trang in ─────────────────────────

export interface Sheet {
  id: '4x6in' | 'a4';
  wMm: number;
  hMm: number;
}

export const SHEET_10x15: Sheet = { id: '4x6in', wMm: 101.6, hMm: 152.4 };
export const SHEET_A4: Sheet = { id: 'a4', wMm: 210, hMm: 297 };

export interface Cell {
  /** Vị trí, kích thước (mm) — dùng cho PDF. */
  xMm: number;
  yMm: number;
  /** Vị trí (px ở DPI đã chọn) — dùng cho ảnh JPG. */
  x: number;
  y: number;
}

export interface SheetLayout {
  /** Khổ giấy sau khi chọn hướng (mm). */
  wMm: number;
  hMm: number;
  /** Kích thước trang (px). */
  width: number;
  height: number;
  /** Kích thước mỗi ảnh (px) — bằng đúng photoPx. */
  photoW: number;
  photoH: number;
  cols: number;
  rows: number;
  count: number;
  landscape: boolean;
  cells: Cell[];
}

export interface LayoutOptions {
  dpi?: number;
  /** Lề ngoài tối thiểu (mm). */
  marginMm?: number;
  /** Khoảng cách giữa các ảnh (mm) — chỗ để cắt. */
  gapMm?: number;
}

const fitCount = (avail: number, item: number, gap: number) =>
  Math.max(0, Math.floor((avail + gap) / (item + gap)));

/**
 * Xếp tối đa số ảnh vừa khổ giấy. Thử cả giấy dọc và ngang, chọn cách được nhiều ảnh hơn
 * (bằng nhau → giấy dọc). Lưới được căn giữa trang.
 */
export function layoutSheet(sheet: Sheet, photo: PhotoSize, opts: LayoutOptions = {}): SheetLayout {
  const dpi = opts.dpi ?? DPI;
  const margin = opts.marginMm ?? 3;
  const gap = opts.gapMm ?? 2;
  const tryLayout = (wMm: number, hMm: number, landscape: boolean) => {
    const cols = fitCount(wMm - 2 * margin, photo.wMm, gap);
    const rows = fitCount(hMm - 2 * margin, photo.hMm, gap);
    return { wMm, hMm, cols, rows, landscape };
  };
  const portrait = tryLayout(sheet.wMm, sheet.hMm, false);
  const land = tryLayout(sheet.hMm, sheet.wMm, true);
  const best = land.cols * land.rows > portrait.cols * portrait.rows ? land : portrait;

  const gridW = best.cols * photo.wMm + Math.max(0, best.cols - 1) * gap;
  const gridH = best.rows * photo.hMm + Math.max(0, best.rows - 1) * gap;
  const ox = (best.wMm - gridW) / 2;
  const oy = (best.hMm - gridH) / 2;
  const cells: Cell[] = [];
  for (let r = 0; r < best.rows; r++) {
    for (let c = 0; c < best.cols; c++) {
      const xMm = ox + c * (photo.wMm + gap);
      const yMm = oy + r * (photo.hMm + gap);
      cells.push({ xMm, yMm, x: mmToPx(xMm, dpi), y: mmToPx(yMm, dpi) });
    }
  }
  const p = photoPx(photo, dpi);
  return {
    wMm: best.wMm,
    hMm: best.hMm,
    width: mmToPx(best.wMm, dpi),
    height: mmToPx(best.hMm, dpi),
    photoW: p.width,
    photoH: p.height,
    cols: best.cols,
    rows: best.rows,
    count: cells.length,
    landscape: best.landscape,
    cells,
  };
}

/** mm → point PDF (1 inch = 72 pt). */
export const mmToPt = (mm: number) => (mm / MM_PER_INCH) * 72;
