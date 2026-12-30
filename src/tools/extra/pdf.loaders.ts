/** Công cụ nhóm "pdf" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_PDF: Record<string, Loader> = {
  'watermark-pdf': () => import('../pdf/watermark-pdf/Tool'),
  'page-numbers-pdf': () => import('../pdf/page-numbers-pdf/Tool'),
  'delete-pages-pdf': () => import('../pdf/delete-pages-pdf/Tool'),
  'pdf-to-text': () => import('../pdf/pdf-to-text/Tool'),
  'protect-pdf': () => import('../pdf/protect-pdf/Tool'),
  'unlock-pdf': () => import('../pdf/unlock-pdf/Tool'),
  'sign-pdf': () => import('../pdf/sign-pdf/Tool'),
  'add-text-pdf': () => import('../pdf/add-text-pdf/Tool'),
  'pdf-metadata': () => import('../pdf/pdf-metadata/Tool'),
  'n-up-pdf': () => import('../pdf/n-up-pdf/Tool'),
  'resize-pdf': () => import('../pdf/resize-pdf/Tool'),
  'pdf-page-counter': () => import('../pdf/pdf-page-counter/Tool'),
  'odd-even-pdf': () => import('../pdf/odd-even-pdf/Tool'),
  'redact-pdf': () => import('../pdf/redact-pdf/Tool'),
  'pdf-to-word': () => import('../pdf/pdf-to-word/Tool'),
  'pdf-to-powerpoint': () => import('../pdf/pdf-to-powerpoint/Tool'),
  'pdf-to-excel': () => import('../pdf/pdf-to-excel/Tool'),
  'word-to-pdf': () => import('../pdf/word-to-pdf/Tool'),
  'powerpoint-to-pdf': () => import('../pdf/powerpoint-to-pdf/Tool'),
  'excel-to-pdf': () => import('../pdf/excel-to-pdf/Tool'),
  'edit-pdf': () => import('../pdf/edit-pdf/Tool'),
};
