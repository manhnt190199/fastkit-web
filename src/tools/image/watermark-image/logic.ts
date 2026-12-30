/** Chèn watermark: vị trí theo lưới 9 ô hoặc lát chéo khắp ảnh. Hàm thuần, có test. */
import type { OutFmt } from '@/lib/image-kit/canvas';

export type Position = 'tl' | 't' | 'tr' | 'l' | 'c' | 'r' | 'bl' | 'b' | 'br';
export const POSITIONS: Position[] = ['tl', 't', 'tr', 'l', 'c', 'r', 'bl', 'b', 'br'];

export interface WmOptions {
  mode: 'text' | 'logo';
  text: string;
  color: string;
  bold: boolean;
  shadow: boolean;
  /** 5..100 (%) */
  opacity: number;
  /** Chiều rộng watermark = size % chiều rộng ảnh (2..90). */
  size: number;
  layout: 'single' | 'tile';
  position: Position;
  /** Lề so với mép ảnh, % cạnh ngắn (0..15). */
  margin: number;
  /** Góc xoay (độ), −90..90. */
  angle: number;
  /** Khoảng cách giữa các ô khi lát (% kích thước watermark, 20..300). */
  gap: number;
  format: OutFmt;
  quality: number;
}

export const DEFAULTS: WmOptions = {
  mode: 'text',
  text: '',
  color: '#ffffff',
  bold: true,
  shadow: true,
  opacity: 60,
  size: 30,
  layout: 'single',
  position: 'br',
  margin: 3,
  angle: 0,
  gap: 80,
  format: 'keep',
  quality: 0.92,
};

const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};

export function sanitize(v: unknown): WmOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<WmOptions>;
  return {
    mode: o.mode === 'logo' ? 'logo' : 'text',
    text: typeof o.text === 'string' ? o.text.slice(0, 200) : '',
    color: typeof o.color === 'string' && /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : DEFAULTS.color,
    bold: o.bold !== false,
    shadow: o.shadow !== false,
    opacity: num(o.opacity, 5, 100, DEFAULTS.opacity),
    size: num(o.size, 2, 90, DEFAULTS.size),
    layout: o.layout === 'tile' ? 'tile' : 'single',
    position: POSITIONS.includes(o.position as Position) ? (o.position as Position) : DEFAULTS.position,
    margin: num(o.margin, 0, 15, DEFAULTS.margin),
    angle: num(o.angle, -90, 90, 0),
    gap: num(o.gap, 20, 300, DEFAULTS.gap),
    format: (['keep', 'png', 'jpeg', 'webp'] as const).includes(o.format as OutFmt) ? (o.format as OutFmt) : 'keep',
    quality: num(o.quality, 0.1, 1, DEFAULTS.quality),
  };
}

/** Kích thước khung bao của hình w×h sau khi xoay `deg`. */
export function rotatedBox(w: number, h: number, deg: number) {
  const r = (deg * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  return { w: w * c + h * s, h: w * s + h * c };
}

/**
 * Tâm watermark (w×h, đã tính khung bao khi xoay) trong ảnh W×H tại ô `pos` của lưới 3×3,
 * cách mép `margin` px. Watermark lớn hơn ảnh → căn giữa theo chiều đó.
 */
export function anchorCenter(pos: Position, W: number, H: number, w: number, h: number, margin: number) {
  const col = pos.endsWith('l') ? 0 : pos.endsWith('r') ? 2 : 1;
  const row = pos.startsWith('t') ? 0 : pos.startsWith('b') ? 2 : 1;
  const axis = (i: number, total: number, size: number) => {
    if (size >= total) return total / 2;
    if (i === 0) return Math.min(total / 2, margin + size / 2);
    if (i === 2) return Math.max(total / 2, total - margin - size / 2);
    return total / 2;
  };
  return { x: axis(col, W, w), y: axis(row, H, h) };
}

/**
 * Tâm các ô watermark khi lát chéo, trong hệ toạ độ ĐÃ XOAY quanh tâm ảnh (renderer: translate(W/2,H/2) → rotate).
 * Lưới phủ kín hình tròn bán kính = nửa đường chéo ảnh → mọi góc ảnh đều có watermark. Hàng lẻ lệch nửa ô.
 */
export function tileCenters(W: number, H: number, w: number, h: number, gapPct: number): { x: number; y: number }[] {
  const R = Math.hypot(W, H) / 2;
  const sx = Math.max(1, w * (1 + gapPct / 100));
  const sy = Math.max(1, h * (1 + gapPct / 100));
  const nx = Math.ceil(R / sx) + 1;
  const ny = Math.ceil(R / sy) + 1;
  const out: { x: number; y: number }[] = [];
  for (let j = -ny; j <= ny; j++) {
    const off = (Math.abs(j) % 2) * (sx / 2);
    for (let i = -nx; i <= nx; i++) {
      const x = i * sx + off;
      const y = j * sy;
      if (Math.abs(x) - w / 2 <= R && Math.abs(y) - h / 2 <= R) out.push({ x, y });
    }
    if (out.length > 5000) break;
  }
  return out;
}

/** Cỡ chữ để dòng chữ rộng đúng `targetW` px, biết bề rộng đo được ở cỡ `refSize`. */
export function fontSizeForWidth(targetW: number, measuredAtRef: number, refSize = 100): number {
  if (measuredAtRef <= 0) return refSize;
  return Math.max(4, (refSize * targetW) / measuredAtRef);
}
