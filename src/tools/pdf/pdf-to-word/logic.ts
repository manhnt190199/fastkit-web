/**
 * PDF sang Word — phần thuần (test được trong Node): dựng lại dòng → đoạn văn từ các mẩu chữ của pdf.js,
 * nhận biết tiêu đề theo cỡ chữ, căn giữa/phải/đều, thụt lề, giãn dòng, rồi chuyển thành khối của bộ ghi .docx.
 *
 * Toạ độ dùng hệ "thiết bị" của viewport pdf.js ở scale 1: đơn vị point, gốc ở GÓC TRÊN TRÁI, y tăng
 * xuống dưới, đã tính /Rotate và CropBox. `y` của mẩu chữ là đường chân chữ (baseline).
 *
 * Đây là phép XẤP XỈ bố cục: PDF chỉ lưu từng mẩu chữ kèm toạ độ, không có khái niệm đoạn văn.
 */
import {
  contentBoxTwips,
  EMU_PER_TWIP,
  TWIP_PER_PT,
  type DocxAlign,
  type DocxBlock,
  type DocxPage,
  type DocxParagraph,
  type DocxRun,
} from '@/lib/ooxml/docx';

export type FontFamily = 'serif' | 'sans-serif' | 'monospace';

export interface WordPiece {
  str: string;
  /** Mép trái điểm bắt đầu chữ. */
  x: number;
  /** Đường chân chữ (y tăng xuống dưới). */
  y: number;
  /** Chiều dài mẩu chữ theo hướng viết. */
  w: number;
  /** Cỡ chữ (point). */
  size: number;
  bold?: boolean;
  italic?: boolean;
  family?: FontFamily;
  /** Chữ xoay / dọc (không nằm ngang trên trang hiển thị). */
  rotated?: boolean;
}

export type Matrix = readonly [number, number, number, number, number, number];

