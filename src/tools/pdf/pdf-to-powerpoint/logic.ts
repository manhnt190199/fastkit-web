/**
 * PDF sang PowerPoint — phần thuần (test được trong Node): chọn độ phân giải ảnh trang theo số trang
 * (giữ bộ nhớ trình duyệt trong tầm kiểm soát), tính kích thước slide theo trang đầu.
 * Việc ghi .pptx nằm ở src/lib/ooxml/pptx.ts.
 */
import { fitRenderSize } from '@/lib/pdf/render-size';
import { slideSizeEmu } from '@/lib/ooxml/pptx';

export { slideSizeEmu };

/** Chất lượng JPEG cho ảnh slide. */
export const JPEG_QUALITY = 0.85;

/** Số trang từ đó nên cảnh báo file lớn / chậm. */
export const HEAVY_PAGES = 150;

/**
 * Cạnh dài (pixel) của ảnh mỗi slide. File nhiều trang dùng ảnh nhỏ hơn vì mọi ảnh phải nằm trong bộ nhớ
 * cho tới khi đóng gói xong (khoảng 0,2–0,6 MB mỗi trang ở 2000 px).
 */
export function longSideFor(pageCount: number): number {
  if (pageCount <= 60) return 2000;
  if (pageCount <= HEAVY_PAGES) return 1600;
  if (pageCount <= 400) return 1280;
  return 1024;
}

/** Tỉ lệ render trang (point → pixel) để cạnh dài ≈ `longSide`, không vượt giới hạn canvas/pixel. */
export function pageScale(widthPt: number, heightPt: number, longSide: number): number {
  const w = Math.max(1, widthPt);
  const h = Math.max(1, heightPt);
  const scale = longSide / Math.max(w, h);
  return Math.min(scale, fitRenderSize(w, h, scale * 72).scale);
}
