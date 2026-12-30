/** Bo góc, thêm viền, khoảng đệm và bóng đổ: tính bố cục khung ảnh. Hàm thuần, có test. */

export interface BorderOptions {
  /** Bán kính bo góc, % cạnh ngắn (0..50; 50 = hình tròn/viên thuốc). */
  radius: number;
  /** Độ dày viền, % cạnh ngắn (0..20). */
  border: number;
  borderColor: string;
  /** Khoảng đệm ngoài viền, % cạnh ngắn (0..30). */
  padding: number;
  background: 'transparent' | 'color';
  bgColor: string;
  shadow: boolean;
  /** Độ lớn bóng đổ, % cạnh ngắn (1..10). */
  shadowSize: number;
  format: 'png' | 'webp' | 'jpeg';
  quality: number;
}

export const DEFAULTS: BorderOptions = {
  radius: 8,
  border: 0,
  borderColor: '#ffffff',
  padding: 0,
  background: 'transparent',
  bgColor: '#ffffff',
  shadow: false,
  shadowSize: 4,
  format: 'png',
  quality: 0.92,
};

const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
const hex = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);

export function sanitize(v: unknown): BorderOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<BorderOptions>;
  return {
    radius: num(o.radius, 0, 50, DEFAULTS.radius),
    border: num(o.border, 0, 20, 0),
    borderColor: hex(o.borderColor, DEFAULTS.borderColor),
    padding: num(o.padding, 0, 30, 0),
    background: o.background === 'color' ? 'color' : 'transparent',
    bgColor: hex(o.bgColor, DEFAULTS.bgColor),
    shadow: o.shadow === true,
    shadowSize: num(o.shadowSize, 1, 10, DEFAULTS.shadowSize),
    format: o.format === 'webp' || o.format === 'jpeg' ? o.format : 'png',
    quality: num(o.quality, 0.1, 1, DEFAULTS.quality),
  };
}

export interface FrameLayout {
  /** Kích thước canvas đầu ra. */
  cw: number;
  ch: number;
  /** Vị trí ảnh. */
  ix: number;
  iy: number;
  /** Bán kính góc của ảnh. */
  ri: number;
  /** Khung viền (bao quanh ảnh). */
  bx: number;
  by: number;
  bw: number;
  bh: number;
  rb: number;
  /** Bóng đổ. */
  shadowBlur: number;
  shadowY: number;
}

/** Bố cục khung cho ảnh W×H. Mọi kích thước tương đối theo cạnh ngắn → giống nhau ở mọi độ phân giải. */
export function frameLayout(W: number, H: number, o: BorderOptions): FrameLayout {
  const s = Math.min(W, H);
  const b = Math.round((s * o.border) / 100);
  const pad = Math.round((s * o.padding) / 100);
  const blur = o.shadow ? Math.round((s * o.shadowSize) / 100) : 0;
  const shadowY = Math.round(blur * 0.35);
  // Chừa chỗ cho bóng (bóng mờ lan ra khoảng 1 lần bán kính blur)
  const room = o.shadow ? Math.max(0, blur - pad) : 0;
  const m = pad + room;
  const ri = Math.min(W, H) / 2 * Math.min(1, o.radius / 50);
  const bw = W + 2 * b;
  const bh = H + 2 * b;
  const rb = ri > 0 ? ri + b : 0;
  return {
    cw: bw + 2 * m,
    ch: bh + 2 * m + (o.shadow ? shadowY : 0),
    bx: m,
    by: m,
    bw,
    bh,
    rb: Math.min(rb, Math.min(bw, bh) / 2),
    ix: m + b,
    iy: m + b,
    ri,
    shadowBlur: blur,
    shadowY,
  };
}

export { roundedRectPath } from '@/lib/image-kit/shapes';
