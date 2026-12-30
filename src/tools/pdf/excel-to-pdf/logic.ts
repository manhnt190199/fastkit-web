/**
 * Dàn trang bảng tính → danh sách lệnh vẽ cho từng trang PDF (hàm thuần, đo chữ qua tham số `measure` →
 * test được trong Node). Không phụ thuộc pdf-lib: xem ./pdf.ts để vẽ thật.
 *
 * - Vùng in: Print Area của file nếu có, nếu không là vùng có dữ liệu (bỏ dòng/cột ẩn).
 * - Cột: "vừa chiều ngang" (thu nhỏ cả bảng cho vừa khổ giấy) hoặc "chia trang" (giữ cỡ thật, cột thừa sang trang sau —
 *   thứ tự giống Excel: hết chiều dọc rồi mới sang phải).
 * - Dòng: ngắt trang theo chiều cao, theo ngắt trang thủ công; lặp lại dòng tiêu đề (Print Titles của file hoặc dòng đầu).
 * - Ô: chữ xuống dòng (wrap), căn trái/giữa/phải (General: số căn phải), chữ tràn sang ô trống bên cạnh như Excel,
 *   số quá rộng được thu nhỏ, ô gộp, màu nền, viền, đường lưới (tuỳ chọn).
 */
import { formatValue, type FormatOptions, type Formatted } from './numfmt';
import { defaultStyle, type CellStyle, type Range, type RGB, type Sheet, type Workbook } from './xlsx';

export type Measure = (text: string, size: number, bold: boolean) => number;

export interface LayoutOptions {
  /** Khổ giấy dọc (pt). */
  paperW: number;
  paperH: number;
  orientation: 'auto' | 'portrait' | 'landscape';
  fit: 'width' | 'split';
  gridlines: boolean;
  repeatHeader: boolean;
  /** Lề, pt. */
  margin: number;
  fmt: FormatOptions;
  /** Biến đổi chữ trước khi đo/vẽ (VD thay ký tự font không có). */
  sanitize?: (s: string) => string;
}

export interface FillRect {
  x: number;
  y: number;
  w: number;
  h: number;
  color: RGB;
}

export interface LineSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  color: RGB;
}

export interface TextItem {
  /** Hộp của ô (toạ độ từ góc trên-trái trang, pt). */
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  widths: number[];
  size: number;
  lineH: number;
  bold: boolean;
  underline: boolean;
  color: RGB;
  align: 'left' | 'center' | 'right';
  valign: 'top' | 'center' | 'bottom';
  /** Lề trong (pt) tính cả thụt lề. */
  padL: number;
  padR: number;
  clip: boolean;
}

export interface DrawPage {
  width: number;
  height: number;
  sheet: string;
  fills: FillRect[];
  lines: LineSeg[];
  texts: TextItem[];
}

/** Nunito rộng hơn Calibri (font mặc định của Excel) khoảng 8–10% → thu nhỏ chữ một chút cho gần bố cục gốc. */
export const FONT_ADJ = 0.92;
/** Chiều cao dòng chữ / cỡ chữ. */
export const LINE_H = 1.22;
const GRID: RGB = [200, 200, 200];
const BLACK: RGB = [0, 0, 0];

/** Độ rộng cột Excel (số ký tự, đã gồm đệm) → pt, theo công thức của Excel với chữ số rộng 7 px. */
export function colWidthPt(chars: number): number {
  if (!(chars > 0)) return 0;
  return Math.trunc(((256 * chars + Math.trunc(128 / 7)) / 256) * 7) * 0.75;
}

/** Ngắt dòng chữ theo độ rộng (từ dài hơn cả dòng bị cắt theo ký tự). */
export function wrapText(
  text: string,
  maxW: number,
  size: number,
  bold: boolean,
  measure: Measure,
  maxLines = 500,
): string[] {
  const out: string[] = [];
  const width = (s: string) => measure(s, size, bold);
  for (const para of text.split('\n')) {
    if (out.length >= maxLines) break;
    const words = para.split(/(?<=\s)/); // giữ khoảng trắng ở cuối mỗi từ
    let line = '';
    for (const word of words) {
      const cand = line + word;
      if (!line || width(cand.trimEnd()) <= maxW) {
        if (!line && width(word.trimEnd()) > maxW && maxW > 0) {
          // từ quá dài: cắt theo ký tự
          let chunk = '';
          for (const ch of word) {
            if (chunk && width(chunk + ch) > maxW) {
              out.push(chunk);
              chunk = '';
            }
            chunk += ch;
          }
          line = chunk;
        } else line = cand;
      } else {
        out.push(line.trimEnd());
        line = word;
        if (width(word.trimEnd()) > maxW && maxW > 0) {
          let chunk = '';
          for (const ch of word) {
            if (chunk && width(chunk + ch) > maxW) {
              out.push(chunk);
              chunk = '';
            }
            chunk += ch;
          }
          line = chunk;
        }
      }
    }
    out.push(line.trimEnd());
  }
  return out.slice(0, maxLines);
}

