/**
 * Vẽ đường (vector hoá) bằng imagetracerjs — CHỈ chạy trong Web Worker (tốn CPU).
 * Gọi trực tiếp các bước của thư viện (lượng tử hoá màu → tách lớp → dò biên → nội suy → khớp đoạn
 * thẳng/cong bậc 2) thay cho imagedataToSVG để: dùng bảng màu xác định do ta chọn, báo tiến độ theo
 * từng màu, bỏ qua lớp không cần (nền trong suốt, nền trắng của ảnh đen trắng) và tự dựng SVG gọn hơn.
 */
import tracer, { type ImgData, type RGBA } from 'imagetracerjs';
import type { TraceParams, Traced, TracedLayer } from './logic';

export function traceLayers(
  img: ImgData,
  palette: RGBA[],
  p: TraceParams,
  keep: (index: number, color: RGBA) => boolean,
  progress?: (v: number) => void,
): Traced {
  const options = tracer.checkoptions({
    ltres: p.ltres,
    qtres: p.qtres,
    pathomit: p.pathomit,
    rightangleenhance: p.rightangleenhance,
    colorsampling: 2,
    numberofcolors: palette.length,
    mincolorratio: 0, // 0 → thư viện không bao giờ gieo màu ngẫu nhiên
    colorquantcycles: p.colorquantcycles,
    layering: 0,
    blurradius: p.blurradius,
    blurdelta: p.blurdelta,
    pal: palette.map((c) => ({ ...c })),
  });
  const ii = tracer.colorquantization(img, options);
  progress?.(0.3);
  const n = ii.palette.length;
  const area = new Array<number>(n).fill(0);
  for (const row of ii.array) for (const v of row) if (v >= 0) area[v] = (area[v] ?? 0) + 1;

  const layers: TracedLayer[] = [];
  for (let k = 0; k < n; k++) {
    const color = ii.palette[k];
    if (color && area[k] && keep(k, color)) {
      const traced = tracer.batchtracepaths(
        tracer.internodes(tracer.pathscan(tracer.layeringstep(ii, k), p.pathomit), options),
        p.ltres,
        p.qtres,
      );
      layers.push({ color: { ...color }, area: area[k] ?? 0, paths: traced.map((t) => t.segments) });
    }
    progress?.(0.3 + (0.7 * (k + 1)) / n);
  }
  return { width: img.width, height: img.height, layers };
}
