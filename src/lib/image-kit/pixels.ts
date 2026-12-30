/**
 * Phép xử lý điểm ảnh thuần (RGBA trong Uint8ClampedArray) dùng chung cho nhóm công cụ ảnh mới:
 * chỉnh màu (ma trận màu), làm mờ hộp 3 lượt (xấp xỉ Gauss), làm nét (tích chập 3×3), viền tối,
 * khảm (pixelate). Không đụng DOM → chạy được trong Worker và test bằng Node.
 */

export type Px = Uint8ClampedArray;

/** Ma trận màu 3×4: hàng r, g, b; mỗi hàng [kr, kg, kb, offset]. */
export type ColorMatrix = [number, number, number, number, number, number, number, number, number, number, number, number];

export const IDENTITY: ColorMatrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

/** Ghép hai ma trận: kết quả = b ∘ a (áp a trước rồi b). */
export function compose(a: ColorMatrix, b: ColorMatrix): ColorMatrix {
  const out = new Array(12).fill(0) as ColorMatrix;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      let v = 0;
      for (let k = 0; k < 3; k++) v += b[r * 4 + k]! * a[k * 4 + c]!;
      if (c === 3) v += b[r * 4 + 3]!;
      out[r * 4 + c] = v;
    }
  }
  return out;
}

const LR = 0.2126;
const LG = 0.7152;
const LB = 0.0722;

/** Độ sáng: -100..100 → cộng thêm tối đa ±255·0,6 (giống cảm giác thanh trượt của các app chỉnh ảnh). */
export function brightnessMatrix(v: number): ColorMatrix {
  const o = (v / 100) * 153;
  return [1, 0, 0, o, 0, 1, 0, o, 0, 0, 1, o];
}

/** Tương phản: -100..100 → hệ số 0..2 quanh giá trị giữa 128. */
export function contrastMatrix(v: number): ColorMatrix {
  const k = Math.max(0, 1 + v / 100);
  const o = 128 * (1 - k);
  return [k, 0, 0, o, 0, k, 0, o, 0, 0, k, o];
}

/** Bão hoà: s = 1 giữ nguyên, 0 = xám, 2 = rực gấp đôi. */
export function saturationMatrix(s: number): ColorMatrix {
  const a = 1 - s;
  return [
    LR * a + s, LG * a, LB * a, 0,
    LR * a, LG * a + s, LB * a, 0,
    LR * a, LG * a, LB * a + s, 0,
  ];
}

/** Xoay sắc độ (độ), công thức giống CSS hue-rotate(). */
export function hueMatrix(deg: number): ColorMatrix {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0,
  ];
}

/** Nâu đỏ cổ điển (sepia) theo mức 0..1, công thức giống CSS sepia(). */
export function sepiaMatrix(a: number): ColorMatrix {
  const k = 1 - a;
  return [
    0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k, 0,
    0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k, 0,
    0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k, 0,
  ];
}

/** Âm bản theo mức 0..1. */
export function invertMatrix(a: number): ColorMatrix {
  const k = 1 - 2 * a;
  const o = 255 * a;
  return [k, 0, 0, o, 0, k, 0, o, 0, 0, k, o];
}

/** Áp ma trận màu lên toàn bộ ảnh (giữ kênh alpha). */
export function applyMatrix(data: Px, m: ColorMatrix): void {
  const [a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3] = m;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    data[i] = a0 * r + a1 * g + a2 * b + a3;
    data[i + 1] = b0 * r + b1 * g + b2 * b + b3;
    data[i + 2] = c0 * r + c1 * g + c2 * b + c3;
  }
}

/** Làm mờ hộp một dòng/cột (tổng trượt → O(n), không phụ thuộc bán kính). `line` là bộ đệm tạm. */
function blurLine(data: Px, start: number, step: number, len: number, r: number, line: Float32Array): void {
  for (let x = 0; x < len; x++) {
    const s = start + x * step;
    const o = x * 4;
    line[o] = data[s]!;
    line[o + 1] = data[s + 1]!;
    line[o + 2] = data[s + 2]!;
    line[o + 3] = data[s + 3]!;
  }
  const div = 2 * r + 1;
  for (let ch = 0; ch < 4; ch++) {
    // Biên được kéo dài bằng điểm ảnh ở mép
    let sum = 0;
    for (let k = -r; k <= r; k++) sum += line[Math.min(len - 1, Math.max(0, k)) * 4 + ch]!;
    for (let x = 0; x < len; x++) {
      data[start + x * step + ch] = sum / div;
      sum += line[Math.min(len - 1, x + r + 1) * 4 + ch]! - line[Math.max(0, x - r) * 4 + ch]!;
    }
  }
}