/** Văn bản hiển thị của một ô (đã định dạng số/ngày). */
export function cellDisplay(
  wb: Workbook,
  sheet: Sheet,
  r: number,
  c: number,
  fmt: FormatOptions,
): Formatted & { style: CellStyle; kind?: string } {
  const cell = sheet.rows.get(r)?.get(c);
  const style = wb.styles[cell?.s ?? 0] ?? wb.styles[0] ?? defaultStyle();
  if (!cell?.value) return { text: '', numeric: false, style };
  return { ...formatValue(cell.value, style.numFmt, fmt), style, kind: cell.value.t };
}

/** Vùng cần in: Print Area, hoặc khung bao các ô có nội dung (kèm ô gộp chứa chúng). null nếu trang trống. */
export function usedRange(wb: Workbook, sheet: Sheet, fmt: FormatOptions): Range | null {
  if (sheet.printArea) return sheet.printArea;
  let r1 = Infinity;
  let c1 = Infinity;
  let r2 = -1;
  let c2 = -1;
  for (const [r, row] of sheet.rows) {
    for (const [c, cell] of row) {
      if (!cell.value) continue;
      if (cell.value.t === 's' && !cell.value.v.trim()) continue;
      if (!cellDisplay(wb, sheet, r, c, fmt).text) continue;
      if (r < r1) r1 = r;
      if (r > r2) r2 = r;
      if (c < c1) c1 = c;
      if (c > c2) c2 = c;
    }
  }
  if (r2 < 0) return null;
  for (const m of sheet.merges) {
    if (m.r1 >= r1 && m.r1 <= r2 && m.c1 >= c1 && m.c1 <= c2) {
      r2 = Math.max(r2, m.r2);
      c2 = Math.max(c2, m.c2);
    }
  }
  return { r1, c1, r2, c2 };
}

interface Track {
  /** Chỉ số dòng/cột trong sheet. */
  i: number;
  /** Kích thước chưa thu nhỏ, pt. */
  size: number;
}

/** Bản đồ ô → chỉ số vùng gộp (giới hạn số ô để không tốn bộ nhớ với vùng gộp khổng lồ). */
function mergeIndex(sheet: Sheet, rg: Range): Map<number, number> {
  const map = new Map<number, number>();
  let budget = 2_000_000;
  sheet.merges.forEach((m, k) => {
    const r1 = Math.max(m.r1, rg.r1);
    const r2 = Math.min(m.r2, rg.r2);
    const c1 = Math.max(m.c1, rg.c1);
    const c2 = Math.min(m.c2, rg.c2);
    for (let r = r1; r <= r2 && budget > 0; r++)
      for (let c = c1; c <= c2 && budget > 0; c++, budget--) map.set(r * 20_000 + c, k);
  });
  return map;
}

const key = (r: number, c: number) => r * 20_000 + c;

