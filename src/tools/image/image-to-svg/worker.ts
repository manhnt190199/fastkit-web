/** Worker: điểm ảnh RGBA → SVG (vẽ đường bằng imagetracerjs). Không đọc file, không dùng mạng. */
import { exposeTask } from '@/lib/worker-client';
import { traceLayers } from './trace';
import { BLACK, WHITE, binarize, normalizeAlpha, pickPalette, tracedToSvg, type TraceParams } from './logic';

export interface SvgTaskInput {
  buf: ArrayBuffer;
  w: number;
  h: number;
  outW: number;
  outH: number;
  mode: 'color' | 'bw';
  colors: number;
  threshold: number;
  params: TraceParams;
}

export interface SvgTaskOutput {
  svg: string;
  layers: number;
  paths: number;
}

exposeTask<SvgTaskInput, SvgTaskOutput>(async (inp, progress) => {
  const data = new Uint8ClampedArray(inp.buf);
  const img = { width: inp.w, height: inp.h, data };
  let palette;
  let keep: (k: number, c: { a: number }) => boolean;
  if (inp.mode === 'bw') {
    binarize(data, inp.threshold);
    palette = [BLACK, WHITE];
    keep = (k) => k === 0; // chỉ nét đen, nền để trong suốt
  } else {
    normalizeAlpha(data);
    palette = pickPalette(data, inp.w, inp.h, inp.colors);
    keep = (_k, c) => c.a >= 13; // bỏ vùng trong suốt
  }
  progress(0.05);
  const traced = traceLayers(img, palette, inp.params, keep, (v) => progress(0.05 + v * 0.9));
  const out = tracedToSvg(traced, { outW: inp.outW, outH: inp.outH, stroke: inp.mode === 'color' });
  return { result: out };
});