/** Nhân ma trận affine kiểu PDF (giống pdfjs Util.transform): kết quả = m1 × m2. */
export function mulMatrix(m1: Matrix, m2: Matrix): [number, number, number, number, number, number] {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

/**
 * Chuyển một text item của pdf.js sang mẩu chữ trong hệ thiết bị.
 * `viewport` = viewport.transform (scale 1), `item` = item.transform.
 */
export function toPiece(
  str: string,
  item: readonly number[],
  width: number,
  height: number,
  viewport: readonly number[],
  style: { bold?: boolean; italic?: boolean; family?: FontFamily } = {},
): WordPiece | null {
  if (item.length < 6 || viewport.length < 6) return null;
  const m = mulMatrix(viewport as unknown as Matrix, item as unknown as Matrix);
  const size = Math.hypot(m[2], m[3]) || Math.abs(height) || 0;
  if (!str || !(size > 0) || !Number.isFinite(m[4]) || !Number.isFinite(m[5])) return null;
  const rotated = !(m[0] > 0 && Math.abs(m[1]) <= Math.abs(m[0]) * 0.1);
  return { str, x: m[4], y: m[5], w: Math.max(0, width), size, rotated, ...style };
}

// ───────────────────────────── Dòng ─────────────────────────────

export interface WordLine {
  pieces: WordPiece[];
  x0: number;
  x1: number;
  y: number;
  /** Cỡ chữ chiếm nhiều ký tự nhất trong dòng. */
  size: number;
  rotated: boolean;
  runs: DocxRun[];
  text: string;
  /** Vị trí x (point) bắt đầu đoạn chữ sau mỗi tab — dùng làm điểm dừng tab trong Word. */
  tabs: number[];
}

const COMBINING = /^\p{M}/u;
const roundHalf = (n: number) => Math.round(n * 2) / 2;

/** Cỡ chữ chiếm nhiều ký tự nhất (mode có trọng số). */
function dominantSize(items: readonly { size: number; chars: number }[]): number {
  const count = new Map<number, number>();
  for (const it of items) count.set(roundHalf(it.size), (count.get(roundHalf(it.size)) ?? 0) + it.chars);
  let best = 0;
  let bestN = -1;
  for (const [s, n] of count) if (n > bestN || (n === bestN && s < best)) [best, bestN] = [s, n];
  return best || 12;
}

const styleKey = (r: DocxRun) => `${r.bold ? 1 : 0}${r.italic ? 1 : 0}|${r.sizeHalfPt ?? 0}|${r.font ?? ''}`;

/** Gộp các run liền nhau cùng định dạng. */
export function mergeRuns(runs: readonly DocxRun[]): DocxRun[] {
  const out: DocxRun[] = [];
  for (const r of runs) {
    if (!r.text) continue;
    const last = out[out.length - 1];
    if (last && styleKey(last) === styleKey(r)) last.text += r.text;
    else out.push({ ...r });
  }
  return out;
}

export const FAMILY_FONT: Record<FontFamily, string> = {
  serif: 'Times New Roman',
  'sans-serif': 'Arial',
  monospace: 'Courier New',
};

function finishLine(pieces: WordPiece[]): WordLine {
  const sorted = [...pieces].sort((a, b) => a.x - b.x);
  const first = sorted[0]!;
  const size = dominantSize(sorted.map((p) => ({ size: p.size, chars: p.str.length })));
  const runs: DocxRun[] = [];
  const tabs: number[] = [];
  let end = first.x;
  let text = '';
  for (let i = 0; i < sorted.length; i++) {
    const p = sorted[i]!;
    let sep = '';
    if (i > 0) {
      const gap = p.x - end;
      const s = Math.max(size, p.size);
      if (gap > 2.5 * s) {
        sep = '\t';
        tabs.push(p.x);
      } else if (gap > 0.18 * s && !/\s$/.test(text) && !/^\s/.test(p.str) && !COMBINING.test(p.str))
        sep = ' ';
    }
    const run: DocxRun = {
      text: p.str,
      bold: p.bold || undefined,
      italic: p.italic || undefined,
      sizeHalfPt: Math.round(p.size * 2),
      font: p.family ? FAMILY_FONT[p.family] : undefined,
    };
    const last = runs[runs.length - 1];
    // Dấu thanh/dấu mũ rời (ký tự tổ hợp) luôn dính vào chữ trước để chuẩn hoá NFC đúng
    if (last && (COMBINING.test(p.str) || styleKey(last) === styleKey(run))) last.text += sep + p.str;
    else {
      if (last && sep) last.text += sep;
      runs.push(run);
    }
    text += sep + p.str;
    end = Math.max(end, p.x + p.w);
  }
  for (const r of runs) r.text = r.text.normalize('NFC');
  // Baseline: lấy của mẩu có cỡ chữ chính (tránh chỉ số trên/dưới làm lệch)
  const main = sorted.find((p) => roundHalf(p.size) === size) ?? first;
  return {
    pieces: sorted,
    x0: first.x,
    x1: Math.max(...sorted.map((p) => p.x + p.w)),
    y: main.y,
    size,
    rotated: sorted.some((p) => p.rotated),
    runs: mergeRuns(runs),
    text: text.normalize('NFC'),
    tabs,
  };
}

/**
 * Ghép mẩu chữ thành dòng theo THỨ TỰ NỘI DUNG của PDF (thường là thứ tự đọc, kể cả văn bản nhiều cột):
 * mẩu mới thuộc dòng hiện tại nếu cùng đường chân chữ (lệch ≤ ½ cỡ chữ — cho phép chỉ số trên/dưới).
 */
export function buildLines(pieces: readonly WordPiece[]): WordLine[] {
  const lines: WordLine[] = [];
  let cur: WordPiece[] = [];
  let curY = 0;
  let curSize = 0;
  let curRot = false;
  const flush = () => {
    if (cur.length) lines.push(finishLine(cur));
    cur = [];
  };
  for (const p of pieces) {
    // Mẩu rỗng / chỉ có khoảng trắng: bỏ qua, khoảng cách giữa các chữ được suy ra từ toạ độ
    if (!p.str.trim()) continue;
    const same =
      cur.length > 0 && !p.rotated && !curRot && Math.abs(p.y - curY) <= 0.5 * Math.max(p.size, curSize);
    if (!same) {
      flush();
      curY = p.y;
      curSize = p.size;
      curRot = !!p.rotated;
    } else if (p.size > curSize) {
      curSize = p.size;
    }
    cur.push(p);
  }
  flush();
  return lines;
}

// ───────────────────────────── Đoạn văn ─────────────────────────────

export interface Bounds {
  left: number;
  right: number;
}

export interface WordPara {
  lines: WordLine[];
  level: 0 | 1 | 2 | 3;
  align: DocxAlign;
  /** Mép trái các dòng (sau dòng đầu). */
  leftX: number;
  /** Dòng đầu so với các dòng sau: dương = thụt vào, âm = treo. */
  firstLine: number;
  size: number;
  /** Khoảng cách baseline giữa các dòng (chỉ có khi ≥ 2 dòng). */
  lineGap: number | null;
}

/** Ký hiệu đầu mục danh sách: •, -, 1., 1), a), (2), IV. … */
export const BULLET = /^\s*(?:[•●○◦▪■□►▸‣⁃–—*·-]|\(?\d{1,3}[.)]|\(?[a-zA-Zđ][.)]|[IVXLC]{1,5}\.)\s/u;
const SENTENCE_END = /[.!?:;…)"”»]\s*$/u;

/** Mức tiêu đề theo cỡ chữ so với cỡ chữ thân bài. 0 = đoạn thường. */
export function headingLevel(size: number, body: number, textLength: number): 0 | 1 | 2 | 3 {
  if (textLength > 200 || !(body > 0)) return 0;
  const r = size / body;
  if (r >= 1.6) return 1;
  if (r >= 1.3) return 2;
  if (r >= 1.15) return 3;
  return 0;
}

export function isCentered(l: WordLine, b: Bounds): boolean {
  const width = b.right - b.left;
  if (width <= 0) return false;
  const mid = (l.x0 + l.x1) / 2;
  return (
    Math.abs(mid - (b.left + b.right) / 2) <= Math.max(l.size, width * 0.03) &&
    l.x0 - b.left > 1.5 * l.size &&
    b.right - l.x1 > 1.5 * l.size
  );
}

export function isRightAligned(l: WordLine, b: Bounds): boolean {
  const width = b.right - b.left;
  return Math.abs(l.x1 - b.right) <= l.size && l.x0 - b.left > 0.4 * width;
}

function lineAlign(l: WordLine, b: Bounds): DocxAlign {
  if (l.tabs.length) return 'left';
  if (isCentered(l, b)) return 'center';
  if (isRightAligned(l, b)) return 'right';
  return 'left';
}

function canMerge(p: WordPara, b: WordLine, bounds: Bounds, body: number): boolean {
  const a = p.lines[p.lines.length - 1]!;
  if (a.rotated || b.rotated || a.tabs.length || b.tabs.length) return false;
  const size = Math.max(a.size, b.size);
  if (Math.abs(a.size - b.size) > 0.15 * size) return false;
  if (headingLevel(b.size, body, b.text.length) !== p.level) return false;
  const dy = b.y - a.y;
  if (dy < 0.5 * size) return false;
  const maxDy = p.lineGap != null ? p.lineGap * 1.25 + 0.5 : size * 1.75;
  if (dy > maxDy) return false;
  if (BULLET.test(b.text)) return false;
  if (p.align === 'center' && isCentered(b, bounds)) return true;
  if (p.align === 'right' && isRightAligned(b, bounds)) return true;
  const tol = Math.max(0.6 * size, 2);
  if (Math.abs(b.x0 - p.leftX) > tol) {
    // Khối căn giữa/phải chỉ nhận thêm dòng thẳng mép trái với nó (thực chất là khối chữ trong một cột)
    if (p.lines.length > 1 || (p.align !== 'left' && p.align !== 'both')) return false;
    const d = a.x0 - b.x0;
    const firstIndent = d > tol && d < size * 8;
    const hanging = -d > tol && -d < size * 8 && BULLET.test(a.text);
    if (!firstIndent && !hanging) return false;
  }
  // Dòng trước kết thúc sớm → hết đoạn
  const ref = Math.max(...p.lines.map((l) => l.x1), b.x1);
  const width = ref - Math.min(p.leftX, b.x0);
  const short = ref - a.x1;
  if (short > 0.5 * width) return false;
  if (short > Math.max(4 * size, 0.15 * width) && SENTENCE_END.test(a.text)) return false;
  return true;
}

/** Gom các dòng của MỘT trang thành đoạn văn. `body` = cỡ chữ thân bài của cả tài liệu. */
export function buildParagraphs(lines: readonly WordLine[], bounds: Bounds, body: number): WordPara[] {
  const paras: WordPara[] = [];
  let cur: WordPara | null = null;
  for (const l of lines) {
    if (cur && canMerge(cur, l, bounds, body)) {
      const prev = cur.lines[cur.lines.length - 1]!;
      const left = cur.align === 'left' || cur.align === 'both';
      if (left && cur.lines.length === 1 && Math.abs(l.x0 - cur.leftX) > Math.max(0.6 * l.size, 2)) {
        cur.firstLine = prev.x0 - l.x0;
        cur.leftX = l.x0;
      }
      cur.lineGap ??= l.y - prev.y;
      cur.lines.push(l);
      continue;
    }
    cur = {
      lines: [l],
      level: headingLevel(l.size, body, l.text.length),
      align: lineAlign(l, bounds),
      leftX: l.x0,
      firstLine: 0,
      size: l.size,
      lineGap: null,
    };
    paras.push(cur);
  }
  for (const p of paras) {
    // Khối "căn giữa/phải" mà mọi dòng thẳng mép trái → thực ra là khối chữ canh trái (VD cột bên phải trang)
    if ((p.align === 'center' || p.align === 'right') && p.lines.length >= 2) {
      const xs = p.lines.map((l) => l.x0);
      if (Math.max(...xs) - Math.min(...xs) <= Math.max(0.6 * p.size, 2)) {
        p.align = 'left';
        p.leftX = Math.min(...xs);
        p.firstLine = 0;
      }
    }
    // Căn đều hai bên: ≥ 3 dòng, mọi dòng trừ dòng cuối chạm mép phải
    if (p.align !== 'left' || p.lines.length < 3) continue;
    const right = Math.max(...p.lines.map((l) => l.x1));
    if (p.lines.slice(0, -1).every((l) => right - l.x1 <= Math.max(0.6 * l.size, 2))) p.align = 'both';
  }
  return paras;
}

/** Nối các dòng của đoạn thành run: thêm dấu cách giữa dòng, bỏ gạch nối cuối dòng khi từ bị ngắt. */
export function paragraphRuns(p: WordPara): DocxRun[] {
  const runs: DocxRun[] = [];
  p.lines.forEach((l, i) => {
    const lr = l.runs.map((r) => ({ ...r }));
    if (i > 0 && runs.length && lr.length) {
      const last = runs[runs.length - 1]!;
      const next = lr[0]!;
      if (/\p{Ll}-$/u.test(last.text) && /^\p{Ll}/u.test(next.text)) last.text = last.text.slice(0, -1);
      else if (!/\s$/.test(last.text) && !/^\s/.test(next.text)) last.text += ' ';
    }
    runs.push(...lr);
  });
  return mergeRuns(runs).map((r) => ({ ...r, text: r.text.normalize('NFC') }));
}

// ───────────────────────────── Cả tài liệu ─────────────────────────────

export interface TextPageInput {
  kind: 'text';
  widthPt: number;
  heightPt: number;
  pieces: WordPiece[];
}

export interface ImagePageInput {
  kind: 'image';
  widthPt: number;
  heightPt: number;
  data: Uint8Array;
  widthPx: number;
  heightPx: number;
}

export type PageInput = TextPageInput | ImagePageInput;

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Phân vị có trọng số (p trong 0..1); null nếu rỗng. */
function weightedQuantile(items: readonly { v: number; w: number }[], p: number): number | null {
  const s = items.filter((x) => x.w > 0 && Number.isFinite(x.v)).sort((a, b) => a.v - b.v);
  const total = s.reduce((n, x) => n + x.w, 0);
  if (!total) return null;
  let acc = 0;
  for (const x of s) {
    acc += x.w;
    if (acc >= total * p) return x.v;
  }
  return s[s.length - 1]!.v;
}

/**
 * Lề (point) ước từ vùng chữ của các trang, trang nhiều dòng có trọng số lớn hơn.
 * Trái/phải: trung vị, kẹp 18–144pt. Trên/dưới: lấy giá trị nhỏ (trang thưa chữ, VD trang cuối chương,
 * không làm lề phình ra), kẹp 18–72pt — lề quá lớn khiến chữ tràn sang trang Word kế tiếp.
 */
export function estimateMargins(
  pages: readonly { widthPt: number; heightPt: number; lines: readonly WordLine[] }[],
): Margins {
  const l: { v: number; w: number }[] = [];
  const r: { v: number; w: number }[] = [];
  const t: { v: number; w: number }[] = [];
  const b: { v: number; w: number }[] = [];
  for (const p of pages) {
    const flat = p.lines.filter((x) => !x.rotated);
    if (!flat.length) continue;
    const w = flat.length;
    l.push({ v: Math.min(...flat.map((x) => x.x0)), w });
    r.push({ v: p.widthPt - Math.max(...flat.map((x) => x.x1)), w });
    t.push({ v: Math.min(...flat.map((x) => x.y - x.size * 0.85)), w });
    b.push({ v: p.heightPt - Math.max(...flat.map((x) => x.y + x.size * 0.25)), w });
  }
  const side = (xs: { v: number; w: number }[]) => clamp(weightedQuantile(xs, 0.5) ?? 72, 18, 144);
  const edge = (xs: { v: number; w: number }[]) => clamp(weightedQuantile(xs, 0.1) ?? 72, 18, 72);
  return { top: edge(t), right: side(r), bottom: edge(b), left: side(l) };
}

/** Cỡ chữ thân bài: cỡ chiếm nhiều ký tự nhất trong toàn tài liệu. */
export function bodySize(lines: readonly WordLine[]): number {
  return dominantSize(lines.map((l) => ({ size: l.size, chars: l.text.length })));
}

/** Hệ số "single" của Word ≈ 1,15 × cỡ chữ với font thông dụng. */
const WORD_SINGLE = 1.15;

export interface WordBuildResult {
  blocks: DocxBlock[];
  page: DocxPage;
  font: string;
  sizeHalfPt: number;
  /** Số trang đưa vào dạng ảnh (không có lớp chữ). */
  imagePages: number[];
}

/** Chuyển các trang (đã đọc bằng pdf.js) thành khối .docx. */
export function buildWordDocument(
  pages: readonly PageInput[],
  opts: { pageBreaks: boolean } = { pageBreaks: true },
): WordBuildResult {
  const first = pages[0];
  const pageW = first?.widthPt ?? 595.28;
  const pageH = first?.heightPt ?? 841.89;
  const analyzed = pages.map((p) =>
    p.kind === 'text' ? { ...p, lines: buildLines(p.pieces) } : { ...p, lines: [] as WordLine[] },
  );
  const allLines = analyzed.flatMap((p) => p.lines);
  const body = bodySize(allLines);
  const margins = estimateMargins(analyzed.filter((p) => p.kind === 'text'));

  // Font chính của tài liệu
  const famCount = new Map<string, number>();
  for (const l of allLines)
    for (const r of l.runs) if (r.font) famCount.set(r.font, (famCount.get(r.font) ?? 0) + r.text.length);
  const font = [...famCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? FAMILY_FONT.serif;
  const sizeHalfPt = Math.round(body * 2);

  const page: DocxPage = {
    widthTwips: pageW * TWIP_PER_PT,
    heightTwips: pageH * TWIP_PER_PT,
    marginTwips: {
      top: margins.top * TWIP_PER_PT,
      right: margins.right * TWIP_PER_PT,
      bottom: margins.bottom * TWIP_PER_PT,
      left: margins.left * TWIP_PER_PT,
    },
  };
  const box = contentBoxTwips(page);
  const blocks: DocxBlock[] = [];
  const imagePages: number[] = [];

  analyzed.forEach((pg, idx) => {
    const startLen = blocks.length;
    if (pg.kind === 'image') {
      imagePages.push(idx + 1);
      const k = Math.min(box.width / Math.max(1, pg.widthPx), (box.height * 0.98) / Math.max(1, pg.heightPx));
      blocks.push({
        kind: 'image',
        data: pg.data,
        ext: 'jpeg',
        widthEmu: Math.round(pg.widthPx * k * EMU_PER_TWIP),
        heightEmu: Math.round(pg.heightPx * k * EMU_PER_TWIP),
        align: 'center',
        name: `Page ${idx + 1}`,
      });
    } else {
      const flat = pg.lines.filter((l) => !l.rotated);
      const bounds: Bounds = {
        left: Math.min(margins.left, ...flat.map((l) => l.x0)),
        right: Math.max(pg.widthPt - margins.right, ...flat.map((l) => l.x1)),
      };
      const paras = buildParagraphs(pg.lines, bounds, body);
      // Giãn dòng tiêu biểu của trang (trung vị các đoạn nhiều dòng)
      const ratios = paras.filter((p) => p.lineGap != null).map((p) => p.lineGap! / p.size);
      const pageRatio = median(ratios);
      let prevLast: WordLine | null = null;
      let prevLineAuto = 240;
      for (const p of paras) {
        const firstLine = p.lines[0]!;
        const ratio = p.lineGap != null ? p.lineGap / p.size : pageRatio;
        const lineAuto = ratio != null ? Math.round(clamp((240 * ratio) / WORD_SINGLE, 200, 600)) : 240;
        let spaceBefore: number;
        if (!prevLast) spaceBefore = firstLine.y - firstLine.size * 0.85 - margins.top;
        else spaceBefore = firstLine.y - prevLast.y - WORD_SINGLE * firstLine.size * (prevLineAuto / 240);
        spaceBefore = spaceBefore < 2 ? 0 : Math.min(spaceBefore, prevLast ? 72 : 144);
        const indentPt = p.align === 'left' || p.align === 'both' ? p.leftX - margins.left : 0;
        const indent = indentPt > 0.5 * p.size ? indentPt : 0;
        const para: DocxParagraph = {
          kind: 'p',
          runs: paragraphRuns(p),
          style: p.level ? (`Heading${p.level}` as const) : undefined,
          align: p.align,
          indentTwips: indent * TWIP_PER_PT,
          firstLineTwips: p.align === 'left' || p.align === 'both' ? p.firstLine * TWIP_PER_PT : 0,
          spaceBeforeTwips: spaceBefore * TWIP_PER_PT,
          spaceAfterTwips: p.level ? 0 : undefined,
          lineAuto,
          tabsTwips: firstLine.tabs.length
            ? firstLine.tabs.map((x) => (x - margins.left) * TWIP_PER_PT).filter((x) => x > 0)
            : undefined,
        };
        // Bỏ font/cỡ chữ trùng mặc định của tài liệu cho file gọn
        for (const r of para.runs) {
          if (r.font === font) delete r.font;
          if (r.sizeHalfPt === sizeHalfPt && !p.level) delete r.sizeHalfPt;
        }
        if (para.runs.length) blocks.push(para);
        prevLast = p.lines[p.lines.length - 1]!;
        prevLineAuto = lineAuto;
      }
    }
    // Ngắt trang trước khối đầu tiên của mỗi trang (trừ trang 1); trang không có khối nào → đoạn trống
    if (idx > 0 && opts.pageBreaks) {
      if (blocks.length === startLen) blocks.push({ kind: 'p', runs: [] });
      const b = blocks[startLen]!;
      b.pageBreakBefore = true;
      if (b.kind === 'p' && b.spaceBeforeTwips)
        b.spaceBeforeTwips = Math.min(b.spaceBeforeTwips, 144 * TWIP_PER_PT);
    }
  });

  return { blocks, page, font, sizeHalfPt, imagePages };
}