/**
 * Làm mờ (3 lượt hộp ≈ Gauss) với bán kính r px, ghi đè lên `data`. Bộ nhớ phụ chỉ một dòng
 * (ảnh 50 MP vẫn chạy được). Màu được nhân trước với alpha để mép vùng trong suốt không bị quầng tối.
 */
export function boxBlur(data: Px, w: number, h: number, radius: number, passes = 3): void {
  const r = Math.max(0, Math.round(radius));
  if (r < 1 || w < 1 || h < 1) return;
  let hasAlpha = false;
  for (let i = 3; i < data.length; i += 4) {
    const a = data[i]!;
    if (a < 255) {
      hasAlpha = true;
      const k = a / 255;
      data[i - 3] = data[i - 3]! * k;
      data[i - 2] = data[i - 2]! * k;
      data[i - 1] = data[i - 1]! * k;
    }
  }
  const line = new Float32Array(Math.max(w, h) * 4);
  for (let p = 0; p < passes; p++) {
    const rx = Math.min(r, w);
    for (let y = 0; y < h; y++) blurLine(data, y * w * 4, 4, w, rx, line);
    const ry = Math.min(r, h);
    for (let x = 0; x < w; x++) blurLine(data, x * 4, w * 4, h, ry, line);
  }
  if (!hasAlpha) return;
  for (let i = 3; i < data.length; i += 4) {
    const a = data[i]!;
    if (a > 0 && a < 255) {
      const k = 255 / a;
      data[i - 3] = data[i - 3]! * k;
      data[i - 2] = data[i - 2]! * k;
      data[i - 1] = data[i - 1]! * k;
    }
  }
}

/** Làm nét bằng tích chập 3×3 [0,-a,0; -a,1+4a,-a; 0,-a,0], a = amount (0..2). Bộ nhớ phụ: 2 dòng. */
export function sharpen(data: Px, w: number, h: number, amount: number): void {
  if (amount <= 0 || w < 3 || h < 3) return;
  const c = 1 + 4 * amount;
  const rowLen = w * 4;
  let prev = data.slice(0, rowLen); // bản gốc của dòng y-1 (dòng 0 kéo dài ở biên)
  let cur = data.slice(0, rowLen);
  for (let y = 0; y < h; y++) {
    const next = y + 1 < h ? data.subarray((y + 1) * rowLen, (y + 2) * rowLen) : cur;
    const base = y * rowLen;
    for (let x = 0; x < w; x++) {
      const l = Math.max(0, x - 1) * 4;
      const r = Math.min(w - 1, x + 1) * 4;
      const o = x * 4;
      for (let ch = 0; ch < 3; ch++) {
        data[base + o + ch] =
          c * cur[o + ch]! - amount * (prev[o + ch]! + next[o + ch]! + cur[l + ch]! + cur[r + ch]!);
      }
    }
    prev = cur;
    cur = y + 1 < h ? data.slice((y + 1) * rowLen, (y + 2) * rowLen) : cur;
  }
}

/** Viền tối (vignette): 0..1. Tối dần từ 45% bán kính ra mép, góc ảnh tối nhất. */
export function vignette(data: Px, w: number, h: number, amount: number): void {
  if (amount <= 0) return;
  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  const maxD = Math.hypot(cx, cy) || 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - cx, y - cy) / maxD;
      const t = Math.min(1, Math.max(0, (d - 0.45) / 0.55));
      const f = 1 - amount * t * t * (3 - 2 * t);
      const i = (y * w + x) * 4;
      data[i] = data[i]! * f;
      data[i + 1] = data[i + 1]! * f;
      data[i + 2] = data[i + 2]! * f;
    }
  }
}

/** Khảm: thay mỗi ô block×block bằng màu trung bình của ô. */
export function pixelate(data: Px, w: number, h: number, block: number): void {
  const b = Math.max(1, Math.round(block));
  if (b <= 1) return;
  for (let by = 0; by < h; by += b) {
    for (let bx = 0; bx < w; bx += b) {
      const ex = Math.min(w, bx + b);
      const ey = Math.min(h, by + b);
      let r = 0;
      let g = 0;
      let bl = 0;
      let a = 0;
      let n = 0;
      for (let y = by; y < ey; y++) {
        for (let x = bx; x < ex; x++) {
          const i = (y * w + x) * 4;
          r += data[i]!;
          g += data[i + 1]!;
          bl += data[i + 2]!;
          a += data[i + 3]!;
          n++;
        }
      }
      r /= n;
      g /= n;
      bl /= n;
      a /= n;
      for (let y = by; y < ey; y++) {
        for (let x = bx; x < ex; x++) {
          const i = (y * w + x) * 4;
          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = bl;
          data[i + 3] = a;
        }
      }
    }
  }
}

/** Độ sáng cảm nhận (0..255) của một điểm ảnh. */
export const luma = (r: number, g: number, b: number) => LR * r + LG * g + LB * b;
