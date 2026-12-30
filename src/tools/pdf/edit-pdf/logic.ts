/**
 * Sửa PDF — hàm thuần (test được trong Node, không DOM): kiểu đối tượng vẽ, đổi toạ độ lớp phủ → toạ độ PDF
 * (đủ 4 góc /Rotate + CropBox lệch gốc), hình học mũi tên, rút gọn nét vẽ tay, lịch sử hoàn tác/làm lại,
 * kiểm tra dữ liệu trước khi lưu.
 *
 * "Toạ độ lớp phủ" (overlay): đơn vị point, gốc góc TRÊN-trái của trang ĐÚNG NHƯ người dùng nhìn thấy
 * (đã áp /Rotate), trục y hướng xuống — trùng với viewBox của lớp SVG đặt trên ảnh trang.
 */
import { BASELINE, LINE_HEIGHT } from '@/tools/pdf/add-text-pdf/logic';
import { normRot, toUserSpace, visualSize, type PageBox, type Rot } from '@/lib/pdf-kit/geometry';

export { BASELINE, LINE_HEIGHT };

// ───────────────────────────── Kiểu đối tượng ─────────────────────────────

export type ToolKind = 'select' | 'text' | 'rect' | 'line' | 'arrow' | 'pen' | 'highlight';

interface Base {
  id: number;
  /** Trang (0-based). */
  page: number;
}

export interface TextObj extends Base {
  type: 'text';
  /** Góc trên-trái khối chữ. */
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  bold: boolean;
}

export interface ImageObj extends Base {
  type: 'image';
  x: number;
  y: number;
  w: number;
  h: number;
  /** Chỉ số ảnh (trong kho ảnh của giao diện, hoặc trong mảng `images` gửi sang worker). */
  img: number;
}

export interface RectObj extends Base {
  type: 'rect';
  x: number;
  y: number;
  w: number;
  h: number;
  stroke: string;
  /** 0 = không viền. */
  strokeWidth: number;
  /** null = không tô nền. */
  fill: string | null;
}

