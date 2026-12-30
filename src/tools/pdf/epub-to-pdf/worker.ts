/** Web Worker: dàn trang + ghi PDF cho EPUB sang PDF (./layout.ts). Nhận dữ liệu thuần (chữ, ảnh), không có HTML. */
import { exposeTask } from '@/lib/worker-client';
import { epubToPdf, type EpubPdfResult, type EpubPdfTask } from './layout';

exposeTask<EpubPdfTask, EpubPdfResult>(async (task, progress) => {
  const result = await epubToPdf(task, progress);
  return { result, transfer: [result.pdf.buffer as ArrayBuffer] };
});
