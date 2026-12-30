/**
 * Chế độ nhanh (Word/PowerPoint): dựng tài liệu thành HTML trong một "sân khấu" nằm ngoài màn hình, chụp từng trang
 * bằng html2canvas-pro (tải động, chỉ khi cần) rồi ghép ảnh JPEG thành PDF bằng pdf-lib.
 * Mọi tài nguyên là blob:/data: hoặc cùng origin — không cần proxy, không gửi gì ra ngoài.
 */
import { PDFDocument } from '@cantoo/pdf-lib';
import { canvasBlob, releaseCanvas } from '@/lib/pdf/pdfjs';
import { savePdf } from '@/lib/pdf/pdflib';
import { captureScale } from './capture-logic';

type Html2Canvas = (typeof import('html2canvas-pro'))['default'];
let h2c: Promise<Html2Canvas> | null = null;

export function loadHtml2canvas(): Promise<Html2Canvas> {
  h2c ??= import('html2canvas-pro').then((m) => m.default);
  h2c.catch(() => (h2c = null));
  return h2c;
}

/**
 * Tạo vùng dựng nằm ngoài màn hình (vẫn được bố cục đầy đủ để đo và chụp). Gỡ preflight của Tailwind cho ảnh/SVG
 * (mặc định display:block, max-width:100%) để giống trình xem tài liệu; dùng class, không dùng thuộc tính style.
 */
export function createStage(): HTMLDivElement {
  const el = document.createElement('div');
  el.className =
    'pointer-events-none fixed top-0 -left-[30000px] z-0 w-max bg-white text-black [line-height:normal] [&_img]:inline [&_img]:max-w-none [&_svg]:inline [&_canvas]:inline';
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('inert', '');
  document.body.appendChild(el);
  return el;
}

/** Chờ font và ảnh trong vùng dựng tải xong (có giới hạn thời gian), rồi chờ 2 khung hình để bố cục ổn định. */
export async function waitForAssets(root: HTMLElement, timeoutMs = 15_000): Promise<void> {
  const imgs = Array.from(root.querySelectorAll('img'));
  const loads = imgs.map((img) =>
    img.complete
      ? Promise.resolve()
      : new Promise<void>((r) => {
          img.addEventListener('load', () => r(), { once: true });
          img.addEventListener('error', () => r(), { once: true });
        }),
  );
  const fonts = document.fonts?.ready.then(() => undefined) ?? Promise.resolve();
  await Promise.race([Promise.all([...loads, fonts]), new Promise((r) => setTimeout(r, timeoutMs))]);
  await nextFrame();
  await nextFrame();
}

export const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * Chụp một phần tử thành canvas (nền trắng). `keep` là khung chụp (tạo bằng createStage) chứa phần tử và các
 * <style> cần thiết: chỉ khung này được sao chép sang iframe tạm của html2canvas → nhanh, không phụ thuộc số trang.
 */
export async function captureElement(
  el: HTMLElement,
  keep: HTMLElement,
  want = 2,
): Promise<HTMLCanvasElement> {
  const html2canvas = await loadHtml2canvas();
  const rect = el.getBoundingClientRect();
  const w = Math.max(1, Math.ceil(rect.width));
  const h = Math.max(1, Math.ceil(rect.height));
  return html2canvas(el, {
    scale: captureScale(w, h, want),
    backgroundColor: '#ffffff',
    logging: false,
    useCORS: false,
    allowTaint: false,
    imageTimeout: 15_000,
    windowWidth: Math.max(window.innerWidth, w + 64),
    // Chỉ sao chép khung chụp `keep` (bỏ phần còn lại của trang, kể cả vùng dựng chứa các trang khác).
    // `keep` là phần tử fixed, rộng theo nội dung → vị trí phần tử trong bản sao giống hệt bản gốc.
    ignoreElements: (node) => node.parentElement === document.body && node !== keep,
  });
}

/** Canvas → JPEG bytes (giải phóng canvas ngay sau đó). */
export async function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.9): Promise<Uint8Array> {
  try {
    const blob = await canvasBlob(canvas, 'image/jpeg', quality);
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    releaseCanvas(canvas);
  }
}

/** Cắt một dải ngang [y0, y1) của canvas (px canvas) sang canvas mới. */
export function cropCanvas(src: HTMLCanvasElement, y0: number, y1: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = Math.max(1, y1 - y0);
  const ctx = c.getContext('2d');
  if (!ctx) throw Object.assign(new Error('canvas'), { code: 'memory' });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, y0, src.width, c.height, 0, 0, c.width, c.height);
  return c;
}

/**
 * Đánh dấu các hàng điểm ảnh "trắng" của canvas, đọc theo dải để không tốn nhiều bộ nhớ.
 * Trả về mảng 1 = hàng trắng, 0 = có nội dung. Dùng cùng findPageCuts (logic thuần).
 */
export function blankRowsOf(
  canvas: HTMLCanvasElement,
  mark: (rgba: Uint8ClampedArray, width: number, rows: number, out: Uint8Array, offset: number) => void,
): Uint8Array {
  const out = new Uint8Array(canvas.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;
  const strip = Math.max(1, Math.floor(4_000_000 / Math.max(1, canvas.width)));
  for (let y = 0; y < canvas.height; y += strip) {
    const rows = Math.min(strip, canvas.height - y);
    mark(ctx.getImageData(0, y, canvas.width, rows).data, canvas.width, rows, out, y);
  }
  return out;
}

/** Ghép các trang ảnh JPEG thành PDF; mỗi trang có kích thước riêng (pt). */
export class ImagePdf {
  private doc: PDFDocument | null = null;
  pages = 0;

  private async ensure(): Promise<PDFDocument> {
    this.doc ??= await PDFDocument.create();
    return this.doc;
  }

  /**
   * Thêm một trang w×h pt; ảnh phủ vùng (x, top, dw, dh) tính từ góc trên-trái (mặc định phủ kín trang).
   */
  async add(
    jpeg: Uint8Array,
    w: number,
    h: number,
    box?: { x: number; top: number; w: number; h: number },
  ): Promise<void> {
    const doc = await this.ensure();
    const img = await doc.embedJpg(jpeg);
    const page = doc.addPage([w, h]);
    const b = box ?? { x: 0, top: 0, w, h };
    page.drawImage(img, { x: b.x, y: h - b.top - b.h, width: b.w, height: b.h });
    this.pages++;
  }

  async save(title?: string): Promise<Uint8Array> {
    const doc = await this.ensure();
    if (title) doc.setTitle(title);
    doc.setProducer('FastKit');
    doc.setCreator('FastKit');
    return savePdf(doc);
  }
}
