/**
 * Vẽ ảnh nguồn lên canvas theo RenderSpec rồi xuất Blob. Chạy được cả trong Worker (OffscreenCanvas)
 * lẫn main thread (dự phòng). Thu nhỏ nhiều lần (mỗi lần 1/2) khi tỉ lệ giảm lớn để ảnh mịn, không răng cưa.
 */
import { canvasToBlob, createCanvas, get2d } from './decode';
import type { RenderSpec } from './plan';

type Src = CanvasImageSource & { width: number; height: number };

function release(c: HTMLCanvasElement | OffscreenCanvas) {
  // Giải phóng bộ nhớ canvas trung gian sớm (quan trọng trên điện thoại).
  c.width = 0;
  c.height = 0;
}

export async function renderToBlob(src: Src, spec: RenderSpec): Promise<Blob> {
  const { outW, outH } = spec;
  let cur: Src = src;
  let sx = spec.sx;
  let sy = spec.sy;
  let sw = spec.sw;
  let sh = spec.sh;
  const temps: (HTMLCanvasElement | OffscreenCanvas)[] = [];
  try {
    // Giảm dần từng nửa khi cần thu nhỏ hơn 2 lần theo cả hai chiều.
    while (sw >= outW * 2 && sh >= outH * 2) {
      const w = Math.max(outW, Math.round(sw / 2));
      const h = Math.max(outH, Math.round(sh / 2));
      const c = createCanvas(w, h);
      const ctx = get2d(c);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(cur, sx, sy, sw, sh, 0, 0, w, h);
      temps.push(c);
      cur = c;
      sx = 0;
      sy = 0;
      sw = w;
      sh = h;
    }
    const out = createCanvas(outW, outH);
    const ctx = get2d(out);
    if (spec.background) {
      ctx.fillStyle = spec.background;
      ctx.fillRect(0, 0, outW, outH);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, sx, sy, sw, sh, 0, 0, outW, outH);
    temps.forEach(release);
    temps.length = 0;
    const blob = await canvasToBlob(out, spec.type, spec.quality);
    release(out);
    return blob;
  } finally {
    temps.forEach(release);
  }
}
