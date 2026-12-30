/** Công cụ nhóm "vector" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_VECTOR: Record<string, Loader> = {
  'image-to-svg': () => import('../image/image-to-svg/Tool'),
  'image-to-dxf': () => import('../image/image-to-dxf/Tool'),
  'svg-to-pdf': () => import('../image/svg-to-pdf/Tool'),
};
