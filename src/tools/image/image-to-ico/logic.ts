/**
 * Chuyển ảnh sang ICO/ICNS: tuỳ chọn, bố cục ảnh trong ô vuông, chọn cỡ và định dạng từng mục. Hàm thuần, có test.
 * Bộ mã hoá file nằm ở src/lib/image/icon-formats.ts.
 */
import { ICNS_TYPES, type IcnsType } from '@/lib/image/icon-formats';

/** Cỡ có thể chọn cho file .ico (Windows dùng 16–256). */
export const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256] as const;
export type IcoSize = (typeof ICO_SIZES)[number];

/** Cỡ PNG lớn thêm vào bộ PNG khi ảnh gốc đủ lớn (dán vào Get Info trên Mac, dùng cho tài liệu…). */
export const PNG_EXTRA_SIZES = [512, 1024] as const;

/** ICNS luôn chứa các cỡ tới mức này (phóng to nhẹ nếu ảnh nhỏ) để Finder có icon dùng được. */
export const ICNS_MIN_TOP = 128;

export type Fit = 'cover' | 'contain';

export interface IconOptions {
  fit: Fit;
  /** Khoảng đệm mỗi cạnh, % cạnh icon (0–30). */
  padding: number;
  /** Bo góc, % cạnh ngắn của khối được bo (0–50; 50 = tròn). */
  radius: number;
  background: 'transparent' | 'color';
  bgColor: string;
  sizes: IcoSize[];
  /** Lưu mọi cỡ trong ICO dạng PNG (mặc định: 256 PNG, cỡ nhỏ bitmap 32 bit). */
  allPng: boolean;
  ico: boolean;
  icns: boolean;
  png: boolean;
}

export const DEFAULT_OPTIONS: IconOptions = {
  fit: 'contain',
  padding: 0,
  radius: 0,
  background: 'transparent',
  bgColor: '#ffffff',
  sizes: [...ICO_SIZES],
  allPng: false,
  ico: true,
  icns: false,
  png: false,
};

const num = (x: unknown, lo: number, hi: number, d: number) => {
  const k = Number(x);
  return Number.isFinite(k) ? Math.max(lo, Math.min(hi, Math.round(k))) : d;
};

export function sanitizeOptions(v: unknown): IconOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Record<keyof IconOptions, unknown>>;
  const sizes = Array.isArray(o.sizes)
    ? ICO_SIZES.filter((s) => (o.sizes as unknown[]).includes(s))
    : [...DEFAULT_OPTIONS.sizes];
  const ico = typeof o.ico === 'boolean' ? o.ico : DEFAULT_OPTIONS.ico;
  const icns = typeof o.icns === 'boolean' ? o.icns : DEFAULT_OPTIONS.icns;
  const png = typeof o.png === 'boolean' ? o.png : DEFAULT_OPTIONS.png;
  const none = !ico && !icns && !png;
  return {
    fit: o.fit === 'cover' ? 'cover' : 'contain',
    padding: num(o.padding, 0, 30, 0),
    radius: num(o.radius, 0, 50, 0),
    background: o.background === 'color' ? 'color' : 'transparent',
    bgColor:
      typeof o.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(o.bgColor)
        ? o.bgColor.toLowerCase()
        : '#ffffff',
    sizes: sizes.length ? sizes : [...DEFAULT_OPTIONS.sizes],
    allPng: o.allPng === true,
    ico: none ? true : ico,
    icns,
    png,
  };
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface IconLayout {
  /** Vùng vẽ TOÀN BỘ ảnh gốc (ở chế độ cắt vuông có thể tràn ra ngoài, bị cắt bởi `clip`). */
  draw: Rect;
  /** Vùng ảnh được phép hiện. */
  clip: Rect;
  /** Khối được bo góc (và tô màu nền nếu có): cả ô khi có màu nền, ngược lại là vùng ảnh. */
  tile: Rect;
  /** Bán kính bo góc (px). */
  radius: number;
}

/**
 * Bố cục ảnh srcW×srcH trong icon size×size.
 *  - cover ("Cắt vuông"): lấy hình vuông giữa ảnh, phủ kín vùng trong lề.
 *  - contain ("Giữ nguyên"): cả ảnh nằm trong vùng trong lề, phần thiếu để trong suốt/màu nền.
 */
