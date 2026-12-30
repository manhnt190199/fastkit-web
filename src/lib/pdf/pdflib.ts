/**
 * Mở / lưu PDF bằng pdf-lib (@cantoo/pdf-lib). Dùng trong Web Worker (src/lib/pdf/worker.ts) và test Node.
 * - PDF có mật khẩu mở: báo lỗi code 'encrypted' (không crash).
 *   PDF chỉ có "mật khẩu chủ sở hữu" (mật khẩu mở rỗng — hay gặp ở file ngân hàng, hoá đơn) vẫn mở được.
 * - Quá LIMITS.maxPdfPages trang: lỗi code 'tooManyPages'.
 * - Mọi PDF lưu ra đều qua sanitizePdf (gỡ JavaScript/hành động tự chạy).
 */
import { PDFDocument } from '@cantoo/pdf-lib';
import { LIMITS } from '@/config/limits';
import { sanitizePdf } from './sanitize';
import { PdfError } from './errors';

export { PdfError };

export async function loadPdf(bytes: Uint8Array | ArrayBuffer, maxPages: number = LIMITS.maxPdfPages): Promise<PDFDocument> {
  let doc: PDFDocument;
  try {
    // password: '' → thử giải mã bằng mật khẩu rỗng; file cần mật khẩu thật sẽ ném lỗi.
    doc = await PDFDocument.load(bytes, { password: '', updateMetadata: false, throwOnInvalidObject: false });
  } catch (e) {
    if (e instanceof RangeError) throw new PdfError('memory');
    const msg = String((e as Error)?.message ?? e);
    if (/encrypt|password/i.test(msg)) throw new PdfError('encrypted');
    throw new PdfError('decode', msg);
  }
  if (doc.isEncrypted) throw new PdfError('encrypted');
  let count: number;
  try {
    count = doc.getPageCount();
  } catch (e) {
    throw new PdfError('decode', String(e));
  }
  if (count === 0) throw new PdfError('empty');
  if (count > maxPages) throw new PdfError('tooManyPages', String(count));
  return doc;
}

/** Làm sạch rồi lưu. Luôn nén cấu trúc bằng object stream (trừ PDF/A-1 vốn cấm). */
export async function savePdf(doc: PDFDocument): Promise<Uint8Array> {
  // flush() nhúng font/ảnh/trang đang chờ TRƯỚC khi làm sạch, để không có gì được thêm sau bước sanitize.
  await doc.flush();
  sanitizePdf(doc);
  const opts = { addDefaultPage: false, updateFieldAppearances: false, rewrite: true, objectsPerTick: 200 };
  try {
    return await doc.save({ ...opts, useObjectStreams: true });
  } catch (e) {
    if (/PDF\/A-1/.test(String((e as Error)?.message))) return doc.save({ ...opts, useObjectStreams: false });
    throw e;
  }
}
