/**
 * Kiểu dữ liệu trao đổi giữa giao diện và worker PDF của bộ công cụ mở rộng (src/lib/pdf-kit/worker.ts).
 * Chỉ chứa type. Mọi toạ độ đặt nội dung dùng tỉ lệ 0..1 của trang KHI HIỂN THỊ (gốc góc trên-trái),
 * worker tự đổi sang toạ độ PDF (kể cả trang có /Rotate). Riêng op 'edit' (Sửa PDF) dùng point, xem EditObj.
 */
import type { EditObj } from '@/tools/pdf/edit-pdf/logic';

/** Bộ font tiếng Việt (Nunito TTF, tải cùng origin ở /fonts/pdf/). */
export interface FontBytes {
  regular?: ArrayBuffer;
  bold?: ArrayBuffer;
}

export interface WatermarkOpts {
  kind: 'text' | 'image';
  text: string;
  fontSize: number;
  bold: boolean;
  color: string;
  /** Chiều rộng ảnh = tỉ lệ so với chiều rộng trang (0.05..1). */
  imageScale: number;
  layout: 'center' | 'diagonal' | 'tiled';
  opacity: number;
  /** Góc xoay (độ, ngược chiều kim đồng hồ) cho center/tiled; diagonal tự tính theo tỉ lệ trang. */
  rotation: number;
}

export interface PageNumberOpts {
  position: 'tl' | 'tc' | 'tr' | 'bl' | 'bc' | 'br';
  format: 'n' | 'page-n' | 'n-of' | 'page-n-of';
  /** Chữ "Trang"/"Page" theo ngôn ngữ giao diện. */
  word: string;
  start: number;
  fontSize: number;
  marginMm: number;
  color: string;
}

export interface StampText {
  page: number;
  /** Góc trên-trái khối chữ, tỉ lệ 0..1 của trang hiển thị. */
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  bold: boolean;
}

export interface StampImage {
  page: number;
  /** Chỉ số ảnh trong `images`. */
  img: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HeaderFooter {
  header: string;
  footer: string;
  align: 'left' | 'center' | 'right';
  size: number;
  color: string;
  marginMm: number;
  /** Ngày đã định dạng sẵn theo ngôn ngữ (thay cho {date}). */
  date: string;
}

export interface Permissions {
  print: boolean;
  copy: boolean;
  modify: boolean;
}

export interface PdfMeta {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  /** ISO 8601 hoặc '' */
  created: string;
  modified: string;
}

export interface NupOpts {
  perSheet: 2 | 4 | 6 | 8 | 9;
  paper: string;
  orientation: 'auto' | 'portrait' | 'landscape';
  order: 'row' | 'column';
  marginMm: number;
  gapMm: number;
  border: boolean;
}

export interface ResizeOpts {
  /** id khổ giấy (src/lib/pdf-kit/paper.ts) hoặc 'custom'. */
  paper: string;
  customW: number;
  customH: number;
  orientation: 'auto' | 'portrait' | 'landscape';
  mode: 'fit' | 'center';
  marginMm: number;
}

export interface RasterPage {
  /** Vị trí trang (0..n-1) trong file gốc sẽ được thay bằng ảnh. */
  index: number;
  bytes: ArrayBuffer;
  format: 'jpeg' | 'png';
  /** Kích thước trang hiển thị (point). */
  width: number;
  height: number;
}

export type KitTask =
  | { op: 'watermark'; file: ArrayBuffer; pages: number[]; opts: WatermarkOpts; fonts: FontBytes; image?: ArrayBuffer }
  | { op: 'pageNumbers'; file: ArrayBuffer; pages: number[]; skip: number; opts: PageNumberOpts; fonts: FontBytes }
  | { op: 'protect'; file: ArrayBuffer; user: string; owner: string; perms: Permissions; algorithm: 'AES-256' | 'AES-128' }
  | { op: 'probe'; file: ArrayBuffer }
  | { op: 'unlock'; file: ArrayBuffer; password: string }
  | {
      op: 'stamp';
      file: ArrayBuffer;
      fonts: FontBytes;
      images: ArrayBuffer[];
      texts: StampText[];
      imgs: StampImage[];
      hf?: HeaderFooter;
      hfPages?: number[];
    }
  | { op: 'metaRead'; file: ArrayBuffer }
  | { op: 'metaWrite'; file: ArrayBuffer; meta: PdfMeta; strip: boolean }
  | { op: 'nup'; file: ArrayBuffer; opts: NupOpts }
  | { op: 'resize'; file: ArrayBuffer; opts: ResizeOpts }
  | { op: 'interleave'; front: ArrayBuffer; back: ArrayBuffer; reverseBack: boolean }
  | { op: 'raster'; file: ArrayBuffer; pages: RasterPage[] }
  /** Sửa PDF: vẽ chữ/ảnh/hình/nét vẽ (toạ độ point của trang hiển thị, gốc trên-trái — xem edit-pdf/logic.ts). */
  | { op: 'edit'; file: ArrayBuffer; fonts: FontBytes; images: ArrayBuffer[]; objects: EditObj[] };

export type ProbeResult = 'none' | 'ownerOnly' | 'password';

export interface KitResult {
  pdfs: ArrayBuffer[];
  pages: number;
  meta?: PdfMeta & { xmp: boolean };
  probe?: ProbeResult;
  /** Số trang đã xử lý (đánh số, chèn watermark…). */
  touched?: number;
}
