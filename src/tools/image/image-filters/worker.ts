/**
 * Worker xuất ảnh đã chỉnh màu ở độ phân giải đầy đủ (OffscreenCanvas) → không khoá giao diện.
 * Không có OffscreenCanvas 2D trong worker → báo 'unsupported' để main thread tự làm.
 */
import { exposeTask, WorkerTaskError } from '@/lib/worker-client';
import { applyFilters, type FilterParams } from './logic';

interface Input {
  bitmap: ImageBitmap;
  params: FilterParams;
  type: 'image/jpeg' | 'image/png' | 'image/webp';
  quality?: number;
}

exposeTask<Input, { blob: Blob }>(async ({ bitmap, params, type, quality }, progress) => {
  try {
    if (typeof OffscreenCanvas === 'undefined') throw new WorkerTaskError('no OffscreenCanvas', 'unsupported');
    const c = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new WorkerTaskError('no 2d', 'unsupported');
    if (type === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(bitmap, 0, 0);
    progress(0.2);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    applyFilters(img.data, c.width, c.height, params);
    progress(0.8);
    ctx.putImageData(img, 0, 0);
    const blob = await c.convertToBlob({ type, quality });
    c.width = 0;
    c.height = 0;
    return { result: { blob } };
  } finally {
    bitmap.close();
  }
});