export interface HighlightObj extends Base {
  type: 'highlight';
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export interface LineObj extends Base {
  type: 'line' | 'arrow';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
}

export interface PenObj extends Base {
  type: 'pen';
  /** Toạ độ phẳng [x0, y0, x1, y1, …]. */
  pts: number[];
  color: string;
  width: number;
}

export type EditObj = TextObj | ImageObj | RectObj | HighlightObj | LineObj | PenObj;
export type BoxObj = ImageObj | RectObj | HighlightObj;

export interface Pt {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Độ mờ lớp tô sáng (kết hợp chế độ hoà trộn Multiply → chữ bên dưới vẫn đậm rõ). */
export const HIGHLIGHT_OPACITY = 0.35;
export const TEXT_MAX_CHARS = 5000;
export const MAX_OBJECTS = 5000;
/** Số toạ độ tối đa của MỘT nét vẽ tay (x và y tính riêng). */
export const MAX_PEN_COORDS = 20_000;
export const HISTORY_MAX = 100;

// ───────────────────────────── Hình học trang ─────────────────────────────

export interface PageGeom {
  /** Hộp trang hiển thị trong user space (CropBox ∩ MediaBox, như pdf.js). */
  box: PageBox;
  rot: Rot;
  /** Kích thước khi hiển thị (đã xoay), point. */
  w: number;
  h: number;
}

/** Vùng hiển thị = giao của CropBox và MediaBox (pdf.js cũng làm vậy). Giao rỗng → dùng MediaBox. */
export function effectiveBox(media: PageBox, crop: PageBox | null | undefined): PageBox {
  const n = (b: PageBox) => ({
    x0: Math.min(b.x, b.x + b.width),
    y0: Math.min(b.y, b.y + b.height),
    x1: Math.max(b.x, b.x + b.width),
    y1: Math.max(b.y, b.y + b.height),
  });
  const m = n(media);
  if (!crop) return { x: m.x0, y: m.y0, width: m.x1 - m.x0, height: m.y1 - m.y0 };
  const c = n(crop);
  const x0 = Math.max(m.x0, c.x0);
  const y0 = Math.max(m.y0, c.y0);
  const x1 = Math.min(m.x1, c.x1);
  const y1 = Math.min(m.y1, c.y1);
  if (x1 - x0 < 1 || y1 - y0 < 1) return { x: m.x0, y: m.y0, width: m.x1 - m.x0, height: m.y1 - m.y0 };
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export function pageGeom(box: PageBox, rotation: number): PageGeom {
  const rot = normRot(rotation);
  const { w, h } = visualSize(box, rot);
  return { box, rot, w, h };
}

/** Điểm lớp phủ (y hướng xuống) → điểm user space của PDF. */
export function toPdf(g: PageGeom, x: number, y: number): Pt {
  return toUserSpace(g.box, g.rot, x, g.h - y);
}

/** Hình chữ nhật lớp phủ → hình chữ nhật user space (vẫn thẳng trục vì góc xoay là bội 90°). */
export function rectToPdf(g: PageGeom, r: Box): { x: number; y: number; width: number; height: number } {
  const a = toPdf(g, r.x, r.y);
  const b = toPdf(g, r.x + r.w, r.y + r.h);
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}

/** Gốc vẽ (user space) của dòng chữ thứ `k` trong khối chữ có góc trên-trái (x, y); vẽ với rotate = g.rot. */
export function textLineOrigin(g: PageGeom, x: number, y: number, size: number, k: number): Pt {
  return toPdf(g, x, y + BASELINE * size + k * LINE_HEIGHT * size);
}

/** Gốc vẽ ảnh (góc dưới-trái khi nhìn thấy) trong user space; vẽ với rotate = g.rot, width/height như hiển thị. */
export function imageOrigin(g: PageGeom, o: Box): Pt {
  return toPdf(g, o.x, o.y + o.h);
}

/** Chuẩn hoá hình chữ nhật từ 2 điểm kéo chuột. */
export function normRect(ax: number, ay: number, bx: number, by: number): Box {
  return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
}

// ───────────────────────────── Mũi tên ─────────────────────────────

export interface ArrowHead {
  tip: Pt;
  /** Điểm giữa đáy đầu mũi tên (thân mũi tên dừng ở đây). */
  base: Pt;
  left: Pt;
  right: Pt;
}

/** Đầu mũi tên tại (x2, y2) cho đoạn thẳng nét `width`. Đoạn quá ngắn (≈0) → null. */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, width: number): ArrowHead | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  if (!(L > 1e-6)) return null;
  const ux = dx / L;
  const uy = dy / L;
  const len = Math.min(L * 0.6, Math.max(8, width * 4));
  const half = len * 0.55;
  const base = { x: x2 - ux * len, y: y2 - uy * len };
  // Pháp tuyến (-uy, ux)
  return {
    tip: { x: x2, y: y2 },
    base,
    left: { x: base.x - uy * half, y: base.y + ux * half },
    right: { x: base.x + uy * half, y: base.y - ux * half },
  };
}

// ───────────────────────────── Nét vẽ tay ─────────────────────────────

export function toPts(flat: readonly number[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) out.push({ x: flat[i]!, y: flat[i + 1]! });
  return out;
}

export function flatten(pts: readonly Pt[]): number[] {
  const out: number[] = [];
  for (const p of pts) out.push(p.x, p.y);
  return out;
}

function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/**
 * Rút gọn đường gấp khúc (Ramer–Douglas–Peucker, không đệ quy): bỏ điểm lệch khỏi đường thẳng
 * nối hai đầu ít hơn `tol`. Giữ nguyên điểm đầu/cuối.
 */
export function simplify(pts: readonly Pt[], tol: number): Pt[] {
  // Bỏ điểm trùng liền nhau trước
  const p: Pt[] = [];
  for (const q of pts) {
    if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) continue;
    const last = p[p.length - 1];
    if (!last || Math.hypot(q.x - last.x, q.y - last.y) > 1e-9) p.push(q);
  }
  if (p.length <= 2) return p;
  const keep = new Uint8Array(p.length);
  keep[0] = 1;
  keep[p.length - 1] = 1;
  const stack: [number, number][] = [[0, p.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop()!;
    let maxD = -1;
    let idx = -1;
    for (let i = s + 1; i < e; i++) {
      const d = segDist(p[i]!, p[s]!, p[e]!);
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (idx > 0 && maxD > tol) {
      keep[idx] = 1;
      stack.push([s, idx], [idx, e]);
    }
  }
  return p.filter((_, i) => keep[i]);
}

const fx = (n: number) => {
  const s = (Math.round(n * 100) / 100).toString();
  return s === '-0' ? '0' : s;
};

/**
 * Đường SVG mượt đi qua các điểm: đường cong bậc hai lấy điểm đo làm điểm điều khiển, nối qua trung điểm
 * (giống khung ký tên). 1 điểm → chấm nhỏ (cần đầu nét tròn khi vẽ).
 */
export function smoothPath(pts: readonly Pt[]): string {
  if (!pts.length) return '';
  const a = pts[0]!;
  if (pts.length === 1) return `M${fx(a.x)} ${fx(a.y)}L${fx(a.x + 0.01)} ${fx(a.y)}`;
  if (pts.length === 2) return `M${fx(a.x)} ${fx(a.y)}L${fx(pts[1]!.x)} ${fx(pts[1]!.y)}`;
  let d = `M${fx(a.x)} ${fx(a.y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i]!;
    const n = pts[i + 1]!;
    d += `Q${fx(c.x)} ${fx(c.y)} ${fx((c.x + n.x) / 2)} ${fx((c.y + n.y) / 2)}`;
  }
  const last = pts[pts.length - 1]!;
  return `${d}L${fx(last.x)} ${fx(last.y)}`;
}

/** Đường đa giác khép kín (đầu mũi tên…). */
export function polygonPath(pts: readonly Pt[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${fx(p.x)} ${fx(p.y)}`).join('') + 'Z';
}

// ───────────────────────────── Di chuyển / đổi cỡ ─────────────────────────────

export type Handle = 'nw' | 'ne' | 'sw' | 'se';

/**
 * Kéo góc `handle` của hình chữ nhật thêm (dx, dy). Cạnh đối diện đứng yên; không nhỏ hơn `min`.
 * `keepAspect`: giữ tỉ lệ (ảnh) — lấy theo chiều thay đổi nhiều hơn.
 */
export function resizeBox(o: Box, handle: Handle, dx: number, dy: number, keepAspect: boolean, min = 2): Box {
  const left = handle === 'nw' || handle === 'sw';
  const top = handle === 'nw' || handle === 'ne';
  let w = Math.max(min, o.w + (left ? -dx : dx));
  let h = Math.max(min, o.h + (top ? -dy : dy));
  if (keepAspect && o.w > 0 && o.h > 0) {
    const ratio = o.w / o.h;
    if (Math.abs(w / o.w - 1) >= Math.abs(h / o.h - 1)) h = w / ratio;
    else w = h * ratio;
    if (w < min || h < min) {
      const k = Math.max(min / w, min / h);
      w *= k;
      h *= k;
    }
  }
  return { x: left ? o.x + o.w - w : o.x, y: top ? o.y + o.h - h : o.y, w, h };
}

/** Dời đối tượng (dx, dy). */
export function moveObj<T extends EditObj>(o: T, dx: number, dy: number): T {
  switch (o.type) {
    case 'line':
    case 'arrow':
      return { ...o, x1: o.x1 + dx, y1: o.y1 + dy, x2: o.x2 + dx, y2: o.y2 + dy };
    case 'pen':
      return { ...o, pts: o.pts.map((v, i) => v + (i % 2 ? dy : dx)) };
    default:
      return { ...o, x: o.x + dx, y: o.y + dy };
  }
}

/** Kích thước khối chữ (cần chiều rộng dòng dài nhất đo từ giao diện). */
export function textBox(o: TextObj, maxLineWidth: number): Box {
  const lines = Math.max(1, o.text.split('\n').length);
  return { x: o.x, y: o.y, w: Math.max(maxLineWidth, o.size * 0.5), h: lines * LINE_HEIGHT * o.size };
}

/** Khung bao đối tượng (khối chữ cần `textWidth`). */
export function bbox(o: EditObj, textWidth = 0): Box {
  switch (o.type) {
    case 'text':
      return textBox(o, textWidth);
    case 'line':
    case 'arrow':
      return normRect(o.x1, o.y1, o.x2, o.y2);
    case 'pen': {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (let i = 0; i + 1 < o.pts.length; i += 2) {
        x0 = Math.min(x0, o.pts[i]!);
        x1 = Math.max(x1, o.pts[i]!);
        y0 = Math.min(y0, o.pts[i + 1]!);
        y1 = Math.max(y1, o.pts[i + 1]!);
      }
      return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: 0, h: 0 };
    }
    default:
      return { x: o.x, y: o.y, w: o.w, h: o.h };
  }
}

