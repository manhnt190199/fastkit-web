/**
 * Nạp và dùng pdf.js (pdfjs-dist 6.x) ở MAIN THREAD để render trang (thumbnail, PDF → ảnh, nén dạng scan).
 *
 * Bảo mật:
 * - Yêu cầu gốc là `isEvalSupported: false` (phòng CVE-2024-4367 — chèn mã qua FontMatrix khi pdf.js
 *   biên dịch glyph bằng `new Function`). Từ pdf.js 4.2.67 đường biên dịch bằng eval/new Function đã bị
 *   LOẠI BỎ hoàn toàn; bản 6.x không còn tuỳ chọn `isEvalSupported` (đã kiểm tra: pdf.mjs và
 *   pdf.worker.min.mjs, cả bản build/ lẫn legacy/build/, không có eval/new Function). Thêm vào đó CSP
 *   `script-src 'self' 'wasm-unsafe-eval'` chặn mọi eval ở mức trình duyệt.
 * - KHÔNG bật scripting (không nạp pdf.sandbox, không chép quickjs), `enableXfa: false`,
 *   render với `annotationMode: AnnotationMode.DISABLE` (không vẽ annotation/form), không dùng
 *   annotation layer hay XFA layer.
 * - Font chuẩn, cMap, wasm (JBIG2/JPEG2000), ICC được TỰ HOST ở /vendor/pdfjs/ (scripts/copy-vendor.mjs).
 * - Worker pdf.js do Vite đưa vào /_astro/ (cùng origin, hợp CSP worker-src 'self').
 *
 * Dùng bản LEGACY (pdfjs-dist/legacy/build): bản build/ "hiện đại" của 6.x gọi các API JS rất mới
 * (Map.prototype.getOrInsertComputed, Uint8Array.prototype.toHex, Promise.try…) ngay trong luồng mở
 * tài liệu → hỏng trên Safari/Chrome Android chưa cập nhật. Bản legacy có polyfill (core-js), API giống hệt.
 * Polyfill core-js có nhánh dự phòng `Function("return this")()` nhưng chỉ chạy khi KHÔNG có globalThis/self/
 * window — không xảy ra trên trình duyệt, nên không vi phạm CSP.
 */
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { LIMITS } from '@/config/limits';
import { PdfError } from './errors';

type Pdfjs = typeof import('pdfjs-dist');
let libPromise: Promise<Pdfjs> | null = null;

export function loadPdfjs(): Promise<Pdfjs> {
  libPromise ??= import('pdfjs-dist/legacy/build/pdf.mjs').then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = workerUrl;
    return lib;
  });
  // Nạp lỗi (mất mạng giữa chừng) → cho phép thử lại lần sau
  libPromise.catch(() => (libPromise = null));
  return libPromise;
}

/**
 * Mở PDF. `data` được SAO CHÉP vì pdf.js chuyển (transfer) buffer sang worker của nó — bản gốc
 * vẫn dùng được cho pdf-lib. Nhớ gọi `closePdf(doc)` khi xong.
 */
export async function openPdfjs(data: ArrayBuffer | Uint8Array, maxPages: number = LIMITS.maxPdfPages): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfjs();
  const copy = new Uint8Array(data.byteLength);
  copy.set(data instanceof Uint8Array ? data : new Uint8Array(data));
  const task = pdfjs.getDocument({
    data: copy,
    cMapUrl: '/vendor/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/vendor/pdfjs/standard_fonts/',
    wasmUrl: '/vendor/pdfjs/wasm/',
    iccUrl: '/vendor/pdfjs/iccs/',
    enableXfa: false,
    useSystemFonts: false,
    stopAtErrors: false,
    maxImageSize: LIMITS.maxImagePixels,
    canvasMaxAreaInBytes: LIMITS.maxImagePixels * 4,
    verbosity: 0,
  });
  let doc: PDFDocumentProxy;
  try {
    doc = await task.promise;
  } catch (e) {
    void task.destroy();
    const name = (e as { name?: string })?.name;
    if (name === 'PasswordException') throw new PdfError('encrypted');
    if (e instanceof RangeError) throw new PdfError('memory');
    throw new PdfError('decode', String((e as Error)?.message ?? e));
  }
  if (doc.numPages > maxPages) {
    const n = doc.numPages;
    void closePdf(doc);
    throw new PdfError('tooManyPages', String(n));
  }
  return doc;
}

/** Đếm số trang (mở rồi đóng ngay). */
export async function countPages(data: ArrayBuffer | Uint8Array): Promise<number> {
  const doc = await openPdfjs(data);
  const n = doc.numPages;
  await closePdf(doc);
  return n;
}

/** Đóng tài liệu và dừng worker pdf.js (v6: hàm destroy nằm ở loadingTask). */
export function closePdf(doc: PDFDocumentProxy): Promise<void> {
  return doc.loadingTask.destroy().catch(() => undefined);
}

/** Kích thước trang (point) đã tính góc xoay /Rotate. */
export function pageSizePt(page: PDFPageProxy): { width: number; height: number } {
  const vp = page.getViewport({ scale: 1 });
  return { width: vp.width, height: vp.height };
}

/**
 * Render một trang ra canvas mới với tỉ lệ `scale`. Nền trắng (PDF trong suốt → không bị đen khi xuất JPEG).
 * `extraRotation` (0/90/180/270) cộng thêm vào góc xoay của trang.
 */
export async function renderPageToCanvas(page: PDFPageProxy, scale: number, extraRotation = 0): Promise<HTMLCanvasElement> {
  const pdfjs = await loadPdfjs();
  const viewport = page.getViewport({ scale, rotation: (page.rotate + extraRotation) % 360 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const task = page.render({
    canvas,
    viewport,
    intent: 'display',
    annotationMode: pdfjs.AnnotationMode.DISABLE,
    background: 'rgb(255,255,255)',
  });
  try {
    await task.promise;
  } catch (e) {
    releaseCanvas(canvas);
    throw e;
  }
  return canvas;
}

/** Xuất canvas ra Blob. */
export function canvasBlob(canvas: HTMLCanvasElement, type: 'image/jpeg' | 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new PdfError('memory'))), type, quality),
  );
}

/** Giải phóng bộ nhớ canvas ngay (Safari giữ bộ nhớ canvas khá lâu nếu không làm vậy). */
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/** Nhường luồng chính cho trình duyệt vẽ lại giao diện giữa các trang. */
export function yieldToUI(): Promise<void> {
  return new Promise((r) => setTimeout(r, 0));
}

export type { PDFDocumentProxy, PDFPageProxy };
