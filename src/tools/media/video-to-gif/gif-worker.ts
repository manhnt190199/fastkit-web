/**
 * Worker mã hoá GIF dạng luồng: nhận từng khung RGBA, lượng tử hoá màu + nén LZW (tốn CPU) ngoài luồng giao diện.
 * Mỗi khung xử lý xong gửi "ack" để luồng chính chỉ gửi tiếp vài khung một lúc (giới hạn RAM).
 */
import { GifStream, type GifWorkerIn, type GifWorkerOut } from './logic';

const scope = self as unknown as DedicatedWorkerGlobalScope;
let enc: GifStream | null = null;

const post = (m: GifWorkerOut, transfer: Transferable[] = []) => scope.postMessage(m, transfer);

scope.onmessage = (ev: MessageEvent<GifWorkerIn>) => {
  const m = ev.data;
  try {
    if (m.type === 'start') {
      enc = new GifStream(m.w, m.h, m.delay);
    } else if (m.type === 'frame') {
      if (!enc) throw new Error('not started');
      enc.addFrame(new Uint8Array(m.data));
      post({ type: 'ack' });
    } else if (m.type === 'finish') {
      if (!enc) throw new Error('not started');
      const out = enc.finish();
      enc = null;
      const bytes = out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
      post({ type: 'done', bytes }, [bytes]);
    }
  } catch (e) {
    enc = null;
    post({ type: 'error', message: String((e as { message?: string })?.message ?? e) });
  }
};