/** Vị trí + kích thước ảnh mới chèn: giữ tỉ lệ, rộng tối đa 40% trang / cao tối đa 40%, căn giữa (hoặc quanh điểm). */
export function placeImage(imgW: number, imgH: number, pageW: number, pageH: number, at?: Pt): Box {
  const k = Math.min((pageW * 0.4) / imgW, (pageH * 0.4) / imgH, 1);
  const w = Math.max(4, imgW * k);
  const h = Math.max(4, imgH * k);
  const cx = at?.x ?? pageW / 2;
  const cy = at?.y ?? pageH / 2;
  return {
    x: Math.min(Math.max(0, cx - w / 2), Math.max(0, pageW - w)),
    y: Math.min(Math.max(0, cy - h / 2), Math.max(0, pageH - h)),
    w,
    h,
  };
}

// ───────────────────────────── Lịch sử hoàn tác ─────────────────────────────

export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  /** Khoá gộp thao tác: nhiều lần sửa liên tiếp cùng khoá (gõ chữ, đổi màu…) chỉ tính một bước hoàn tác. */
  key: string | null;
}

export type HistAction<T> =
  | { type: 'apply'; next: T; key?: string }
  /** Cập nhật tạm (đang kéo), không ghi lịch sử. */
  | { type: 'preview'; next: T }
  /** Kết thúc thao tác kéo: ghi `base` (trạng thái trước khi kéo) vào lịch sử, giữ hiện tại = `next`. */
  | { type: 'commit'; base: T; next: T }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; next: T };

