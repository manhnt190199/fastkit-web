/**
 * Xử lý một ảnh trong lô: decode ở main thread (decodeImage: kiểm tra pixel, HEIC, SVG qua <img>)
 * → chuyển ImageBitmap sang Worker (transfer, không sao chép) → vẽ + mã hoá bằng OffscreenCanvas.
 * Trình duyệt không hỗ trợ OffscreenCanvas trong worker → tự chuyển sang làm ở main thread.
 */
import type { FileKind } from '@/tools/registry';
import { runWorker } from '@/lib/worker-client';
import { decodeImage } from './decode';
import { renderToBlob } from './render';
import type { RenderSpec } from './plan';

/** null = chưa biết; false = worker không dùng được (đã thử và thất bại). */
let workerOk: boolean | null = null;

function canUseWorker(): boolean {
  return (
    workerOk !== false &&
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap !== 'undefined'
  );
}

class RetryOnMain extends Error {}

async function encodeBitmap(bitmap: ImageBitmap, spec: RenderSpec, signal?: AbortSignal): Promise<Blob> {
  if (canUseWorker()) {
    try {
      const r = await runWorker<{ blob: Blob }>(
        () => new Worker(new URL('./encode-worker.ts', import.meta.url), { type: 'module' }),
        { bitmap, spec },
        [bitmap],
        { signal },
      );
      workerOk = true;
      return r.blob;
    } catch (e) {
      if ((e as { code?: string }).code !== 'unsupported') throw e;
      workerOk = false;
      // Bitmap đã bị chuyển sang worker (width = 0) → phải decode lại.
      if (bitmap.width === 0) throw new RetryOnMain();
    }
  }
  try {
    return await renderToBlob(bitmap, spec);
  } finally {
    bitmap.close();
  }
}

export interface ProcessResult {
  blob: Blob;
  srcW: number;
  srcH: number;
  spec: RenderSpec;
}

export interface ProcessOptions {
  signal?: AbortSignal;
  /** Decode riêng (VD SVG phóng to). Mặc định decodeImage(file, kind). */
  decode?: () => Promise<ImageBitmap>;
  /** Báo tiến độ trong phạm vi một ảnh (0..1). */
  onProgress?: (v: number) => void;
}

export async function processImage(
  file: Blob,
  kind: FileKind,
  makeSpec: (w: number, h: number) => RenderSpec,
  opts: ProcessOptions = {},
): Promise<ProcessResult> {
  let srcW = 0;
  let srcH = 0;
  let spec: RenderSpec | null = null;
  const blob = await encodeWithFallback(
    async () => {
      const bmp = await (opts.decode ? opts.decode() : decodeImage(file, kind));
      srcW = bmp.width;
      srcH = bmp.height;
      opts.onProgress?.(0.4);
      try {
        spec = makeSpec(srcW, srcH);
      } catch (e) {
        bmp.close();
        throw e;
      }
      return bmp;
    },
    () => spec!,
    opts.signal,
  );
  opts.onProgress?.(1);
  return { blob, srcW, srcH, spec: spec! };
}

/**
 * Mã hoá ảnh qua worker (dự phòng main thread). `makeBitmap` có thể bị gọi lại lần hai nếu worker
 * không hỗ trợ OffscreenCanvas (bitmap lần đầu đã chuyển sang worker, không dùng lại được).
 */
export async function encodeWithFallback(
  makeBitmap: () => Promise<ImageBitmap>,
  spec: RenderSpec | (() => RenderSpec),
  signal?: AbortSignal,
): Promise<Blob> {
  for (let attempt = 0; ; attempt++) {
    const bmp = await makeBitmap();
    try {
      return await encodeBitmap(bmp, typeof spec === 'function' ? spec() : spec, signal);
    } catch (e) {
      if (e instanceof RetryOnMain && attempt === 0) continue;
      throw e;
    }
  }
}

/** ID ngắn cho danh sách (không cần ngẫu nhiên mạnh). */
let seq = 0;
export const nextId = () => `img${++seq}`;