export function iconLayout(
  srcW: number,
  srcH: number,
  size: number,
  o: Pick<IconOptions, 'fit' | 'padding' | 'radius' | 'background'>,
): IconLayout {
  const pad = Math.max(0, Math.min(30, o.padding));
  const inner = size * (1 - (2 * pad) / 100);
  const off = (size - inner) / 2;
  const k = o.fit === 'cover' ? inner / Math.min(srcW, srcH) : inner / Math.max(srcW, srcH);
  const w = srcW * k;
  const h = srcH * k;
  const draw = { x: (size - w) / 2, y: (size - h) / 2, w, h };
  const clip = o.fit === 'cover' ? { x: off, y: off, w: inner, h: inner } : draw;
  const tile = o.background === 'color' ? { x: 0, y: 0, w: size, h: size } : clip;
  const radius = (Math.min(tile.w, tile.h) * Math.max(0, Math.min(50, o.radius))) / 100;
  return { draw, clip, tile, radius };
}

/**
 * Cạnh icon lớn nhất (px) dựng được từ ảnh gốc mà không phải phóng to ảnh.
 * Ảnh vector (SVG) → Infinity.
 */
export function nativeIconSize(
  srcW: number,
  srcH: number,
  fit: Fit,
  padding: number,
  scalable = false,
): number {
  if (scalable) return Infinity;
  const side = fit === 'cover' ? Math.min(srcW, srcH) : Math.max(srcW, srcH);
  const pad = Math.max(0, Math.min(30, padding));
  return Math.floor(side / (1 - (2 * pad) / 100));
}

export interface IcoEntryPlan {
  size: IcoSize;
  format: 'png' | 'bmp';
}

/**
 * Các mục trong file ICO, từ nhỏ đến lớn (phần mềm cũ chỉ đọc mục đầu tiên → để bitmap nhỏ lên trước).
 * Mặc định: 256 px lưu PNG (nhẹ hơn nhiều, Windows Vista trở lên đọc được), cỡ nhỏ lưu bitmap 32 bit
 * (mọi phiên bản Windows và phần mềm đọc ICO đều hiểu). `allPng`: mọi cỡ đều PNG cho file nhỏ hơn.
 */
export function icoPlan(sizes: readonly number[], allPng: boolean): IcoEntryPlan[] {
  return ICO_SIZES.filter((s) => sizes.includes(s)).map((size) => ({
    size,
    format: allPng || size === 256 ? 'png' : 'bmp',
  }));
}

/**
 * Các khối trong file ICNS. Ảnh gốc đủ lớn → đủ 8 khối tới 1024 px. Ảnh nhỏ → bỏ các khối lớn hơn ảnh gốc
 * (không phóng to vô ích, Finder tự dùng cỡ lớn nhất có sẵn), nhưng luôn giữ các khối tới 128 px.
 */
export function icnsPlan(native: number): { use: IcnsType[]; skipped: IcnsType[] } {
  const top = Math.max(native, ICNS_MIN_TOP);
  const use: IcnsType[] = [];
  const skipped: IcnsType[] = [];
  for (const t of ICNS_TYPES) {
    // Bỏ icp4/icp5/icp6 (16/32/64 px dạng PNG): vài bản macOS hiển thị lỗi các khối này. Finder tự thu nhỏ
    // từ ic11/ic12/ic07 (bản retina) nên không thiếu cỡ — giống bộ khối iconutil của Apple tạo ra.
    if (t.type.startsWith('icp')) continue;
    (t.px <= top ? use : skipped).push(t.type);
  }
  return { use, skipped };
}

export const icnsPx = (type: IcnsType): number => ICNS_TYPES.find((t) => t.type === type)!.px;

/** Bộ PNG: các cỡ đã chọn + 512/1024 nếu ảnh gốc đủ lớn. */
export function pngPlan(sizes: readonly number[], native: number): number[] {
  return [...ICO_SIZES.filter((s) => sizes.includes(s)), ...PNG_EXTRA_SIZES.filter((s) => s <= native)];
}

/** Mọi cỡ cần vẽ cho một ảnh (mỗi cỡ chỉ vẽ một lần, dùng chung cho ICO, ICNS, PNG). */
export function renderSizes(
  o: Pick<IconOptions, 'sizes' | 'ico' | 'icns' | 'png'>,
  native: number,
): number[] {
  const set = new Set<number>();
  if (o.ico) icoPlan(o.sizes, false).forEach((e) => set.add(e.size));
  if (o.icns) icnsPlan(native).use.forEach((t) => set.add(icnsPx(t)));
  if (o.png) pngPlan(o.sizes, native).forEach((s) => set.add(s));
  return [...set].sort((a, b) => a - b);
}

/** Các cỡ sẽ phải phóng to so với ảnh gốc (để cảnh báo). */
export function upscaledSizes(sizes: readonly number[], native: number): number[] {
  return sizes.filter((s) => s > native);
}
