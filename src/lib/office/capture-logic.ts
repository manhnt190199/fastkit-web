/**
 * Hàm thuần cho bước "chụp" trang HTML thành ảnh (chế độ nhanh Word/PowerPoint): chọn tỉ lệ chụp an toàn bộ nhớ,
 * đổi đơn vị CSS sang point (pt) của PDF.
 */

/** Giới hạn điểm ảnh của MỘT canvas chụp: Safari iOS từ chối canvas > 16,7 triệu điểm ảnh. */
export const MAX_CAPTURE_PIXELS = 16_000_000;
/** Cạnh dài tối đa của canvas (Safari/Chrome giới hạn khoảng 16k–32k). */
export const MAX_CAPTURE_SIDE = 16_384;

/**
 * Tỉ lệ chụp cho phần tử w×h (px CSS): mong muốn `want` (VD 2 = nét như màn hình Retina),
 * hạ xuống nếu vượt giới hạn điểm ảnh/cạnh. Không nhỏ hơn 0,25.
 */
export function captureScale(
  wPx: number,
  hPx: number,
  want = 2,
  maxPixels = MAX_CAPTURE_PIXELS,
  maxSide = MAX_CAPTURE_SIDE,
): number {
  const w = Math.max(1, wPx);
  const h = Math.max(1, hPx);
  const s = Math.min(want, Math.sqrt(maxPixels / (w * h)), maxSide / Math.max(w, h));
  return Math.max(0.25, Math.floor(s * 100) / 100);
}

/** 1 px CSS = 0,75 pt (96 px = 72 pt = 1 inch). */
export const PX_TO_PT = 0.75;

/** Độ dài CSS ("595.3pt", "21cm", "8.5in", "794px", "210mm") → pt. Không đọc được → null. */
export function cssLengthToPt(v: string | null | undefined): number | null {
  if (!v) return null;
  const m = /^\s*(-?\d*\.?\d+(?:e[+-]?\d+)?)\s*(pt|px|in|cm|mm|pc)?\s*$/i.exec(v);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;
  switch ((m[2] ?? 'px').toLowerCase()) {
    case 'pt':
      return n;
    case 'in':
      return n * 72;
    case 'cm':
      return (n * 72) / 2.54;
    case 'mm':
      return (n * 72) / 25.4;
    case 'pc':
      return n * 12;
    default:
      return n * PX_TO_PT;
  }
}

/** EMU (đơn vị của OOXML) → pt: 12 700 EMU = 1 pt. */
export const emuToPt = (emu: number) => emu / 12_700;
