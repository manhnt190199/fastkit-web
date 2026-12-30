/** Worker mã hoá GIF (lượng tử hoá màu + nén LZW tốn CPU) → giao diện không bị đứng. */
import { exposeTask } from '@/lib/worker-client';
import { encodeGif } from './logic';

interface Input {
  frames: ArrayBuffer[];
  w: number;
  h: number;
  delay: number;
  loops: number;
}

exposeTask<Input, { bytes: ArrayBuffer }>(async ({ frames, w, h, delay, loops }, progress) => {
  const out = encodeGif(
    frames.map((b) => new Uint8Array(b)),
    w,
    h,
    delay,
    loops,
    (v) => progress(v * 0.98),
  );
  const buf = out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
  return { result: { bytes: buf }, transfer: [buf] };
});
