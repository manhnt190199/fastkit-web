/**
 * Worker vẽ + mã hoá ảnh bằng OffscreenCanvas (không khoá giao diện khi xử lý hàng loạt).
 * Nhận ImageBitmap đã decode ở main thread (chuyển qua transfer list, không sao chép).
 * Trình duyệt không có OffscreenCanvas 2D trong worker → báo 'unsupported' để main thread tự làm.
 */
import { exposeTask, WorkerTaskError } from '@/lib/worker-client';
import { renderToBlob } from './render';
import type { RenderSpec } from './plan';

interface Input {
  bitmap: ImageBitmap;
  spec: RenderSpec;
}

function offscreen2dOk(): boolean {
  if (typeof OffscreenCanvas === 'undefined') return false;
  try {
    return !!new OffscreenCanvas(1, 1).getContext('2d');
  } catch {
    return false;
  }
}

exposeTask<Input, { blob: Blob }>(async ({ bitmap, spec }, progress) => {
  try {
    if (!offscreen2dOk()) throw new WorkerTaskError('OffscreenCanvas 2D unavailable', 'unsupported');
    progress(0.1);
    const blob = await renderToBlob(bitmap, spec);
    return { result: { blob } };
  } finally {
    bitmap.close();
  }
});
