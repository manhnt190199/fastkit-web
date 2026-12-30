/** Worker: điểm ảnh RGBA → nhị phân hoá → vẽ đường lớp nét (đen) → đường viền + SVG xem trước. */
import type { Segment } from 'imagetracerjs';
import { exposeTask } from '@/lib/worker-client';
import { traceLayers } from '../image-to-svg/trace';
import { BLACK, WHITE, binarize, type TraceParams } from '../image-to-svg/logic';
import { outlineSvg } from './logic';

export interface DxfTaskInput {
  buf: ArrayBuffer;
  w: number;
  h: number;
  outW: number;
  outH: number;
  threshold: number;
  invert: boolean;
  params: TraceParams;
}

export interface DxfTaskOutput {
  /** Đường viền (toạ độ điểm ảnh của ảnh đã thu nhỏ, Y hướng xuống). */
  paths: Segment[][];
  /** SVG xem trước (chỉ hiển thị qua <img>). */
  svg: string;
}

exposeTask<DxfTaskInput, DxfTaskOutput>(async (inp, progress) => {
  const data = new Uint8ClampedArray(inp.buf);
  binarize(data, inp.threshold, inp.invert);
  progress(0.05);
  const traced = traceLayers(
    { width: inp.w, height: inp.h, data },
    [BLACK, WHITE],
    inp.params,
    (k) => k === 0,
    (v) => progress(0.05 + v * 0.9),
  );
  const paths = traced.layers[0]?.paths ?? [];
  return { result: { paths, svg: outlineSvg(paths, inp.w, inp.h, inp.outW, inp.outH) } };
});
