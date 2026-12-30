/**
 * Bộ đọc .xlsx tối giản (chỉ những gì cần để IN bảng tính ra PDF), chạy được trong trình duyệt và Node (test):
 * - workbook.xml (+ rels): danh sách trang tính, trang ẩn, hệ ngày 1904, vùng in / dòng lặp lại (definedName).
 * - sharedStrings.xml: chuỗi dùng chung, kể cả chữ nhiều định dạng (rich text runs), bỏ phần phiên âm (rPh).
 * - styles.xml (+ theme): định dạng số (numFmts), font (đậm/nghiêng/cỡ/màu), màu nền, viền, căn lề, xuống dòng.
 * - sheetN.xml: giá trị ô (số, chuỗi, chuỗi nội tuyến, đúng/sai, lỗi, ngày ISO, GIÁ TRỊ ĐÃ TÍNH của công thức trong <v>),
 *   độ rộng cột, chiều cao dòng, dòng/cột ẩn, ô gộp, ngắt trang thủ công, hướng giấy, ẩn đường lưới.
 * Không tính lại công thức (dùng giá trị Excel đã lưu sẵn trong file).
 */
import {
  attrLocal,
  child,
  children,
  decodeOoxmlEscapes,
  find,
  parseXml,
  path,
  scanXml,
  type XmlNode,
} from '@/lib/office/xml';
import { getPart, OfficeError, resolvePart, unzipOffice, utf8 } from '@/lib/office/zip';

export type RGB = [number, number, number];

export interface CellStyle {
  numFmt: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  /** Cỡ chữ, pt. */
  size: number;
  color?: RGB;
  fill?: RGB;
  hAlign: 'general' | 'left' | 'center' | 'right' | 'fill' | 'justify' | 'centerContinuous' | 'distributed';
  vAlign: 'top' | 'center' | 'bottom';
  wrap: boolean;
  shrink: boolean;
  indent: number;
  /** Độ dày viền (pt, 0 = không viền) các cạnh trái/phải/trên/dưới. */
  border: { l: number; r: number; t: number; b: number };
}

export type CellValue =
  { t: 'n'; v: number } | { t: 's'; v: string } | { t: 'b'; v: boolean } | { t: 'e'; v: string };

export interface Cell {
  /** Chỉ số kiểu (cellXfs). */
  s: number;
  value?: CellValue;
}

/** Vùng ô, chỉ số từ 0, bao gồm cả hai đầu. */
export interface Range {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export interface Sheet {
  name: string;
  hidden: boolean;
  /** Độ rộng cột theo "số ký tự" của Excel (đã gồm phần đệm), theo chỉ số cột. */
  colWidths: Map<number, number>;
  hiddenCols: Set<number>;
  defaultColWidth: number;
  /** Chiều cao dòng (pt) theo chỉ số dòng; chỉ có khi file ghi rõ. */
  rowHeights: Map<number, { ht: number; custom: boolean }>;
  hiddenRows: Set<number>;
  defaultRowHeight: number;
  /** Ô theo dòng → cột. */
  rows: Map<number, Map<number, Cell>>;
  merges: Range[];
  /** Ngắt trang thủ công: ngắt SAU dòng (chỉ số từ 0). */
  rowBreaks: Set<number>;
  orientation?: 'portrait' | 'landscape';
  showGridLines: boolean;
  printArea?: Range;
  /** Các dòng lặp lại đầu mỗi trang (Print Titles). */
  titleRows?: [number, number];
  cellCount: number;
}

export interface Workbook {
  sheets: Sheet[];
  styles: CellStyle[];
  date1904: boolean;
}

/** Số ô tối đa đọc từ một file (tránh treo tab với bảng tính khổng lồ). */
export const MAX_CELLS = 1_500_000;

const DEFAULT_STYLE: CellStyle = {
  numFmt: 'General',
  bold: false,
  italic: false,
  underline: false,
  size: 11,
  hAlign: 'general',
  vAlign: 'bottom',
  wrap: false,
  shrink: false,
  indent: 0,
  border: { l: 0, r: 0, t: 0, b: 0 },
};

export const defaultStyle = (): CellStyle => ({ ...DEFAULT_STYLE, border: { ...DEFAULT_STYLE.border } });

/* ───────────── Toạ độ ô ───────────── */

/** "A" → 0, "Z" → 25, "AA" → 26. */
export function colIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) {
    const c = ch.charCodeAt(0);
    if (c < 65 || c > 90) break;
    n = n * 26 + (c - 64);
  }
  return n - 1;
}

