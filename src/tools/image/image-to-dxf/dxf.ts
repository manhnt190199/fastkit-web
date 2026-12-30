/**
 * Ghi file DXF ASCII tối giản (AutoCAD R12 / AC1009 — định dạng được hầu hết phần mềm CAD, CAM, máy cắt
 * laser/CNC đọc được). Hàm thuần, có test.
 *
 * - HEADER: $ACADVER, $INSUNITS = 4 (milimét), $MEASUREMENT = 1 (hệ mét), $EXTMIN/$EXTMAX.
 * - ENTITIES: mỗi đường viền là một POLYLINE khép kín (70 = 1) + các VERTEX + SEQEND, nằm trên layer "0".
 * - Đường cong bậc 2 của bộ vẽ đường được chia thành đoạn thẳng theo sai số cho phép.
 * - Ảnh có trục Y hướng xuống, DXF có trục Y hướng lên → lật Y.
 */
import type { Segment } from 'imagetracerjs';

export type Pt = [number, number];

/** Số đoạn thẳng để xấp xỉ cong bậc 2 với sai số ≤ tol (sai số lớn nhất = |P0 − 2P1 + P2| / (8n²)). */
export function quadSteps(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, tol: number): number {
  const dd = Math.hypot(x0 - 2 * cx + x1, y0 - 2 * cy + y1);
  if (!(dd > 0) || !(tol > 0)) return 1;
  return Math.min(64, Math.max(1, Math.ceil(Math.sqrt(dd / (8 * tol)))));
}

/** Một đường viền (đoạn L/Q) → dãy điểm khép kín (không lặp điểm đầu ở cuối, bỏ điểm trùng liên tiếp). */
export function flattenPath(segs: Segment[], tol = 0.02): Pt[] {
  const pts: Pt[] = [];
  const push = (x: number, y: number) => {
    const last = pts[pts.length - 1];
    if (!last || Math.abs(last[0] - x) > 1e-9 || Math.abs(last[1] - y) > 1e-9) pts.push([x, y]);
  };
  const s0 = segs[0];
  if (!s0) return pts;
  push(s0.x1, s0.y1);
  for (const s of segs) {
    if (s.type === 'Q' && s.x3 !== undefined && s.y3 !== undefined) {
      const n = quadSteps(s.x1, s.y1, s.x2, s.y2, s.x3, s.y3, tol);
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const a = (1 - t) * (1 - t);
        const b = 2 * (1 - t) * t;
        const c = t * t;
        push(a * s.x1 + b * s.x2 + c * s.x3, a * s.y1 + b * s.y2 + c * s.y3);
      }
    } else push(s.x2, s.y2);
  }
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (pts.length > 1 && first && last && Math.abs(first[0] - last[0]) < 1e-9 && Math.abs(first[1] - last[1]) < 1e-9)
    pts.pop();
  return pts;
}

/** Số trong DXF: tối đa 4 chữ số thập phân, không dạng mũ, không "-0". */
export function dxfNum(v: number): string {
  if (!Number.isFinite(v)) return '0';
  const s = v.toFixed(4).replace(/\.?0+$/, '');
  return s === '-0' || s === '' ? '0' : s;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function boundsOf(polys: Pt[][]): Bounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of polys)
    for (const [x, y] of p) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
}

export interface DxfSize {
  /** Kích thước đặt theo chiều rộng hay chiều cao của phần hình (không gồm khoảng trắng quanh hình). */
  by: 'width' | 'height';
  mm: number;
}

/** Hệ số mm / pixel để phần hình có đúng kích thước yêu cầu. */
export function mmScale(b: Bounds, size: DxfSize): number {
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  const src = size.by === 'width' ? w : h;
  return src > 0 && size.mm > 0 ? size.mm / src : 1;
}

export interface DxfResult {
  text: string;
  /** Số đường viền đã ghi. */
  count: number;
  widthMm: number;
  heightMm: number;
}

/**
 * Các đường viền (toạ độ ảnh, Y hướng xuống) → DXF. Gốc (0,0) ở góc dưới-trái của phần hình,
 * đơn vị milimét. Đường có dưới 3 điểm bị bỏ.
 */
export function writeDxf(polys: Pt[][], size: DxfSize, layer = '0'): DxfResult {
  const valid = polys.filter((p) => p.length >= 3);
  const b = boundsOf(valid) ?? { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  const k = mmScale(b, size);
  const W = (b.maxX - b.minX) * k;
  const H = (b.maxY - b.minY) * k;
  const out: string[] = [];
  const g = (code: number, value: string | number) => {
    out.push(String(code).padStart(3, ' '));
    out.push(typeof value === 'number' ? dxfNum(value) : value);
  };

  g(0, 'SECTION');
  g(2, 'HEADER');
  g(9, '$ACADVER');
  g(1, 'AC1009');
  g(9, '$INSUNITS');
  g(70, '4');
  g(9, '$MEASUREMENT');
  g(70, '1');
  g(9, '$EXTMIN');
  g(10, 0);
  g(20, 0);
  g(30, 0);
  g(9, '$EXTMAX');
  g(10, W);
  g(20, H);
  g(30, 0);
  g(0, 'ENDSEC');

  g(0, 'SECTION');
  g(2, 'ENTITIES');
  for (const p of valid) {
    g(0, 'POLYLINE');
    g(8, layer);
    g(66, '1');
    g(10, 0);
    g(20, 0);
    g(30, 0);
    g(70, '1');
    for (const [x, y] of p) {
      g(0, 'VERTEX');
      g(8, layer);
      g(10, (x - b.minX) * k);
      g(20, (b.maxY - y) * k);
      g(30, 0);
    }
    g(0, 'SEQEND');
    g(8, layer);
  }
  g(0, 'ENDSEC');
  g(0, 'EOF');
  return { text: out.join('\r\n') + '\r\n', count: valid.length, widthMm: W, heightMm: H };
}
