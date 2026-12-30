/** Công cụ nhóm "file" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_FILE: Record<string, Loader> = {
  'extract-archive': () => import('../file/extract-archive/Tool'),
  'create-zip': () => import('../file/create-zip/Tool'),
  'archive-converter': () => import('../file/archive-converter/Tool'),
  'font-converter': () => import('../file/font-converter/Tool'),
};