/** Dàn trang một trang tính. Trả về [] nếu trang tính trống. */
export function layoutSheet(wb: Workbook, sheet: Sheet, o: LayoutOptions, measure: Measure): DrawPage[] {
  const rg = usedRange(wb, sheet, o.fmt);
  if (!rg) return [];
  const clean = o.sanitize ?? ((s: string) => s);
  const merges = mergeIndex(sheet, rg);
  const mergeAt = (r: number, c: number) => merges.get(key(r, c)) ?? -1;

  const dispCache = new Map<number, ReturnType<typeof cellDisplay>>();
  const disp = (r: number, c: number) => {
    const k = key(r, c);
    let d = dispCache.get(k);
    if (!d) {
      d = cellDisplay(wb, sheet, r, c, o.fmt);
      if (d.text) d = { ...d, text: clean(d.text) };
      dispCache.set(k, d);
    }
    return d;
  };

  // Cột hiển thị
  const cols: Track[] = [];
  for (let c = rg.c1; c <= rg.c2; c++) {
    if (sheet.hiddenCols.has(c)) continue;
    const w = colWidthPt(sheet.colWidths.get(c) ?? sheet.defaultColWidth);
    if (w > 0) cols.push({ i: c, size: w });
  }
  if (!cols.length) return [];
  const colW = new Map(cols.map((t) => [t.i, t.size]));

  // Dòng hiển thị (tự giãn dòng có chữ xuống dòng / chữ lớn nếu chiều cao không cố định)
  const rows: Track[] = [];
  for (let r = rg.r1; r <= rg.r2; r++) {
    if (sheet.hiddenRows.has(r)) continue;
    const given = sheet.rowHeights.get(r);
    let h = given ? given.ht : sheet.defaultRowHeight;
    if (!given?.custom) {
      const row = sheet.rows.get(r);
      if (row) {
        for (const [c, cell] of row) {
          if (!cell.value || !colW.has(c) || mergeAt(r, c) >= 0) continue;
          const d = disp(r, c);
          if (!d.text) continue;
          const size = d.style.size * FONT_ADJ;
          let n = 1;
          if (d.style.wrap)
            n = wrapText(d.text, Math.max(1, colW.get(c)! - 4), size, d.style.bold, measure, 60).length;
          h = Math.max(h, n * size * LINE_H + 3);
        }
      }
    }
    if (h > 0) rows.push({ i: r, size: Math.min(h, 2000) });
  }
  if (!rows.length) return [];

  // Hướng giấy + tỉ lệ
  const totalW = cols.reduce((s, t) => s + t.size, 0);
  const portraitAvail = o.paperW - 2 * o.margin;
  const landscape =
    o.orientation === 'landscape' ||
    (o.orientation === 'auto' &&
      (sheet.orientation ? sheet.orientation === 'landscape' : totalW > portraitAvail));
  const pageW = landscape ? o.paperH : o.paperW;
  const pageH = landscape ? o.paperW : o.paperH;
  const availW = pageW - 2 * o.margin;
  const availH = pageH - 2 * o.margin;
  const scale = o.fit === 'width' ? Math.min(1, availW / totalW) : 1;

  // Nhóm cột theo trang
  const chunks: Track[][] = [];
  if (o.fit === 'width') chunks.push(cols);
  else {
    let cur: Track[] = [];
    let w = 0;
    for (const t of cols) {
      if (cur.length && w + t.size * scale > availW + 0.01) {
        chunks.push(cur);
        cur = [];
        w = 0;
      }
      cur.push(t);
      w += t.size * scale;
    }
    if (cur.length) chunks.push(cur);
  }

  // Dòng tiêu đề lặp lại
  let header: Track[] = [];
  if (sheet.titleRows) {
    const [a, b] = sheet.titleRows;
    header = rows.filter((t) => t.i >= a && t.i <= b);
  } else if (o.repeatHeader && rows.length > 1) header = [rows[0]!];
  const headerH = header.reduce((s, t) => s + t.size * scale, 0);
  if (headerH > availH * 0.5) header = [];
  const headerSet = new Set(header.map((t) => t.i));

  // Ngắt trang theo dòng
  const rowPages: Track[][] = [];
  {
    let cur: Track[] = [];
    let h = 0;
    /** Số dòng thật trên trang (không tính dòng tiêu đề chèn lặp lại). */
    let body = 0;
    let forceBreak = false;
    for (const t of rows) {
      const th = t.size * scale;
      if (body > 0 && (forceBreak || h + th > availH + 0.01)) {
        rowPages.push(cur);
        cur = [];
        h = 0;
        body = 0;
        if (header.length && !headerSet.has(t.i)) {
          cur.push(...header);
          h = headerH;
        }
      }
      forceBreak = false;
      cur.push(t);
      body++;
      h += th;
      if (sheet.rowBreaks.has(t.i)) forceBreak = true;
    }
    if (cur.length) rowPages.push(cur);
  }

  const pages: DrawPage[] = [];
  for (const chunk of chunks) for (const rp of rowPages) pages.push(buildPage(chunk, rp));
  return pages;

  function buildPage(pcols: Track[], prows: Track[]): DrawPage {
    const page: DrawPage = {
      width: pageW,
      height: pageH,
      sheet: sheet.name,
      fills: [],
      lines: [],
      texts: [],
    };
    const xs: number[] = [];
    const ws: number[] = [];
    let x = o.margin;
    for (const t of pcols) {
      xs.push(x);
      ws.push(t.size * scale);
      x += t.size * scale;
    }
    const ys: number[] = [];
    const hs: number[] = [];
    let y = o.margin;
    for (const t of prows) {
      ys.push(y);
      hs.push(t.size * scale);
      y += t.size * scale;
    }
    const nC = pcols.length;
    const nR = prows.length;
    const colPos = new Map(pcols.map((t, k) => [t.i, k]));
    const rowPos = new Map(prows.map((t, k) => [t.i, k]));
    // Dòng tiêu đề lặp lại có thể không liền kề dòng tiếp theo → không coi là cùng vùng gộp qua ranh giới đó
    const mid = (j: number, k: number) => mergeAt(prows[j]!.i, pcols[k]!.i);

    // Hộp hiển thị (trên trang này) của một vùng gộp
    const mergeBox = (m: Range) => {
      let k1 = -1;
      let k2 = -1;
      let j1 = -1;
      let j2 = -1;
      for (let k = 0; k < nC; k++) {
        const c = pcols[k]!.i;
        if (c >= m.c1 && c <= m.c2) {
          if (k1 < 0) k1 = k;
          k2 = k;
        }
      }
      for (let j = 0; j < nR; j++) {
        const r = prows[j]!.i;
        if (r >= m.r1 && r <= m.r2) {
          if (j1 < 0) j1 = j;
          j2 = j;
        }
      }
      if (k1 < 0 || j1 < 0) return null;
      return {
        x: xs[k1]!,
        y: ys[j1]!,
        w: xs[k2]! + ws[k2]! - xs[k1]!,
        h: ys[j2]! + hs[j2]! - ys[j1]!,
        k1,
        k2,
        j1,
        j2,
      };
    };

    const doneMerge = new Set<number>();
    /** Ranh giới dọc bị chữ tràn che (không vẽ lưới): khoá j*nC + k (ranh giới bên trái cột k). */
    const overflowSkip = new Set<number>();
    const borders: LineSeg[] = [];
    const pad = Math.max(1, 2 * scale);

    for (let j = 0; j < nR; j++) {
      const r = prows[j]!.i;
      for (let k = 0; k < nC; k++) {
        const c = pcols[k]!.i;
        const mi = mergeAt(r, c);
        let box = { x: xs[k]!, y: ys[j]!, w: ws[k]!, h: hs[j]! };
        let d: ReturnType<typeof disp>;
        if (mi >= 0) {
          if (doneMerge.has(mi)) continue;
          doneMerge.add(mi);
          const m = sheet.merges[mi]!;
          const mb = mergeBox(m);
          if (!mb) continue;
          box = mb;
          // Chữ của ô gộp nằm ở ô đầu (trên-trái); chỉ vẽ khi ô đó thuộc trang này
          d = colPos.has(m.c1) && rowPos.has(m.r1) ? disp(m.r1, m.c1) : { ...disp(m.r1, m.c1), text: '' };
        } else d = disp(r, c);
        const st = d.style;

        if (st.fill) page.fills.push({ ...box, color: st.fill });
        const bw = (v: number) => Math.max(0.3, v * Math.max(scale, 0.5));
        const bc = BLACK;
        if (st.border.t)
          borders.push({ x1: box.x, y1: box.y, x2: box.x + box.w, y2: box.y, w: bw(st.border.t), color: bc });
        if (st.border.b)
          borders.push({
            x1: box.x,
            y1: box.y + box.h,
            x2: box.x + box.w,
            y2: box.y + box.h,
            w: bw(st.border.b),
            color: bc,
          });
        if (st.border.l)
          borders.push({ x1: box.x, y1: box.y, x2: box.x, y2: box.y + box.h, w: bw(st.border.l), color: bc });
        if (st.border.r)
          borders.push({
            x1: box.x + box.w,
            y1: box.y,
            x2: box.x + box.w,
            y2: box.y + box.h,
            w: bw(st.border.r),
            color: bc,
          });

        if (!d.text) continue;
        const size = Math.max(1, st.size * FONT_ADJ * scale);
        const indent = st.indent * 9 * scale;
        let align: TextItem['align'] =
          st.hAlign === 'general'
            ? d.numeric
              ? 'right'
              : d.kind === 'b' || d.kind === 'e'
                ? 'center'
                : 'left'
            : st.hAlign === 'center' || st.hAlign === 'centerContinuous' || st.hAlign === 'distributed'
              ? 'center'
              : st.hAlign === 'right'
                ? 'right'
                : 'left';
        if (d.numeric && st.hAlign === 'fill') align = 'right';
        const padL = pad + (align === 'left' ? indent : 0);
        const padR = pad + (align === 'right' ? indent : 0);
        let item: TextItem;
        if (st.wrap) {
          const lines = wrapText(d.text, Math.max(1, box.w - padL - padR), size, st.bold, measure);
          const widths = lines.map((l) => measure(l, size, st.bold));
          item = mkItem(box, lines, widths, size, st, d.color, align, padL, padR);
        } else {
          const line = d.text.replace(/\s*\n\s*/g, ' ');
          let s = size;
          let w = measure(line, s, st.bold);
          let avail = box.w - padL - padR;
          if (w > avail && (d.numeric || st.shrink)) {
            // Số quá rộng (Excel hiện ####): thu nhỏ chữ, tối thiểu 60%
            s = Math.max(size * (st.shrink ? 0.4 : 0.6), size * (avail / w));
            w = measure(line, s, st.bold);
          }
          if (w > avail && !d.numeric && mi < 0 && align !== 'center') {
            // Chữ tràn sang các ô trống liền kề (như Excel), che luôn đường lưới ở giữa
            const dir = align === 'left' ? 1 : -1;
            for (let kk = k + dir; kk >= 0 && kk < nC && w > avail; kk += dir) {
              const cc = pcols[kk]!.i;
              if (mergeAt(r, cc) >= 0 || disp(r, cc).text) break;
              overflowSkip.add(j * (nC + 1) + (dir > 0 ? kk : kk + 1));
              if (dir > 0) box = { ...box, w: box.w + ws[kk]! };
              else box = { ...box, x: xs[kk]!, w: box.w + ws[kk]! };
              avail += ws[kk]!;
            }
          }
          item = mkItem(box, [line], [w], s, st, d.color, align, padL, padR);
        }
        page.texts.push(item);
      }
    }

    // Đường lưới: ghép thành đoạn dài, bỏ phần nằm trong ô gộp và chỗ chữ tràn qua
    if (o.gridlines) {
      const gw = 0.35;
      // dọc: ranh giới k (0..nC)
      for (let k = 0; k <= nC; k++) {
        const gx = k < nC ? xs[k]! : xs[nC - 1]! + ws[nC - 1]!;
        let start = -1;
        for (let j = 0; j <= nR; j++) {
          let on = j < nR;
          if (on && k > 0 && k < nC) {
            const a = mid(j, k - 1);
            on = !(a >= 0 && a === mid(j, k)) && !overflowSkip.has(j * (nC + 1) + k);
          }
          if (on && start < 0) start = j;
          if (!on && start >= 0) {
            page.lines.push({
              x1: gx,
              y1: ys[start]!,
              x2: gx,
              y2: ys[j - 1]! + hs[j - 1]!,
              w: gw,
              color: GRID,
            });
            start = -1;
          }
        }
      }
      // ngang: ranh giới j (0..nR)
      for (let j = 0; j <= nR; j++) {
        const gy = j < nR ? ys[j]! : ys[nR - 1]! + hs[nR - 1]!;
        let start = -1;
        for (let k = 0; k <= nC; k++) {
          let on = k < nC;
          if (on && j > 0 && j < nR) {
            const a = mid(j - 1, k);
            on = !(a >= 0 && a === mid(j, k));
          }
          if (on && start < 0) start = k;
          if (!on && start >= 0) {
            page.lines.push({
              x1: xs[start]!,
              y1: gy,
              x2: xs[k - 1]! + ws[k - 1]!,
              y2: gy,
              w: gw,
              color: GRID,
            });
            start = -1;
          }
        }
      }
    }
    page.lines.push(...borders);
    return page;
  }
}