export function histInit<T>(present: T): History<T> {
  return { past: [], present, future: [], key: null };
}

const pushPast = <T>(past: T[], v: T) => (past.length >= HISTORY_MAX ? [...past.slice(past.length - HISTORY_MAX + 1), v] : [...past, v]);

export function histReduce<T>(h: History<T>, a: HistAction<T>): History<T> {
  switch (a.type) {
    case 'apply':
      if (a.next === h.present) return h;
      if (a.key && a.key === h.key) return { ...h, present: a.next, future: [] };
      return { past: pushPast(h.past, h.present), present: a.next, future: [], key: a.key ?? null };
    case 'preview':
      return { ...h, present: a.next };
    case 'commit':
      if (a.base === a.next) return { ...h, present: a.next };
      return { past: pushPast(h.past, a.base), present: a.next, future: [], key: null };
    case 'undo': {
      if (!h.past.length) return h;
      const prev = h.past[h.past.length - 1]!;
      return { past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future], key: null };
    }
    case 'redo': {
      if (!h.future.length) return h;
      const [next, ...rest] = h.future;
      return { past: pushPast(h.past, h.present), present: next!, future: rest, key: null };
    }
    case 'reset':
      return histInit(a.next);
  }
}

// ───────────────────────────── Kiểm tra dữ liệu (phía worker) ─────────────────────────────

const HEX = /^#[0-9a-f]{6}$/i;
const col = (v: unknown, d: string) => (typeof v === 'string' && HEX.test(v) ? v : d);
const fin = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const lim = (v: unknown, min: number, max: number, d = min) => Math.min(max, Math.max(min, fin(v, d)));
/** Toạ độ cho phép lệch ra ngoài trang một chút (kéo sát mép), nhưng không vô lý. */
const C = 1e5;
const xy = (v: unknown) => lim(v, -C, C, 0);

