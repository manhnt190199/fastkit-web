/** Bảng màu chủ đạo bằng thuật toán median cut cải tiến (tất định, không ngẫu nhiên). Hàm thuần, có test. */
import { rgbToHex, type RGB } from '@/lib/image-kit/color';

export interface Swatch extends RGB {
  hex: string;
  /** Tỉ lệ điểm ảnh thuộc nhóm màu này (0..1). */
  share: number;
}

interface Box {
  idx: Uint32Array;
}

/**
 * Median cut: bắt đầu bằng một hộp chứa mọi màu, lặp lại việc chia đôi hộp có khoảng màu rộng nhất
 * (theo kênh R, G hoặc B) tại chỗ tách hai nhóm rõ nhất, đến khi đủ k hộp. Mỗi hộp → màu trung bình.
 * Bỏ qua điểm ảnh gần như trong suốt (alpha < minAlpha).
 */
export function medianCut(rgba: Uint8ClampedArray | Uint8Array, k: number, minAlpha = 128): Swatch[] {
  const n = rgba.length >> 2;
  const keep: number[] = [];
  for (let i = 0; i < n; i++) if (rgba[i * 4 + 3]! >= minAlpha) keep.push(i);
  if (!keep.length || k < 1) return [];
  const ch = (p: number, c: number) => rgba[p * 4 + c]!;

  const range = (b: Box) => {
    let best = 0;
    let bestC = 0;
    for (let c = 0; c < 3; c++) {
      let lo = 255;
      let hi = 0;
      for (const p of b.idx) {
        const v = ch(p, c);
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      if (hi - lo > best) {
        best = hi - lo;
        bestC = c;
      }
    }
    return { size: best, c: bestC };
  };

  let boxes: Box[] = [{ idx: Uint32Array.from(keep) }];
  while (boxes.length < k) {
    // Chọn hộp có (khoảng màu × căn số điểm) lớn nhất để chia — ưu tiên nhóm vừa rộng vừa đông
    let pick = -1;
    let score = 0;
    let pickC = 0;
    boxes.forEach((b, i) => {
      if (b.idx.length < 2) return;
      const r = range(b);
      const s = r.size * Math.sqrt(b.idx.length);
      if (r.size > 0 && s > score) {
        score = s;
        pick = i;
        pickC = r.c;
      }
    });
    if (pick < 0) break;
    const b = boxes[pick]!;
    const sorted = Array.from(b.idx).sort((p, q) => ch(p, pickC) - ch(q, pickC) || p - q);
    // Điểm cắt: chỗ chia hai nhóm khác nhau nhất trên kênh đó (phương sai giữa hai nhóm lớn nhất, kiểu Otsu)
    // — tốt hơn cắt đúng trung vị khi một nhóm màu chiếm phần lớn ảnh.
    const vals = sorted.map((p) => ch(p, pickC));
    const sum = vals.reduce((a, v) => a + v, 0);
    let mid = sorted.length >> 1;
    let best = -1;
    let acc = 0;
    for (let i = 1; i < vals.length; i++) {
      acc += vals[i - 1]!;
      if (vals[i] === vals[i - 1]) continue;
      const n1 = i;
      const n2 = vals.length - i;
      const d = acc / n1 - (sum - acc) / n2;
      const v = n1 * n2 * d * d;
      if (v > best) {
        best = v;
        mid = i;
      }
    }
    boxes = [
      ...boxes.slice(0, pick),
      { idx: Uint32Array.from(sorted.slice(0, mid)) },
      { idx: Uint32Array.from(sorted.slice(mid)) },
      ...boxes.slice(pick + 1),
    ];
  }

  const total = keep.length;
  return boxes
    .filter((b) => b.idx.length)
    .map((b) => {
      let r = 0;
      let g = 0;
      let bl = 0;
      for (const p of b.idx) {
        r += ch(p, 0);
        g += ch(p, 1);
        bl += ch(p, 2);
      }
      const m = b.idx.length;
      const c = { r: Math.round(r / m), g: Math.round(g / m), b: Math.round(bl / m) };
      return { ...c, hex: rgbToHex(c), share: m / total };
    })
    .sort((a, b) => b.share - a.share || a.hex.localeCompare(b.hex));
}

/** Gộp các màu trùng HEX (có thể xảy ra khi ảnh ít màu). */
export function dedupe(list: Swatch[]): Swatch[] {
  const map = new Map<string, Swatch>();
  for (const s of list) {
    const e = map.get(s.hex);
    if (e) e.share += s.share;
    else map.set(s.hex, { ...s });
  }
  return [...map.values()].sort((a, b) => b.share - a.share);
}

export function paletteCss(list: Swatch[]): string {
  return `:root {\n${list.map((s, i) => `  --color-${i + 1}: ${s.hex.toLowerCase()};`).join('\n')}\n}`;
}

export function paletteJson(list: Swatch[]): string {
  return JSON.stringify(
    list.map((s) => ({ hex: s.hex, rgb: [s.r, s.g, s.b], share: Math.round(s.share * 1000) / 10 })),
    null,
    2,
  );
}

/** Kích thước lấy mẫu để tính bảng màu (cạnh dài ≤ max). */
export function sampleSize(W: number, H: number, max = 200) {
  const k = Math.min(1, max / Math.max(W, H));
  return { w: Math.max(1, Math.round(W * k)), h: Math.max(1, Math.round(H * k)) };
}
