/** Kiểu dữ liệu trao đổi giữa giao diện và worker PDF (src/lib/pdf/worker.ts). Chỉ chứa type. */
import type { CompressLevel, CompressStats } from './compress';

/** Vị trí ảnh trên trang (đơn vị point, gốc toạ độ góc dưới-trái như PDF). */
export interface ImagePlacement {
  pageW: number;
  pageH: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ImagePageInput {
  bytes: ArrayBuffer;
  format: 'jpeg' | 'png';
  place: ImagePlacement;
}

export type PdfTask =
  | { op: 'merge'; files: ArrayBuffer[] }
  | { op: 'split'; file: ArrayBuffer; groups: number[][] }
  | { op: 'rotate'; file: ArrayBuffer; rotations: number[] }
  | { op: 'reorder'; file: ArrayBuffer; order: number[] }
  | { op: 'compress'; file: ArrayBuffer; level: CompressLevel }
  | { op: 'images'; pages: ImagePageInput[]; title?: string };

export interface PdfResult {
  pdfs: ArrayBuffer[];
  /** Tổng số trang của (các) file kết quả. */
  pages: number;
  compress?: CompressStats;
}
