/**
 * Logic thuần của công cụ Ảnh → SVG (dùng chung với Ảnh → DXF): tuỳ chọn, chọn bảng màu,
 * nhị phân hoá ảnh, dựng chuỗi SVG từ kết quả vẽ đường. Không đụng DOM, có test.
 *
 * Chuỗi SVG do chính FastKit tạo từ các số toạ độ (không chứa nội dung người dùng), và chỉ được
 * hiển thị qua thẻ <img> từ object URL — không bao giờ chèn vào trang.
 */
import type { RGBA, Segment } from 'imagetracerjs';

export type Preset = 'logo' | 'illustration' | 'lineart';

export interface SvgOptions {
  preset: Preset;
  /** Số màu (chế độ màu). */
  colors: number;
  /** Ngưỡng sáng/tối (chế độ nét đen trắng), 1–254. */
  threshold: number;
  /** Độ chi tiết 1–5: càng cao càng giữ chi tiết nhỏ (và càng nhiều nhiễu). */
  detail: number;
  /** Độ mượt 1–5: càng cao đường cong càng mượt, file càng nhỏ, bám ảnh kém hơn. */
  smoothing: number;
}

export const PRESETS: Record<Preset, Omit<SvgOptions, 'preset' | 'threshold'>> = {
  logo: { colors: 8, detail: 3, smoothing: 2 },
  illustration: { colors: 24, detail: 4, smoothing: 2 },
  lineart: { colors: 2, detail: 3, smoothing: 2 },
};

export const DEFAULTS: SvgOptions = { preset: 'logo', threshold: 128, ...PRESETS.logo };

export const MIN_COLORS = 2;
export const MAX_COLORS = 64;

/** Số điểm ảnh tối đa khi vẽ đường: ảnh lớn hơn được thu nhỏ trước (vẽ đường rất tốn CPU/RAM). */
export const MAX_SVG_PIXELS = 2_000_000;

const clampInt = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d;
};

export function sanitizeOptions(v: unknown): SvgOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<SvgOptions>;
  const preset: Preset = o.preset === 'illustration' || o.preset === 'lineart' ? o.preset : 'logo';
  const base = PRESETS[preset];
  return {
    preset,
    colors: clampInt(o.colors, MIN_COLORS, MAX_COLORS, base.colors),
    threshold: clampInt(o.threshold, 1, 254, DEFAULTS.threshold),
    detail: clampInt(o.detail, 1, 5, base.detail),
    smoothing: clampInt(o.smoothing, 1, 5, base.smoothing),
  };
}

/** Biến thể trang (png-svg, jpg-svg): ảnh chụp JPG thường nhiều màu hơn → gợi ý "Minh hoạ". */
export function presetForVariant(variant: string | undefined): Preset | undefined {
  if (variant === 'jpg-svg') return 'illustration';
  if (variant === 'png-svg') return 'logo';
  return undefined;
}

/** Tham số cho bộ vẽ đường (imagetracerjs). */
export interface TraceParams {
  pathomit: number;
  ltres: number;
  qtres: number;
  rightangleenhance: boolean;
  blurradius: number;
  blurdelta: number;
  colorquantcycles: number;
}

const PATHOMIT = [32, 16, 8, 4, 2] as const;
const BLUR = [2, 1, 0, 0, 0] as const;
const LTRES = [0.5, 1, 2, 4, 8] as const;

export function smoothParams(detail: number, smoothing: number) {
  const d = clampInt(detail, 1, 5, 3) - 1;
  const s = clampInt(smoothing, 1, 5, 2) - 1;
  return { pathomit: PATHOMIT[d] ?? 8, blurradius: BLUR[d] ?? 0, ltres: LTRES[s] ?? 1, qtres: LTRES[s] ?? 1 };
}

export function traceParams(o: SvgOptions): TraceParams {
  const p = smoothParams(o.detail, o.smoothing);
  return {
    pathomit: p.pathomit,
    ltres: p.ltres,
    qtres: p.qtres,
    // Logo/nét vẽ: giữ góc vuông sắc; minh hoạ: ưu tiên đường cong.
    rightangleenhance: o.preset !== 'illustration',
    blurradius: o.preset === 'lineart' ? 0 : p.blurradius,
    blurdelta: 20,
    colorquantcycles: o.preset === 'lineart' ? 1 : 3,
  };
}

