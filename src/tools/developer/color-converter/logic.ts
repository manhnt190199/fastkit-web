/**
 * Chuyển đổi màu HEX / RGB / HSL / HSV / CMYK và tính độ tương phản theo WCAG 2.x.
 * RGB là dạng trung gian: r, g, b ∈ [0, 255] (số thực), a ∈ [0, 1].
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round = (x: number, d = 0) => {
  const p = 10 ** d;
  return Math.round(x * p) / p;
};

/** Một số tên màu CSS cơ bản (đủ dùng; mọi màu khác nhập bằng mã). */
export const NAMED: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  lime: '#00ff00',
  blue: '#0000ff',
  yellow: '#ffff00',
  cyan: '#00ffff',
  aqua: '#00ffff',
  magenta: '#ff00ff',
  fuchsia: '#ff00ff',
  gray: '#808080',
  grey: '#808080',
  silver: '#c0c0c0',
  maroon: '#800000',
  olive: '#808000',
  navy: '#000080',
  purple: '#800080',
  teal: '#008080',
  orange: '#ffa500',
  pink: '#ffc0cb',
  brown: '#a52a2a',
  gold: '#ffd700',
  indigo: '#4b0082',
  violet: '#ee82ee',
  coral: '#ff7f50',
  crimson: '#dc143c',
  tomato: '#ff6347',
  dodgerblue: '#1e90ff',
  rebeccapurple: '#663399',
};

export function hexToRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1]!;
  if (h.length <= 4) h = [...h].map((c) => c + c).join('');
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? round(n(6) / 255, 3) : 1 };
}

export function rgbToHex(c: Rgb, withAlpha = c.a < 1): string {
  const h = (x: number) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0');
  return `#${h(c.r)}${h(c.g)}${h(c.b)}${withAlpha ? h(c.a * 255) : ''}`;
}

/** HSL: h ∈ [0, 360), s, l ∈ [0, 100]. */
export function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = hueOf(R, G, B, max, d);
  }
  return { h, s: s * 100, l: l * 100 };
}

function hueOf(R: number, G: number, B: number, max: number, d: number): number {
  let h: number;
  if (max === R) h = ((G - B) / d) % 6;
  else if (max === G) h = (B - R) / d + 2;
  else h = (R - G) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

export function hslToRgb(h: number, s: number, l: number, a = 1): Rgb {
  const S = clamp(s, 0, 100) / 100;
  const L = clamp(l, 0, 100) / 100;
  const C = (1 - Math.abs(2 * L - 1)) * S;
  const [r1, g1, b1] = sector(((h % 360) + 360) % 360, C);
  const m = L - C / 2;
  return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255, a };
}

function sector(h: number, C: number): [number, number, number] {
  const X = C * (1 - Math.abs(((h / 60) % 2) - 1));
  if (h < 60) return [C, X, 0];
  if (h < 120) return [X, C, 0];
  if (h < 180) return [0, C, X];
  if (h < 240) return [0, X, C];
  if (h < 300) return [X, 0, C];
  return [C, 0, X];
}

/** HSV (HSB): h ∈ [0, 360), s, v ∈ [0, 100]. */
export function rgbToHsv({ r, g, b }: Rgb): { h: number; s: number; v: number } {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const d = max - Math.min(R, G, B);
  return { h: d === 0 ? 0 : hueOf(R, G, B, max, d), s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
}

export function hsvToRgb(h: number, s: number, v: number, a = 1): Rgb {
  const S = clamp(s, 0, 100) / 100;
  const V = clamp(v, 0, 100) / 100;
  const C = V * S;
  const [r1, g1, b1] = sector(((h % 360) + 360) % 360, C);
  const m = V - C;
  return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255, a };
}

/** CMYK (đơn giản, không theo hồ sơ màu in): c, m, y, k ∈ [0, 100]. */
export function rgbToCmyk({ r, g, b }: Rgb): { c: number; m: number; y: number; k: number } {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const k = 1 - Math.max(R, G, B);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return { c: ((1 - R - k) / (1 - k)) * 100, m: ((1 - G - k) / (1 - k)) * 100, y: ((1 - B - k) / (1 - k)) * 100, k: k * 100 };
}

export function cmykToRgb(c: number, m: number, y: number, k: number): Rgb {
  const K = clamp(k, 0, 100) / 100;
  const f = (x: number) => 255 * (1 - clamp(x, 0, 100) / 100) * (1 - K);
  return { r: f(c), g: f(m), b: f(y), a: 1 };
}

/** Đọc số, chấp nhận "50%" (→ tỉ lệ theo `pctScale`) và đơn vị "deg". */
function num(s: string | undefined, pctScale: number): number | null {
  if (s == null) return null;
  const t = s.trim().toLowerCase().replace(/deg$/, '');
  if (!t) return null;
  const pct = t.endsWith('%');
  const n = Number(pct ? t.slice(0, -1) : t);
  if (!Number.isFinite(n)) return null;
  return pct ? (n / 100) * pctScale : n;
}