/** "B3" → { r: 2, c: 1 }; "$B$3" cũng được. */
export function parseRef(ref: string): { r: number; c: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(ref.trim());
  if (!m) return null;
  return { r: Number(m[2]) - 1, c: colIndex(m[1]!) };
}

/** "A1:C5" → Range; "A1" → ô đơn. */
export function parseRange(ref: string): Range | null {
  const [a, b] = ref.split(':');
  const p = parseRef(a ?? '');
  const q = parseRef(b ?? a ?? '');
  if (!p || !q) return null;
  return { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) };
}

/* ───────────── Màu ───────────── */

/** Bảng màu "indexed" mặc định của Excel (0–63). */
const INDEXED =
  '000000FFFFFFFF000000FF000000FFFFFF00FF00FF00FFFF000000FFFFFFFF000000FF000000FFFFFF00FF00FF00FFFF800000008000000080808000800080008080C0C0C0808080' +
  '9999FF993366FFFFCCCCFFFF660066FF8080' +
  '0066CCCCCCFF000080FF00FFFFFF0000FFFF800080800000008080' +
  '0000FF00CCFFCCFFFFCCFFCCFFFF99' +
  '99CCFFFF99CCCC99FFFFCC993366FF33CCCC99CC00FFCC00FF9900FF6600666699969696003366339966003300333300993300993366333399333333';

export function hexRgb(hex: string): RGB | undefined {
  const h = hex.length === 8 ? hex.slice(2) : hex;
  if (!/^[0-9a-f]{6}$/i.test(h)) return undefined;
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Áp "tint" (−1..1) của Excel lên độ sáng HSL. */
export function applyTint([r, g, b]: RGB, tint: number): RGB {
  if (!tint) return [r, g, b];
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
    h /= 6;
  }
  l = tint < 0 ? l * (1 + tint) : l * (1 - tint) + tint;
  const hue = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue(p, q, h + 1 / 3) * 255),
    Math.round(hue(p, q, h) * 255),
    Math.round(hue(p, q, h - 1 / 3) * 255),
  ];
}

/** Đọc màu theme (theme1.xml) theo thứ tự chỉ số Excel: lt1, dk1, lt2, dk2, accent1–6, hlink, folHlink. */
export function parseThemeColors(xml: string): RGB[] {
  if (!xml) return [];
  const scheme = find(parseXml(xml), 'clrScheme');
  if (!scheme) return [];
  const get = (name: string): RGB => {
    const n = child(scheme, name);
    const c = n?.children[0];
    const hex = c?.attrs.lastClr ?? c?.attrs.val ?? '000000';
    return hexRgb(hex) ?? [0, 0, 0];
  };
  return [
    'lt1',
    'dk1',
    'lt2',
    'dk2',
    'accent1',
    'accent2',
    'accent3',
    'accent4',
    'accent5',
    'accent6',
    'hlink',
    'folHlink',
  ].map(get);
}

function readColor(n: XmlNode | undefined, theme: RGB[]): RGB | undefined {
  if (!n) return undefined;
  const a = n.attrs;
  let c: RGB | undefined;
  if (a.rgb) c = hexRgb(a.rgb);
  else if (a.theme != null) c = theme[Number(a.theme)];
  else if (a.indexed != null) {
    const i = Number(a.indexed);
    if (i >= 0 && i < 64) c = hexRgb(INDEXED.slice(i * 6, i * 6 + 6));
  }
  if (!c) return undefined;
  return a.tint ? applyTint(c, Number(a.tint) || 0) : c;
}

/* ───────────── Kiểu ô (styles.xml) ───────────── */