/** Kích thước dùng để vẽ đường (giữ tỉ lệ, tối đa maxPixels). */
export function traceSize(w: number, h: number, maxPixels: number): { w: number; h: number; scaled: boolean } {
  const W = Math.max(1, Math.round(w));
  const H = Math.max(1, Math.round(h));
  if (W * H <= maxPixels) return { w: W, h: H, scaled: false };
  const k = Math.sqrt(maxPixels / (W * H));
  return { w: Math.max(1, Math.floor(W * k)), h: Math.max(1, Math.floor(H * k)), scaled: true };
}

// ───────────────────────────── xử lý điểm ảnh ─────────────────────────────

/** Điểm ảnh gần như trong suốt → (0,0,0,0) để mọi vùng trong suốt gom về một màu duy nhất. */
export function normalizeAlpha(data: Uint8ClampedArray | Uint8Array): void {
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] ?? 0) < 16) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    }
  }
}

/** Độ sáng (0–255) của điểm ảnh sau khi đặt lên nền trắng. */
export function luminance(r: number, g: number, b: number, a: number): number {
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  const al = a / 255;
  return l * al + 255 * (1 - al);
}

/**
 * Nhị phân hoá tại chỗ: tối hơn ngưỡng → đen, còn lại → trắng (vùng trong suốt tính là nền trắng).
 * invert = true: đảo (nét sáng trên nền tối). Trả về số điểm ảnh đen.
 */
export function binarize(data: Uint8ClampedArray | Uint8Array, threshold: number, invert = false): number {
  let dark = 0;
  for (let i = 0; i < data.length; i += 4) {
    const l = luminance(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0, data[i + 3] ?? 0);
    const isDark = (l < threshold) !== invert;
    const v = isDark ? 0 : 255;
    if (isDark) dark++;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  return dark;
}

export const BLACK: RGBA = { r: 0, g: 0, b: 0, a: 255 };
export const WHITE: RGBA = { r: 255, g: 255, b: 255, a: 255 };

/**
 * Chọn bảng màu khởi đầu (xác định, không ngẫu nhiên): gom điểm ảnh thành các ô màu (5 bit/kênh),
 * lấy ô nhiều điểm nhất, rồi lần lượt chọn ô có (số điểm × khoảng cách² tới màu gần nhất đã chọn)
 * lớn nhất — ưu tiên màu chiếm diện tích lớn và khác biệt rõ. Bước k-means của imagetracer tinh chỉnh tiếp.
 */
export function pickPalette(data: Uint8ClampedArray | Uint8Array, w: number, h: number, n: number): RGBA[] {
  const total = w * h;
  const step = Math.max(1, Math.floor(Math.sqrt(total / 250_000)));
  const buckets = new Map<number, { r: number; g: number; b: number; a: number; n: number }>();
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      const a = data[i + 3] ?? 0;
      const key = a === 0 ? -1 : (((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)) * 4 + (a >> 6);
      const e = buckets.get(key);
      if (e) {
        e.r += r;
        e.g += g;
        e.b += b;
        e.a += a;
        e.n++;
      } else buckets.set(key, { r, g, b, a, n: 1 });
    }
  }
  const cands = [...buckets.values()].map((e) => ({
    c: { r: Math.round(e.r / e.n), g: Math.round(e.g / e.n), b: Math.round(e.b / e.n), a: Math.round(e.a / e.n) },
    n: e.n,
  }));
  if (!cands.length) return [{ ...WHITE }];
  cands.sort((p, q) => q.n - p.n);
  const dist2 = (p: RGBA, q: RGBA) => (p.r - q.r) ** 2 + (p.g - q.g) ** 2 + (p.b - q.b) ** 2 + (p.a - q.a) ** 2;
  const first = cands[0]!;
  const palette: RGBA[] = [first.c];
  const minD = cands.map((x) => dist2(x.c, first.c));
  while (palette.length < n) {
    let best = -1;
    let bestScore = 0;
    for (let i = 0; i < cands.length; i++) {
      const s = cands[i]!.n * minD[i]!;
      if (s > bestScore) {
        bestScore = s;
        best = i;
      }
    }
    if (best < 0) break; // hết màu khác biệt
    const c = cands[best]!.c;
    palette.push(c);
    for (let i = 0; i < cands.length; i++) minD[i] = Math.min(minD[i]!, dist2(cands[i]!.c, c));
  }
  return palette;
}