function alphaOf(s: string | undefined): number | null {
  if (s == null) return 1;
  const n = num(s, 1);
  return n == null ? null : clamp(n, 0, 1);
}

/** Tách đối số của "fn(a, b, c / d)" hoặc "a b c" hoặc "a,b,c". */
function args(body: string): string[] {
  return body
    .replace(/\//g, ' / ')
    .split(/[\s,]+/)
    .filter(Boolean)
    .filter((x) => x !== '/');
}

/**
 * Đọc màu ở mọi dạng phổ biến: #rgb, #rrggbb(aa), rgb()/rgba(), hsl()/hsla(), hsv()/hsb(), cmyk(),
 * tên màu cơ bản, hoặc "255, 0, 0" (hiểu là RGB). Trả null nếu không đọc được.
 */
export function parseColor(input: string): Rgb | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  if (NAMED[s]) return hexToRgb(NAMED[s]!);
  if (/^#?[0-9a-f]+$/.test(s) && (s.startsWith('#') || /[a-f]/.test(s) || s.length === 6)) {
    return hexToRgb(s);
  }
  const fm = /^([a-z]+)\s*\(([^)]*)\)$/.exec(s);
  const fn = fm ? fm[1]! : 'rgb';
  const parts = args(fm ? fm[2]! : s);
  const at = (i: number, scale: number) => num(parts[i], scale);
  if (fn === 'rgb' || fn === 'rgba') {
    if (parts.length < 3 || parts.length > 4) return null;
    const [r, g, b] = [at(0, 255), at(1, 255), at(2, 255)];
    const a = alphaOf(parts[3]);
    if (r == null || g == null || b == null || a == null) return null;
    if ([r, g, b].some((x) => x < 0 || x > 255)) return null;
    return { r, g, b, a };
  }
  if (fn === 'hsl' || fn === 'hsla' || fn === 'hsv' || fn === 'hsb') {
    if (parts.length < 3 || parts.length > 4) return null;
    const [h, x, y] = [num(parts[0], 360), at(1, 100), at(2, 100)];
    const a = alphaOf(parts[3]);
    if (h == null || x == null || y == null || a == null) return null;
    if (x < 0 || x > 100 || y < 0 || y > 100) return null;
    return fn.startsWith('hsl') ? hslToRgb(h, x, y, a) : hsvToRgb(h, x, y, a);
  }
  if (fn === 'cmyk' || fn === 'device-cmyk') {
    if (parts.length !== 4) return null;
    const v = parts.map((p) => num(p, 100));
    if (v.some((x) => x == null || x < 0 || x > 100)) return null;
    // Cho phép viết dạng 0–1 (VD cmyk(0.1, 0.2, 0, 0)) khi không có dấu %.
    const frac = parts.every((p) => !p.endsWith('%')) && (v as number[]).every((x) => x <= 1);
    const [c, m, y, k] = (v as number[]).map((x) => (frac ? x * 100 : x)) as [number, number, number, number];
    return cmykToRgb(c, m, y, k);
  }
  return null;
}

export interface Formats {
  hex: string;
  rgb: string;
  hsl: string;
  hsv: string;
  cmyk: string;
}

export function formatAll(c: Rgb): Formats {
  const R = { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b), a: c.a };
  const hsl = rgbToHsl(R);
  const hsv = rgbToHsv(R);
  const k = rgbToCmyk(R);
  const a = c.a < 1 ? round(c.a, 3) : null;
  const H = (h: number) => Math.round(h) % 360;
  return {
    hex: rgbToHex(R),
    rgb: a == null ? `rgb(${R.r}, ${R.g}, ${R.b})` : `rgba(${R.r}, ${R.g}, ${R.b}, ${a})`,
    hsl:
      a == null
        ? `hsl(${H(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`
        : `hsla(${H(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%, ${a})`,
    hsv: `hsv(${H(hsv.h)}, ${Math.round(hsv.s)}%, ${Math.round(hsv.v)}%)`,
    cmyk: `cmyk(${Math.round(k.c)}%, ${Math.round(k.m)}%, ${Math.round(k.y)}%, ${Math.round(k.k)}%)`,
  };
}

/** Độ chói tương đối theo WCAG 2.x. */
export function luminance({ r, g, b }: Rgb): number {
  const ch = (x: number) => {
    const v = clamp(x, 0, 255) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

/** Tỉ lệ tương phản (1–21). Bỏ qua độ trong suốt. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

export interface Verdicts {
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
}

/** Ngưỡng WCAG: AA 4.5 (chữ thường) / 3 (chữ lớn); AAA 7 / 4.5. So sánh trên giá trị đã làm tròn 2 chữ số. */
export function wcag(ratio: number): Verdicts {
  const r = Math.floor(ratio * 100) / 100;
  return { aaNormal: r >= 4.5, aaLarge: r >= 3, aaaNormal: r >= 7, aaaLarge: r >= 4.5 };
}

/** Màu hex 6 chữ số cho <input type="color"> (không hỗ trợ alpha). */
export function toPickerHex(c: Rgb): string {
  return rgbToHex(c, false);
}