const BUILTIN_FMT: Record<number, string> = {
  0: 'General',
  1: '0',
  2: '0.00',
  3: '#,##0',
  4: '#,##0.00',
  5: '#,##0 ;(#,##0)',
  6: '#,##0 ;[Red](#,##0)',
  7: '#,##0.00;(#,##0.00)',
  8: '#,##0.00;[Red](#,##0.00)',
  9: '0%',
  10: '0.00%',
  11: '0.00E+00',
  12: '# ?/?',
  13: '# ??/??',
  14: 'm/d/yyyy',
  15: 'd-mmm-yy',
  16: 'd-mmm',
  17: 'mmm-yy',
  18: 'h:mm AM/PM',
  19: 'h:mm:ss AM/PM',
  20: 'h:mm',
  21: 'h:mm:ss',
  22: 'm/d/yyyy h:mm',
  37: '#,##0 ;(#,##0)',
  38: '#,##0 ;[Red](#,##0)',
  39: '#,##0.00;(#,##0.00)',
  40: '#,##0.00;[Red](#,##0.00)',
  41: '_(* #,##0_);_(* (#,##0);_(* "-"_);_(@_)',
  42: '_("$"* #,##0_);_("$"* (#,##0);_("$"* "-"_);_(@_)',
  43: '_(* #,##0.00_);_(* (#,##0.00);_(* "-"??_);_(@_)',
  44: '_("$"* #,##0.00_);_("$"* (#,##0.00);_("$"* "-"??_);_(@_)',
  45: 'mm:ss',
  46: '[h]:mm:ss',
  47: 'mm:ss.0',
  48: '##0.0E+0',
  49: '@',
};

/** Mã định dạng ngày "ngắn" phụ thuộc cài đặt vùng của máy (ID 14, 22) — đánh dấu để định dạng theo ngôn ngữ. */
export const LOCALE_DATE = '\u0001date';
export const LOCALE_DATETIME = '\u0001datetime';

function builtinFmt(id: number): string {
  if (id === 14) return LOCALE_DATE;
  if (id === 22) return LOCALE_DATETIME;
  // 27–36, 50–58: định dạng ngày theo vùng Đông Á → coi như ngày ngắn
  if ((id >= 27 && id <= 36) || (id >= 50 && id <= 58)) return LOCALE_DATE;
  return BUILTIN_FMT[id] ?? 'General';
}

const BORDER_W: Record<string, number> = {
  thin: 0.5,
  hair: 0.3,
  dotted: 0.4,
  dashed: 0.5,
  dashDot: 0.5,
  dashDotDot: 0.5,
  mediumDashed: 1,
  mediumDashDot: 1,
  mediumDashDotDot: 1,
  slantDashDot: 1,
  medium: 1,
  double: 1.2,
  thick: 1.5,
};

export function parseStyles(xml: string, theme: RGB[]): CellStyle[] {
  if (!xml) return [defaultStyle()];
  const root = find(parseXml(xml), 'styleSheet') ?? parseXml(xml);
  const numFmts = new Map<number, string>();
  for (const n of children(child(root, 'numFmts'), 'numFmt'))
    numFmts.set(Number(n.attrs.numFmtId), n.attrs.formatCode ?? 'General');

  const fonts = children(child(root, 'fonts'), 'font').map((f) => {
    const sz = Number(child(f, 'sz')?.attrs.val);
    const flag = (name: string) => {
      const n = child(f, name);
      return !!n && n.attrs.val !== '0' && n.attrs.val !== 'false' && n.attrs.val !== 'none';
    };
    return {
      bold: flag('b'),
      italic: flag('i'),
      underline: flag('u'),
      size: Number.isFinite(sz) && sz > 0 ? sz : 11,
      color: readColor(child(f, 'color'), theme),
    };
  });

  const fills = children(child(root, 'fills'), 'fill').map((f) => {
    const p = child(f, 'patternFill');
    if (!p || !p.attrs.patternType || p.attrs.patternType === 'none') return undefined;
    // "solid" dùng fgColor; mẫu hoa văn khác → lấy màu nền xấp xỉ
    return readColor(child(p, 'fgColor'), theme) ?? readColor(child(p, 'bgColor'), theme);
  });

  const borders = children(child(root, 'borders'), 'border').map((b) => {
    const w = (name: string) => {
      const n = child(b, name);
      const st = n?.attrs.style;
      return st && st !== 'none' ? (BORDER_W[st] ?? 0.5) : 0;
    };
    return { l: w('left') || w('start'), r: w('right') || w('end'), t: w('top'), b: w('bottom') };
  });

  const xfs = children(child(root, 'cellXfs'), 'xf');
  if (!xfs.length) return [defaultStyle()];
  return xfs.map((xf) => {
    const a = xf.attrs;
    const id = Number(a.numFmtId ?? 0);
    const font = fonts[Number(a.fontId ?? 0)];
    const al = child(xf, 'alignment')?.attrs ?? {};
    const h = al.horizontal as CellStyle['hAlign'] | undefined;
    const v = al.vertical;
    const st: CellStyle = {
      numFmt: numFmts.get(id) ?? builtinFmt(id),
      bold: font?.bold ?? false,
      italic: font?.italic ?? false,
      underline: font?.underline ?? false,
      size: font?.size ?? 11,
      color: font?.color,
      fill: fills[Number(a.fillId ?? 0)],
      hAlign:
        h && ['left', 'center', 'right', 'fill', 'justify', 'centerContinuous', 'distributed'].includes(h)
          ? h
          : 'general',
      vAlign:
        v === 'top' ? 'top' : v === 'center' || v === 'distributed' || v === 'justify' ? 'center' : 'bottom',
      wrap: al.wrapText === '1' || al.wrapText === 'true',
      shrink: al.shrinkToFit === '1' || al.shrinkToFit === 'true',
      indent: Number(al.indent ?? 0) || 0,
      border: { ...(borders[Number(a.borderId ?? 0)] ?? { l: 0, r: 0, t: 0, b: 0 }) },
    };
    return st;
  });
}

