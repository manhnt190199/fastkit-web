/** Chia ảnh thành lưới hàng × cột. Hàm thuần, có test. */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Tile extends Rect {
  row: number;
  col: number;
}

export const PRESETS: { id: string; cols: number; rows: number }[] = [
  { id: '3x1', cols: 3, rows: 1 },
  { id: '3x2', cols: 3, rows: 2 },
  { id: '3x3', cols: 3, rows: 3 },
  { id: '2x2', cols: 2, rows: 2 },
  { id: '2x1', cols: 2, rows: 1 },
  { id: '1x2', cols: 1, rows: 2 },
];

export const MAX_SPLIT = 10;

/**
 * Vùng cắt ở giữa ảnh để mỗi ô là hình vuông (tỉ lệ cols : rows). Ảnh đã đúng tỉ lệ → giữ nguyên.
 */
export function squareTilesCrop(W: number, H: number, rows: number, cols: number): Rect {
  const target = cols / rows;
  if (Math.abs(W / H - target) < 1e-6) return { x: 0, y: 0, w: W, h: H };
  if (W / H > target) {
    const w = Math.round(H * target);
    return { x: Math.floor((W - w) / 2), y: 0, w, h: H };
  }
  const h = Math.round(W / target);
  return { x: 0, y: Math.floor((H - h) / 2), w: W, h };
}

/** Chia vùng `area` thành rows × cols ô; phần dư pixel chia đều (các ô liền khít, không chồng nhau). */
export function tileRects(area: Rect, rows: number, cols: number): Tile[] {
  const r = Math.max(1, Math.min(MAX_SPLIT, Math.round(rows)));
  const c = Math.max(1, Math.min(MAX_SPLIT, Math.round(cols)));
  const xs = Array.from({ length: c + 1 }, (_, i) => area.x + Math.round((area.w * i) / c));
  const ys = Array.from({ length: r + 1 }, (_, i) => area.y + Math.round((area.h * i) / r));
  const out: Tile[] = [];
  for (let row = 0; row < r; row++)
    for (let col = 0; col < c; col++)
      out.push({ row: row + 1, col: col + 1, x: xs[col]!, y: ys[row]!, w: xs[col + 1]! - xs[col]!, h: ys[row + 1]! - ys[row]! });
  return out;
}

/** Tên file theo vị trí: "anh_hang-1_cot-2.jpg". Số được đệm 0 khi ≥ 10 để sắp xếp đúng. */
export function tileName(base: string, t: Tile, rows: number, cols: number, ext: string, words = { row: 'r', col: 'c' }): string {
  const pr = String(t.row).padStart(String(rows).length, '0');
  const pc = String(t.col).padStart(String(cols).length, '0');
  return `${base}_${words.row}${pr}_${words.col}${pc}.${ext}`;
}
