/** Viết chữ lên ảnh: bố cục khối chữ nhiều dòng, kiểm tra chạm, di chuyển. Hàm thuần, có test. */

export type Align = 'left' | 'center' | 'right';

export interface TextBox {
  id: number;
  text: string;
  /** Tâm khối chữ, tính theo tỉ lệ ảnh (0..1). */
  x: number;
  y: number;
  /** Cỡ chữ = size % cạnh ngắn của ảnh (1..40). */
  size: number;
  bold: boolean;
  color: string;
  align: Align;
  outline: boolean;
  outlineColor: string;
  /** Độ dày viền, % cỡ chữ (2..30). */
  outlineWidth: number;
  shadow: boolean;
}

let seq = 0;
export function newBox(text: string, patch: Partial<TextBox> = {}): TextBox {
  return {
    id: ++seq,
    text,
    x: 0.5,
    y: 0.5,
    size: 8,
    bold: true,
    color: '#ffffff',
    align: 'center',
    outline: true,
    outlineColor: '#000000',
    outlineWidth: 12,
    shadow: false,
    ...patch,
  };
}

export const LINE_HEIGHT = 1.25;

/** Cỡ chữ (px) trên ảnh W×H. */
export const fontPx = (size: number, W: number, H: number) => Math.max(4, (size / 100) * Math.min(W, H));

export const splitLines = (text: string) => text.replace(/\r\n?/g, '\n').split('\n');

export interface BlockLayout {
  /** Khung bao khối chữ (px). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Toạ độ x (theo textAlign) và y (đường giữa dòng) của từng dòng. */
  lines: { x: number; y: number }[];
}

/**
 * Bố cục khối chữ có tâm (cx, cy). `widths` là bề rộng đo được của từng dòng.
 * Mỗi dòng cao fs × LINE_HEIGHT; textBaseline = 'middle'.
 */
export function layoutBlock(widths: number[], fs: number, align: Align, cx: number, cy: number): BlockLayout {
  const lh = fs * LINE_HEIGHT;
  const w = Math.max(0, ...widths);
  const h = lh * Math.max(1, widths.length);
  const x = cx - w / 2;
  const y = cy - h / 2;
  const ax = align === 'left' ? x : align === 'right' ? x + w : cx;
  return { x, y, w, h, lines: widths.map((_, i) => ({ x: ax, y: y + lh * (i + 0.5) })) };
}

/** Ô chữ nào nằm dưới điểm (px, py)? Ô vẽ sau (trên cùng) được ưu tiên. `pad` mở rộng vùng chạm. */
export function hitTest(
  boxes: { id: number; rect: { x: number; y: number; w: number; h: number } }[],
  px: number,
  py: number,
  pad = 0,
): number | null {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const { id, rect: r } = boxes[i]!;
    if (px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad) return id;
  }
  return null;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Di chuyển tâm ô chữ, luôn giữ trong ảnh. */
export function moveBox<T extends { x: number; y: number }>(b: T, dx: number, dy: number): T {
  return { ...b, x: clamp01(b.x + dx), y: clamp01(b.y + dy) };
}