/* ───────────── Chuỗi dùng chung ───────────── */

/** Đọc sharedStrings.xml: mỗi <si> là nối các <t> (bỏ <rPh> — phiên âm tiếng Nhật). */
export function parseSharedStrings(xml: string): string[] {
  const out: string[] = [];
  if (!xml) return out;
  let cur: string | null = null;
  let inT = false;
  let rph = 0;
  scanXml(xml, {
    open(name, _a, self) {
      if (name === 'si') cur = '';
      else if (name === 'rPh') rph++;
      else if (name === 't' && !self) inT = true;
    },
    close(name) {
      if (name === 'si') {
        out.push(decodeOoxmlEscapes(cur ?? ''));
        cur = null;
      } else if (name === 'rPh') rph = Math.max(0, rph - 1);
      else if (name === 't') inT = false;
    },
    text(t) {
      if (inT && cur != null && !rph) cur += t;
    },
  });
  return out;
}

/* ───────────── Trang tính ───────────── */

export function newSheet(name: string, hidden = false): Sheet {
  return {
    name,
    hidden,
    colWidths: new Map(),
    hiddenCols: new Set(),
    defaultColWidth: 9.140625,
    rowHeights: new Map(),
    hiddenRows: new Set(),
    defaultRowHeight: 15,
    rows: new Map(),
    merges: [],
    rowBreaks: new Set(),
    showGridLines: true,
    cellCount: 0,
  };
}

const truthy = (v: string | undefined) => v === '1' || v === 'true';

