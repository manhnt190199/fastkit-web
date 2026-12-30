/**
 * Mở PDF có mật khẩu bằng pdf.js (cùng cấu hình an toàn với src/lib/pdf/pdfjs.ts: tài nguyên tự host,
 * không XFA, không font hệ thống). Dùng khi pdf-lib không gỡ được mã hoá → render trang thành ảnh.
 */
import { LIMITS } from '@/config/limits';
import { PdfError } from '@/lib/pdf/errors';
import { loadPdfjs, closePdf, type PDFDocumentProxy } from '@/lib/pdf/pdfjs';

export async function openPdfjsWithPassword(data: ArrayBuffer, password: string): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({
    data: new Uint8Array(data.slice(0)),
    password,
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
    if ((e as { name?: string })?.name === 'PasswordException') throw Object.assign(new Error('password'), { code: 'wrongPassword' });
    if (e instanceof RangeError) throw new PdfError('memory');
    throw new PdfError('decode', String((e as Error)?.message ?? e));
  }
  if (doc.numPages > LIMITS.maxPdfPages) {
    const n = doc.numPages;
    void closePdf(doc);
    throw new PdfError('tooManyPages', String(n));
  }
  return doc;
}