// ───────────────────────────── dựng SVG ─────────────────────────────

export interface TracedLayer {
  color: RGBA;
  /** Số điểm ảnh thuộc màu này (để vẽ lớp lớn trước). */
  area: number;
  /** Mọi đường viền (ngoài và lỗ) của lớp: chỉ cần danh sách đoạn thẳng/cong. */
  paths: Segment[][];
}

export interface Traced {
  width: number;
  height: number;
  layers: TracedLayer[];
}

/** Số gọn: tối đa `dp` chữ số thập phân, bỏ số 0 thừa, không có "-0". */
export function num(v: number, dp = 1): string {
  if (!Number.isFinite(v)) return '0';
  const s = v.toFixed(dp);
  const t = s.includes('.') ? s.replace(/\.?0+$/, '') : s;
  return t === '-0' ? '0' : t;
}

const hex2 = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
export const hexColor = (c: RGBA) => `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;

/** Dữ liệu "d" của một nhóm đường kín (toạ độ tuyệt đối). */
export function pathData(paths: Segment[][], dp = 1): string {
  let d = '';
  for (const segs of paths) {
    const s0 = segs[0];
    if (!s0) continue;
    d += `M${num(s0.x1, dp)} ${num(s0.y1, dp)}`;
    for (const s of segs) {
      if (s.type === 'Q' && s.x3 !== undefined && s.y3 !== undefined)
        d += `Q${num(s.x2, dp)} ${num(s.y2, dp)} ${num(s.x3, dp)} ${num(s.y3, dp)}`;
      else d += `L${num(s.x2, dp)} ${num(s.y2, dp)}`;
    }
    d += 'Z';
  }
  return d;
}

export interface SvgBuild {
  /** Kích thước hiển thị (thường = ảnh gốc, kể cả khi đã thu nhỏ để vẽ đường). */
  outW: number;
  outH: number;
  /** Viền cùng màu 1 đơn vị để che khe hở giữa các vùng màu kề nhau. */
  stroke: boolean;
}

/**
 * Dựng chuỗi SVG: mỗi lớp màu là MỘT <path> (fill-rule evenodd: đường viền lồng nhau tự tạo lỗ),
 * lớp diện tích lớn vẽ trước. Lớp gần như trong suốt bị bỏ qua (giữ nền trong suốt của PNG).
 */
export function tracedToSvg(t: Traced, o: SvgBuild): { svg: string; layers: number; paths: number } {
  const layers = t.layers
    .filter((l) => l.color.a >= 13 && l.paths.some((p) => p.length > 0))
    .sort((a, b) => b.area - a.area);
  let body = '';
  let count = 0;
  for (const l of layers) {
    const fill = hexColor(l.color);
    const op = l.color.a < 255 ? ` fill-opacity="${num(l.color.a / 255, 3)}"` : '';
    const st = o.stroke ? ` stroke="${fill}" stroke-width="1"${l.color.a < 255 ? ` stroke-opacity="${num(l.color.a / 255, 3)}"` : ''}` : '';
    body += `<path fill="${fill}"${op}${st} fill-rule="evenodd" d="${pathData(l.paths)}"/>\n`;
    count += l.paths.length;
  }
  const W = Math.max(1, Math.round(o.outW));
  const H = Math.max(1, Math.round(o.outH));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${t.width} ${t.height}">\n` +
    body +
    '</svg>\n';
  return { svg, layers: layers.length, paths: count };
}