/** Đọc XML một trang tính (duyệt SAX — nhanh với sheet lớn). `budget` = số ô còn được phép đọc. */
export function parseSheet(xml: string, sheet: Sheet, shared: string[], budget = MAX_CELLS): Sheet {
  let row = -1;
  let nextRow = 0;
  let nextCol = 0;
  let cell: { r: number; c: number; s: number; t: string } | null = null;
  let buf = '';
  let collect: 'v' | 't' | null = null;
  let inIs = false;
  let rph = 0;
  let inline = '';
  let v: string | null = null;
  let inRowBreaks = false;

  scanXml(xml, {
    open(name, a, self) {
      switch (name) {
        case 'sheetFormatPr': {
          const dw = Number(a.defaultColWidth);
          if (dw > 0) sheet.defaultColWidth = dw;
          else if (Number(a.baseColWidth) > 0) sheet.defaultColWidth = Number(a.baseColWidth) + 5 / 7 + 0.43;
          const dh = Number(a.defaultRowHeight);
          if (dh > 0) sheet.defaultRowHeight = dh;
          break;
        }
        case 'sheetView':
          if (a.showGridLines === '0' || a.showGridLines === 'false') sheet.showGridLines = false;
          break;
        case 'col': {
          const min = Number(a.min) - 1;
          const max = Math.min(Number(a.max) - 1, min + 16_384);
          if (!(min >= 0) || !(max >= min)) break;
          const w = Number(a.width);
          for (let c = min; c <= max; c++) {
            if (Number.isFinite(w) && w >= 0) sheet.colWidths.set(c, w);
            if (truthy(a.hidden)) sheet.hiddenCols.add(c);
          }
          break;
        }
        case 'row': {
          row = a.r ? Number(a.r) - 1 : nextRow;
          if (!(row >= 0)) row = nextRow;
          nextRow = row + 1;
          nextCol = 0;
          if (truthy(a.hidden)) sheet.hiddenRows.add(row);
          const ht = Number(a.ht);
          if (a.ht && ht >= 0) sheet.rowHeights.set(row, { ht, custom: truthy(a.customHeight) });
          break;
        }
        case 'c': {
          const ref = a.r ? parseRef(a.r) : null;
          const r = ref ? ref.r : Math.max(0, row);
          const c = ref ? ref.c : nextCol;
          nextCol = c + 1;
          cell = { r, c, s: Number(a.s ?? 0) || 0, t: a.t ?? 'n' };
          v = null;
          inline = '';
          if (self) finishCell();
          break;
        }
        case 'v':
          if (cell && !self) {
            collect = 'v';
            buf = '';
          }
          break;
        case 'is':
          inIs = true;
          break;
        case 'rPh':
          rph++;
          break;
        case 't':
          if (inIs && !self) {
            collect = 't';
            buf = '';
          }
          break;
        case 'mergeCell': {
          const rg = a.ref ? parseRange(a.ref) : null;
          if (rg && (rg.r2 > rg.r1 || rg.c2 > rg.c1)) sheet.merges.push(rg);
          break;
        }
        case 'rowBreaks':
          inRowBreaks = true;
          break;
        case 'brk':
          if (inRowBreaks && a.id) sheet.rowBreaks.add(Number(a.id) - 1);
          break;
        case 'pageSetup':
          if (a.orientation === 'landscape' || a.orientation === 'portrait')
            sheet.orientation = a.orientation;
          break;
      }
    },
    close(name) {
      if (name === 'v' && collect === 'v') {
        v = buf;
        collect = null;
      } else if (name === 't' && collect === 't') {
        if (!rph) inline += buf;
        collect = null;
      } else if (name === 'rPh') rph = Math.max(0, rph - 1);
      else if (name === 'is') inIs = false;
      else if (name === 'c' && cell) finishCell();
      else if (name === 'rowBreaks') inRowBreaks = false;
    },
    text(t) {
      if (collect) buf += t;
    },
  });

  function finishCell() {
    const c = cell;
    cell = null;
    if (!c) return;
    let value: CellValue | undefined;
    switch (c.t) {
      case 's': {
        const i = Number(v);
        if (v != null && Number.isInteger(i)) value = { t: 's', v: shared[i] ?? '' };
        break;
      }
      case 'inlineStr':
        value = { t: 's', v: decodeOoxmlEscapes(inline) };
        break;
      case 'str':
        if (v != null) value = { t: 's', v: decodeOoxmlEscapes(v) };
        break;
      case 'b':
        if (v != null) value = { t: 'b', v: v.trim() === '1' || v.trim().toLowerCase() === 'true' };
        break;
      case 'e':
        if (v != null) value = { t: 'e', v: v.trim() };
        break;
      case 'd': {
        // Ngày dạng ISO 8601 → số sê-ri ngày của Excel (hệ 1900)
        const ms = v ? Date.parse(v.trim()) : NaN;
        if (Number.isFinite(ms)) value = { t: 'n', v: ms / 86_400_000 + 25_569 };
        break;
      }
      default: {
        const n = v != null && v.trim() !== '' ? Number(v) : NaN;
        if (Number.isFinite(n)) value = { t: 'n', v: n };
      }
    }
    if (!value && !c.s) return; // ô trống không có định dạng → bỏ
    if (++sheet.cellCount > budget) throw new OfficeError('tooLarge', 'cells');
    let rowMap = sheet.rows.get(c.r);
    if (!rowMap) sheet.rows.set(c.r, (rowMap = new Map()));
    rowMap.set(c.c, value ? { s: c.s, value } : { s: c.s });
  }

  return sheet;
}

/* ───────────── Workbook ───────────── */