/**
 * Lọc + kẹp dữ liệu đối tượng nhận từ giao diện trước khi vẽ: bỏ đối tượng sai trang/sai ảnh/không hợp lệ,
 * kẹp số, màu sai → mặc định, cắt chữ quá dài, giới hạn số điểm nét vẽ.
 */
export function sanitizeObjects(list: unknown, pageCount: number, imageCount: number): EditObj[] {
  if (!Array.isArray(list)) return [];
  const out: EditObj[] = [];
  for (const raw of list.slice(0, MAX_OBJECTS)) {
    if (!raw || typeof raw !== 'object') continue;
    const o = raw as Record<string, unknown>;
    const page = o.page;
    if (typeof page !== 'number' || !Number.isInteger(page) || page < 0 || page >= pageCount) continue;
    const id = fin(o.id);
    switch (o.type) {
      case 'text': {
        const text = typeof o.text === 'string' ? o.text.slice(0, TEXT_MAX_CHARS) : '';
        if (!text.trim()) continue;
        out.push({
          id,
          page,
          type: 'text',
          x: xy(o.x),
          y: xy(o.y),
          text,
          size: lim(o.size, 4, 200, 14),
          color: col(o.color, '#000000'),
          bold: o.bold === true,
        });
        break;
      }
      case 'image': {
        const img = o.img;
        if (typeof img !== 'number' || !Number.isInteger(img) || img < 0 || img >= imageCount) continue;
        const w = lim(o.w, 0, C);
        const h = lim(o.h, 0, C);
        if (w < 0.5 || h < 0.5) continue;
        out.push({ id, page, type: 'image', x: xy(o.x), y: xy(o.y), w, h, img });
        break;
      }
      case 'rect': {
        const w = lim(o.w, 0, C);
        const h = lim(o.h, 0, C);
        const strokeWidth = lim(o.strokeWidth, 0, 50);
        const fill = o.fill == null ? null : col(o.fill, '#ffffff');
        if (w < 0.5 || h < 0.5 || (!fill && strokeWidth <= 0)) continue;
        out.push({ id, page, type: 'rect', x: xy(o.x), y: xy(o.y), w, h, stroke: col(o.stroke, '#000000'), strokeWidth, fill });
        break;
      }
      case 'highlight': {
        const w = lim(o.w, 0, C);
        const h = lim(o.h, 0, C);
        if (w < 0.5 || h < 0.5) continue;
        out.push({ id, page, type: 'highlight', x: xy(o.x), y: xy(o.y), w, h, color: col(o.color, '#fde047') });
        break;
      }
      case 'line':
      case 'arrow':
        out.push({
          id,
          page,
          type: o.type,
          x1: xy(o.x1),
          y1: xy(o.y1),
          x2: xy(o.x2),
          y2: xy(o.y2),
          color: col(o.color, '#000000'),
          width: lim(o.width, 0.25, 50, 2),
        });
        break;
      case 'pen': {
        if (!Array.isArray(o.pts)) continue;
        const pts = (o.pts as unknown[]).slice(0, MAX_PEN_COORDS).map(xy);
        if (pts.length % 2) pts.pop();
        if (pts.length < 2) continue;
        out.push({ id, page, type: 'pen', pts, color: col(o.color, '#000000'), width: lim(o.width, 0.25, 50, 2) });
        break;
      }
    }
  }
  return out;
}

/** Gom lại các ảnh thật sự được dùng: trả về thứ tự ảnh cần gửi + bảng đổi chỉ số cũ → mới. */
export function compactImageRefs(objs: readonly EditObj[]): { order: number[]; map: Map<number, number> } {
  const map = new Map<number, number>();
  const order: number[] = [];
  for (const o of objs) {
    if (o.type !== 'image' || map.has(o.img)) continue;
    map.set(o.img, order.length);
    order.push(o.img);
  }
  return { order, map };
}

/** Số đối tượng trên mỗi trang. */
export function countByPage(objs: readonly EditObj[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const o of objs) m.set(o.page, (m.get(o.page) ?? 0) + 1);
  return m;
}
