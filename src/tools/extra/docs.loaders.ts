/** Công cụ nhóm "docs" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_DOCS: Record<string, Loader> = {
  'epub-to-pdf': () => import('../pdf/epub-to-pdf/Tool'),
  'pdf-to-epub': () => import('../pdf/pdf-to-epub/Tool'),
  'word-to-image': () => import('../pdf/word-to-image/Tool'),
  'powerpoint-to-image': () => import('../pdf/powerpoint-to-image/Tool'),
  'epub-to-txt': () => import('../text/epub-to-txt/Tool'),
};