/** "'Bảng 1'!$A$1:$H$40,'Bảng 1'!$J$1:$K$5" → phần vùng đầu tiên (bỏ tên trang). */
function firstAreaRef(text: string): string {
  const first = text.split(',')[0] ?? '';
  const i = first.lastIndexOf('!');
  return (i >= 0 ? first.slice(i + 1) : first).trim();
}

/** "$1:$2" → [0, 1] (dòng lặp lại). */
function parseRowSpan(ref: string): [number, number] | null {
  const m = /^\$?(\d+):\$?(\d+)$/.exec(ref);
  if (!m) return null;
  const a = Number(m[1]) - 1;
  const b = Number(m[2]) - 1;
  return a >= 0 && b >= a ? [a, b] : null;
}

/** Đọc toàn bộ workbook từ bytes .xlsx. Ném OfficeError khi file hỏng/quá lớn/có mật khẩu. */
export function readXlsx(bytes: Uint8Array): Workbook {
  const files = unzipOffice(bytes, (n) => {
    const l = n.toLowerCase();
    return (
      l === 'xl/workbook.xml' ||
      l === 'xl/_rels/workbook.xml.rels' ||
      l === 'xl/sharedstrings.xml' ||
      l === 'xl/styles.xml' ||
      l.startsWith('xl/theme/') ||
      (l.startsWith('xl/worksheets/') && l.endsWith('.xml')) ||
      l === '[content_types].xml'
    );
  });
  const wbXml = utf8(getPart(files, 'xl/workbook.xml'));
  if (!wbXml) throw new OfficeError('corrupt', 'workbook');
  const wb = find(parseXml(wbXml), 'workbook') ?? parseXml(wbXml);
  const date1904 = truthy(child(wb, 'workbookPr')?.attrs.date1904);

  // rels: rId → đường dẫn sheet
  const rels = new Map<string, string>();
  for (const r of children(
    find(parseXml(utf8(getPart(files, 'xl/_rels/workbook.xml.rels'))), 'Relationships'),
    'Relationship',
  )) {
    if (r.attrs.Id && r.attrs.Target) rels.set(r.attrs.Id, resolvePart('xl/', r.attrs.Target));
  }

  const themeName = [...files.keys()].find((k) => /^xl\/theme\/theme\d*\.xml$/i.test(k));
  const theme = parseThemeColors(themeName ? utf8(files.get(themeName)) : '');
  const styles = parseStyles(utf8(getPart(files, 'xl/styles.xml')), theme);
  const shared = parseSharedStrings(utf8(getPart(files, 'xl/sharedStrings.xml')));

  // Vùng in và dòng lặp lại (theo localSheetId = vị trí trang tính)
  const printAreas = new Map<number, Range>();
  const titles = new Map<number, [number, number]>();
  for (const dn of children(child(wb, 'definedNames'), 'definedName')) {
    const idx = Number(dn.attrs.localSheetId);
    if (!Number.isInteger(idx)) continue;
    if (dn.attrs.name === '_xlnm.Print_Area') {
      const rg = parseRange(firstAreaRef(dn.text));
      if (rg) printAreas.set(idx, rg);
    } else if (dn.attrs.name === '_xlnm.Print_Titles') {
      for (const part of dn.text.split(',')) {
        const span = parseRowSpan(firstAreaRef(part));
        if (span) titles.set(idx, span);
      }
    }
  }

  const sheets: Sheet[] = [];
  let budget = MAX_CELLS;
  children(path(wb, 'sheets'), 'sheet').forEach((s, i) => {
    const rid = attrLocal(s.attrs, 'id') ?? '';
    const target = rels.get(rid) ?? `xl/worksheets/sheet${i + 1}.xml`;
    const sheet = newSheet(
      s.attrs.name ?? `Sheet${i + 1}`,
      s.attrs.state === 'hidden' || s.attrs.state === 'veryHidden',
    );
    const xml = utf8(getPart(files, target));
    if (!xml) return; // biểu đồ (chartsheet) hoặc phần bị thiếu → bỏ qua
    parseSheet(xml, sheet, shared, budget);
    budget -= sheet.cellCount;
    const pa = printAreas.get(i);
    if (pa) sheet.printArea = pa;
    const tr = titles.get(i);
    if (tr) sheet.titleRows = tr;
    sheets.push(sheet);
  });
  if (!sheets.length) throw new OfficeError('empty');
  return { sheets, styles, date1904 };
}
