/**
 * Lấy khung hình từ video (Mediabunny CanvasSink + WebCodecs, hoặc dự phòng bằng thẻ <video>) và đưa vào
 * bộ mã hoá GIF chạy trong Worker. Chỉ chạy trên trình duyệt.
 */
import { CanvasSink } from 'mediabunny';
import { ctx2d, makeCanvas, release } from '@/lib/image-kit/canvas';
import { MediaError, aborted, openInput, toMediaError } from '../shared/media';
import { codecLabel } from '../shared/logic';
import { GifStream, type GifWorkerIn, type GifWorkerOut } from './logic';

export interface GifSink {
  add(rgba: Uint8ClampedArray): Promise<void>;
  finish(): Promise<Uint8Array>;
  close(): void;
}

/** Số khung gửi sang worker chưa xử lý xong tối đa (giới hạn RAM). */
const MAX_INFLIGHT = 3;

class WorkerGif implements GifSink {
  private inflight = 0;
  private wake: (() => void) | null = null;
  private failed: Error | null = null;
  private resolveDone: ((b: Uint8Array) => void) | null = null;
  private rejectDone: ((e: Error) => void) | null = null;

  constructor(
    private worker: Worker,
    w: number,
    h: number,
    delay: number,
  ) {
    worker.onmessage = (ev: MessageEvent<GifWorkerOut>) => {
      const m = ev.data;
      if (m.type === 'ack') {
        this.inflight--;
        this.wakeUp();
      } else if (m.type === 'done') this.resolveDone?.(new Uint8Array(m.bytes));
      else this.die(new Error(m.message));
    };
    worker.onerror = (ev) => {
      ev.preventDefault();
      this.die(new Error(ev.message || 'worker error'));
    };
    this.send({ type: 'start', w, h, delay });
  }

  private send(m: GifWorkerIn, transfer: Transferable[] = []) {
    this.worker.postMessage(m, transfer);
  }
  private wakeUp() {
    const f = this.wake;
    this.wake = null;
    f?.();
  }
  private die(e: Error) {
    if (this.failed) return;
    this.failed = e;
    this.wakeUp();
    this.rejectDone?.(e);
  }

  async add(rgba: Uint8ClampedArray): Promise<void> {
    while (this.inflight >= MAX_INFLIGHT && !this.failed) await new Promise<void>((r) => (this.wake = r));
    if (this.failed) throw this.failed;
    this.inflight++;
    const buf = rgba.buffer as ArrayBuffer;
    this.send({ type: 'frame', data: buf }, [buf]);
  }

  finish(): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      if (this.failed) return reject(this.failed);
      this.resolveDone = resolve;
      this.rejectDone = reject;
      this.send({ type: 'finish' });
    });
  }

  close() {
    this.die(aborted());
    this.worker.terminate();
  }
}

/** Dự phòng khi không tạo được Worker: mã hoá ngay trên luồng chính, nhường giao diện sau mỗi khung. */
class InlineGif implements GifSink {
  private enc: GifStream;
  constructor(w: number, h: number, delay: number) {
    this.enc = new GifStream(w, h, delay);
  }
  async add(rgba: Uint8ClampedArray) {
    this.enc.addFrame(rgba);
    await new Promise((r) => setTimeout(r, 0));
  }
  async finish() {
    return this.enc.finish();
  }
  close() {}
}

export function createGifEncoder(w: number, h: number, delay: number): GifSink {
  try {
    const worker = new Worker(new URL('./gif-worker.ts', import.meta.url), { type: 'module' });
    return new WorkerGif(worker, w, h, delay);
  } catch {
    return new InlineGif(w, h, delay);
  }
}

export type OnFrame = (rgba: Uint8ClampedArray, index: number) => Promise<void>;

/** Giải mã bằng WebCodecs qua Mediabunny: chính xác theo thời điểm, nhanh, không cần phát video. */
export async function grabWithMediabunny(
  file: Blob,
  times: number[],
  w: number,
  h: number,
  signal: AbortSignal,
  onFrame: OnFrame,
): Promise<void> {
  const input = openInput(file);
  const c = makeCanvas(w, h);
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new MediaError('noVideo');
    if (!(await track.canDecode())) throw new MediaError('undecodable', codecLabel(await track.getCodec()));
    const ctx = ctx2d(c, { willReadFrequently: true });
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const sink = new CanvasSink(track, { width: w, height: h, fit: 'fill', poolSize: 2 });
    let i = 0;
    for await (const wc of sink.canvasesAtTimestamps(times)) {
      if (signal.aborted) throw aborted();
      // null: thời điểm trước khung đầu tiên → giữ nội dung trước đó (nền đen).
      if (wc) ctx.drawImage(wc.canvas, 0, 0, w, h);
      await onFrame(ctx.getImageData(0, 0, w, h).data, i++);
    }
  } catch (e) {
    if (signal.aborted) throw aborted();
    throw toMediaError(e);
  } finally {
    release(c);
    input.dispose();
  }
}

function waitEvent(el: HTMLMediaElement, ok: string, signal: AbortSignal, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = (fn: () => void) => {
      clearTimeout(timer);
      el.removeEventListener(ok, onOk);
      el.removeEventListener('error', onErr);
      signal.removeEventListener('abort', onAbort);
      fn();
    };
    const onOk = () => done(resolve);
    const onErr = () => done(() => reject(new MediaError('undecodable')));
    const onAbort = () => done(() => reject(aborted()));
    const timer = setTimeout(() => done(() => reject(new MediaError('undecodable'))), timeoutMs);
    el.addEventListener(ok, onOk);
    el.addEventListener('error', onErr);
    signal.addEventListener('abort', onAbort);
  });
}

/**
 * Dự phòng: tua thẻ <video> tới từng thời điểm rồi chụp khung (chậm hơn; dùng khi trình duyệt không có
 * WebCodecs hoặc không giải mã được codec qua WebCodecs nhưng vẫn phát được video).
 */
export async function grabWithVideoElement(
  url: string,
  times: number[],
  w: number,
  h: number,
  signal: AbortSignal,
  onFrame: OnFrame,
): Promise<void> {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  const c = makeCanvas(w, h);
  try {
    const ready = waitEvent(v, 'loadeddata', signal, 20_000);
    v.src = url;
    await ready;
    const ctx = ctx2d(c, { willReadFrequently: true });
    let i = 0;
    for (const t of times) {
      if (signal.aborted) throw aborted();
      const target = Math.min(t, Math.max(0, (v.duration || t) - 0.001));
      if (Math.abs(v.currentTime - target) > 0.0005) {
        const seeked = waitEvent(v, 'seeked', signal, 10_000);
        v.currentTime = target;
        await seeked;
      }
      ctx.drawImage(v, 0, 0, w, h);
      await onFrame(ctx.getImageData(0, 0, w, h).data, i++);
    }
  } finally {
    release(c);
    v.removeAttribute('src');
    v.load();
  }
}
