/**
 * Logic thuần cho Word → PDF (chế độ nhanh): quyết định cách đưa một "trang" HTML (do docx-preview dựng) vào trang PDF,
 * và cắt ảnh chụp quá dài thành nhiều trang tại các hàng trắng (giữa hai dòng chữ) để không cắt ngang chữ.
 */

/** Ngưỡng coi một điểm ảnh là "trắng" (0..255, cả R, G, B). */
export const WHITE_THRESHOLD = 245;

/**
 * Đánh dấu hàng trắng trong một dải RGBA (rows hàng, rộng width px) vào out[offset + y].
 * Lấy mẫu mỗi `step` điểm ảnh theo chiều ngang cho nhanh (chữ dù mảnh vẫn rộng hơn vài px).
 */
export function markBlankRows(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  rows: number,
  out: Uint8Array,
  offset = 0,
  step = 2,
  threshold = WHITE_THRESHOLD,
): void {
  for (let y = 0; y < rows; y++) {
    let blank = 1;
    const base = y * width * 4;
    for (let x = 0; x < width; x += step) {
      const i = base + x * 4;
      if (rgba[i]! < threshold || rgba[i + 1]! < threshold || rgba[i + 2]! < threshold) {
        blank = 0;
        break;
      }
    }
    out[offset + y] = blank;
  }
}

/**
 * Chọn vị trí cắt cho ảnh cao `total` px thành các đoạn ≤ pageH px.
 * Mỗi lần cắt: tìm hàng trắng gần đáy đoạn nhất, nhưng không lên cao hơn minFill × pageH (tránh trang quá trống);
 * ưu tiên điểm giữa của một dải trắng. Không có hàng trắng → cắt đúng tại pageH.
 * Trả về danh sách vị trí cắt (tăng dần, không gồm 0 và total).
 */
export function findPageCuts(
  blank: ArrayLike<number>,
  total: number,
  pageH: number,
  minFill = 0.6,
): number[] {
  const cuts: number[] = [];
  const ph = Math.max(1, Math.floor(pageH));
  let start = 0;
  while (total - start > ph) {
    const ideal = start + ph;
    const floor = start + Math.max(1, Math.floor(ph * minFill));
    let cut = -1;
    for (let y = ideal; y >= floor; y--) {
      if (blank[y]) {
        // Đi lên hết dải trắng để cắt ở giữa dải (khoảng cách đều hai bên chữ).
        let top = y;
        while (top - 1 >= floor && blank[top - 1]) top--;
        cut = Math.round((top + y) / 2);
        // Nếu dải trắng chạm ngay đáy đoạn thì cắt ở đáy để trang đầy hơn.
        if (y === ideal) cut = ideal;
        break;
      }
    }
    if (cut <= start) cut = ideal;
    cuts.push(cut);
    start = cut;
  }
  return cuts;
}

/** Cách xử lý một trang HTML cao contentH so với trang giấy pageH (cùng đơn vị). */
export type FitPlan = 'exact' | 'shrink' | 'split';

/**
 * - exact: vừa trang (sai lệch ≤ 2%).
 * - shrink: dư không quá `shrinkLimit` (mặc định 12%) → thu nhỏ đều cả trang cho vừa (chữ nhỏ đi rất ít).
 * - split: dài hơn nhiều → chia thành nhiều trang.
 */
export function planFit(contentH: number, pageH: number, shrinkLimit = 0.12): FitPlan {
  if (pageH <= 0 || contentH <= pageH * 1.02) return 'exact';
  if (contentH <= pageH * (1 + shrinkLimit)) return 'shrink';
  return 'split';
}

/**
 * Vị trí ảnh khi thu nhỏ cho vừa trang w×h (pt): ảnh gốc tỉ lệ imgW:imgH, canh giữa theo chiều ngang, sát trên.
 */
export function shrinkBox(
  pageW: number,
  pageH: number,
  imgW: number,
  imgH: number,
): { x: number; top: number; w: number; h: number } {
  const s = Math.min(pageW / imgW, pageH / imgH);
  const w = imgW * s;
  const h = imgH * s;
  return { x: (pageW - w) / 2, top: 0, w, h };
}

/**
 * Chia các khối nội dung (đã đo: top/bottom tính từ đầu vùng nội dung, px) thành các trang có chiều cao tối đa `limit`.
 * Trả về chỉ số khối bắt đầu mỗi trang mới (không gồm 0). Khối cao hơn cả trang đứng riêng một trang.
 * Dùng để dàn lại trang khi docx-preview dồn nhiều trang Word vào một khối (file không lưu vị trí ngắt trang).
 */
export function paginateBlocks(blocks: { top: number; bottom: number }[], limit: number): number[] {
  const starts: number[] = [];
  if (limit <= 0) return starts;
  let pageTop = blocks[0]?.top ?? 0;
  for (let i = 1; i < blocks.length; i++) {
    const b = blocks[i]!;
    if (b.bottom - pageTop > limit) {
      starts.push(i);
      pageTop = b.top;
    }
  }
  return starts;
}
