/**
 * Web Worker xử lý PDF bằng pdf-lib cho cả nhóm công cụ PDF: ghép, tách, xoay, sắp xếp, nén, ảnh → PDF.
 * Logic nằm ở ./ops.ts. ArrayBuffer kết quả được chuyển (transfer) về main thread, không sao chép.
 */
import { exposeTask } from '@/lib/worker-client';
import { runPdfOp } from './ops';
import type { PdfResult, PdfTask } from './tasks';

exposeTask<PdfTask, PdfResult>(async (task, progress) => {
  const result = await runPdfOp(task, progress);
  return { result, transfer: result.pdfs };
});
