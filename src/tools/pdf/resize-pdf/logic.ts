/** Đổi khổ giấy PDF — tính kích thước đích và phép biến đổi nội dung (hàm thuần, đơn vị point). */
import type { ResizeOpts } from '@/lib/pdf-kit/tasks';
import { mmToPt } from '@/lib/pdf-kit/geometry';
import { paperById } from '@/lib/pdf-kit/paper';

export const RESIZE_PAPERS = ['a3', 'a4', 'a5', 'b5', 'letter', 'legal'] as const;
export const CUSTOM_MIN_MM = 20;
export const CUSTOM_MAX_MM = 2000;

/**
 * Kích thước trang đích (point, theo chiều hiển thị) cho một trang có kích thước hiển thị vw×vh.
 * Hướng 'auto' giữ hướng dọc/ngang của trang gốc. null nếu khổ tuỳ chọn không hợp lệ.
 */
export function targetSize(opts: ResizeOpts, vw: number, vh: number): { width: number; height: number } | null {
  let a: number;
  let b: number;
  if (opts.paper === 'custom') {
    const w = Number(opts.customW);
    const h = Number(opts.customH);
    if (!(w >= CUSTOM_MIN_MM && w <= CUSTOM_MAX_MM && h >= CUSTOM_MIN_MM && h <= CUSTOM_MAX_MM)) return null;
    // Khổ tuỳ chọn: 'auto' giữ đúng rộng × cao người dùng nhập
    if (opts.orientation === 'auto') return { width: mmToPt(w), height: mmToPt(h) };
    a = Math.min(w, h);
    b = Math.max(w, h);
  } else {
    const p = paperById(opts.paper);
    if (!p) return null;
    a = p.w;
    b = p.h;
  }
  const landscape = opts.orientation === 'landscape' || (opts.orientation === 'auto' && vw > vh);
  return landscape ? { width: mmToPt(b), height: mmToPt(a) } : { width: mmToPt(a), height: mmToPt(b) };
}

/**
 * Tỉ lệ và độ dời để đặt nội dung w×h vào trang W×H (cùng chiều hiển thị):
 * 'fit' → thu/phóng vừa vùng trong lề, căn giữa; 'center' → giữ nguyên cỡ, căn giữa (có thể bị cắt nếu lớn hơn).
 */
export function placeContent(
  w: number,
  h: number,
  W: number,
  H: number,
  marginPt: number,
  mode: ResizeOpts['mode'],
): { scale: number; ox: number; oy: number } {
  const m = Math.max(0, Math.min(marginPt, W / 2 - 1, H / 2 - 1));
  const scale = mode === 'fit' ? Math.min((W - 2 * m) / w, (H - 2 * m) / h) : 1;
  return { scale, ox: (W - w * scale) / 2, oy: (H - h * scale) / 2 };
}
