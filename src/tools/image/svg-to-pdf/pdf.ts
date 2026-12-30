/**
 * SVG → PDF vector bằng jsPDF + svg2pdf.js (nạp động, chỉ khi bấm tạo PDF → không ảnh hưởng trang khác).
 * Không dùng addSvgAsImage của jsPDF (đi qua canvg, raster hoá) — svg2pdf.js vẽ lại từng đường path
 * thành lệnh vector PDF nên phóng to/in vẫn sắc nét.
 */
import { intrinsicSize, layoutPage, type PdfOptions } from './logic';
import { sanitizeSvgDocument, SvgError } from './sanitize';

export interface PreparedSvg {
  id: string;
  name: string;
  size: number;
  /** Phần tử <svg> đã làm sạch (tài liệu XML tách rời, không gắn vào trang). */
  root: Element;
  /** Kích thước px CSS. */
  w: number;
  h: number;
  guessed: boolean;
  hasText: boolean;
}

let seq = 0;

/** Đọc file → DOMParser (tài liệu trơ, script không chạy) → làm sạch → chuẩn hoá width/height/viewBox. */
export async function prepareSvg(file: File): Promise<PreparedSvg> {
  const text = await file.text();
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const report = sanitizeSvgDocument(doc);
  const root = doc.documentElement;
  const size = intrinsicSize(root.getAttribute('width'), root.getAttribute('height'), root.getAttribute('viewBox'));
  // Không có viewBox: đơn vị bên trong là px → viewBox = kích thước px, để svg2pdf co giãn đúng.
  if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', `0 0 ${size.w} ${size.h}`);
  root.setAttribute('width', String(size.w));
  root.setAttribute('height', String(size.h));
  return {
    id: `svg-${++seq}`,
    name: file.name || 'image.svg',
    size: file.size,
    root,
    w: size.w,
    h: size.h,
    guessed: size.guessed,
    hasText: report.hasText,
  };
}

export { SvgError };

/** Chỉ cho svg2pdf nạp ảnh nhúng PNG/JPEG dạng data: (không bao giờ tải URL). */
const LOCAL_IMAGES = /^\s*data:image\/(png|jpe?g);base64,/i;

/** Gộp các SVG thành một PDF (mỗi SVG một trang). */
export async function buildPdf(
  items: PreparedSvg[],
  opts: PdfOptions,
  onProgress?: (done: number) => void,
): Promise<Blob> {
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([import('jspdf'), import('svg2pdf.js')]);
  let pdf: InstanceType<typeof jsPDF> | null = null;
  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    const lay = layoutPage(it.w, it.h, opts);
    const orientation = lay.pageW > lay.pageH ? 'landscape' : 'portrait';
    if (!pdf) {
      pdf = new jsPDF({ unit: 'pt', format: [lay.pageW, lay.pageH], orientation, compress: true });
      pdf.setProperties({ title: it.name.replace(/\.svg$/i, ''), creator: 'FastKit' });
    } else pdf.addPage([lay.pageW, lay.pageH], orientation);
    await svg2pdf(it.root, pdf, {
      x: lay.x,
      y: lay.y,
      width: lay.w,
      height: lay.h,
      loadExternalStyleSheets: false,
      loadImages: LOCAL_IMAGES,
    });
    onProgress?.(i + 1);
  }
  if (!pdf) throw new SvgError('invalid');
  return pdf.output('blob');
}