function mkItem(
  box: { x: number; y: number; w: number; h: number },
  lines: string[],
  widths: number[],
  size: number,
  st: CellStyle,
  color: RGB | undefined,
  align: TextItem['align'],
  padL: number,
  padR: number,
): TextItem {
  const lineH = size * LINE_H;
  const maxW = Math.max(0, ...widths);
  return {
    ...box,
    lines,
    widths,
    size,
    lineH,
    bold: st.bold,
    underline: st.underline,
    color: color ?? st.color ?? BLACK,
    align,
    valign: st.vAlign,
    padL,
    padR,
    clip: maxW > box.w - padL - padR + 0.5 || lines.length * lineH > box.h + 1,
  };
}

/** Vị trí đường chân chữ (baseline) của dòng thứ i trong ô, toạ độ từ trên xuống. */
export function baselineY(t: TextItem, i: number): number {
  const block = t.lines.length * t.lineH;
  const top =
    t.valign === 'top'
      ? t.y + 1
      : t.valign === 'center'
        ? t.y + (t.h - block) / 2
        : t.y + t.h - block - Math.min(1.5, t.h * 0.1);
  return top + i * t.lineH + t.size * 0.94;
}

/** Toạ độ x bắt đầu của dòng thứ i. */
export function lineX(t: TextItem, i: number): number {
  const w = t.widths[i] ?? 0;
  if (t.align === 'right') return t.x + t.w - t.padR - w;
  if (t.align === 'center') return t.x + (t.w - w) / 2;
  return t.x + t.padL;
}
