/**
 * Gọi worker PDF từ giao diện. Mỗi lần gọi tạo một worker mới và terminate khi xong (runWorker).
 */
import { runWorker, type RunOptions } from '@/lib/worker-client';
import type { PdfResult, PdfTask } from './tasks';

export function runPdfTask(task: PdfTask, transfer: Transferable[], opts: RunOptions = {}): Promise<PdfResult> {
  return runWorker<PdfResult>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    task,
    transfer,
    opts,
  );
}

/** Đọc file thành ArrayBuffer MỚI (an toàn để transfer sang worker mà không ảnh hưởng lần chạy sau). */
export function readBuffer(file: Blob): Promise<ArrayBuffer> {
  return file.arrayBuffer();
}

export function pdfBlob(buf: ArrayBuffer): Blob {
  return new Blob([buf], { type: 'application/pdf' });
}

export type { PdfResult, PdfTask };
