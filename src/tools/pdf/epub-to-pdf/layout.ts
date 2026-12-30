/**
 * Dàn trang sách (mô hình nội dung EPUB, src/lib/epub/model.ts) thành PDF CHỮ THẬT bằng pdf-lib + font Nunito
 * nhúng subset (gõ được tiếng Việt). Chạy trong Worker (./worker.ts) và Node (test).
 *
 * - Tự ngắt dòng theo độ rộng chữ thật của font (đo từng từ, có bộ nhớ đệm), căn trái.
 * - Tiêu đề h1–h6 chữ đậm cỡ lớn, không để tiêu đề nằm cuối trang; danh sách có ký hiệu treo; trích dẫn thụt lề
 *   kèm vạch xám; <pre> giữ khoảng trắng; ảnh JPEG/PNG co vừa khung chữ. Chữ nghiêng = nghiêng giả (skew) vì
 *   bộ font chỉ có Regular/Bold.
 * - Mỗi chương (tài liệu trong spine) bắt đầu trang mới. Số trang ở chân trang.
 * - Mục lục: dấu trang (outline/bookmark) luôn có; tuỳ chọn thêm trang "Mục lục" ở đầu với liên kết bấm được.
 * - Ký tự font không có (VD chữ Hán, Ả Rập, Thái) được thay bằng "?" và đếm lại để báo người dùng.
 */
import {
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNull,
  PDFNumber,
  rgb,
  degrees,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  type PDFRef,
} from '@cantoo/pdf-lib';
import { embedVnFont } from '@/lib/pdf-kit/font';
import { savePdf } from '@/lib/pdf/pdflib';
import { PdfError } from '@/lib/pdf/errors';
import { paperById, paperPt } from '@/lib/pdf-kit/paper';
import { MM_TO_PT } from '@/lib/pdf-kit/geometry';
import { LIMITS } from '@/config/limits';
import type { Block, Inline, TocEntry } from '@/lib/epub/model';

export type PaperId = 'a4' | 'a5' | 'letter';

export interface EpubPdfOptions {
  paper: PaperId;
  /** Cỡ chữ thân bài (pt). */
  fontSize: number;
  /** Lề (mm). */
  marginMm: number;
  images: boolean;
  /** Thêm trang "Mục lục" ở đầu (dấu trang luôn có). */
  tocPage: boolean;
  pageNumbers: boolean;
}

export interface EpubPdfImage {
  src: string;
  data: Uint8Array;
  kind: 'jpeg' | 'png';
}

export interface EpubPdfTask {
  fonts: { regular: ArrayBuffer; bold: ArrayBuffer };
  meta: { title: string; author: string; language: string };
  chapters: { title: string | null; blocks: Block[] }[];
  toc: TocEntry[];
  images: EpubPdfImage[];
  opts: EpubPdfOptions;
  labels: { contents: string };
}

export interface EpubPdfResult {
  pdf: Uint8Array;
  pages: number;
  /** Số ký tự font không vẽ được (đã thay bằng "?"). */
  missingChars: number;
  /** Số ảnh không nhúng được (hỏng, quá lớn). */
  skippedImages: number;
}

const HEADING_SCALE = [0, 1.6, 1.35, 1.18, 1.08, 1, 1] as const;
const TEXT = rgb(0.1, 0.1, 0.1);
const MUTED = rgb(0.45, 0.45, 0.45);
const ITALIC = degrees(12);

interface Seg {
  text: string;
  bold: boolean;
  italic: boolean;
  x: number;
}

interface Line {
  segs: Seg[];
  width: number;
}

interface Tok {
  t: 'w' | 's' | 'br' | 'tab';
  text: string;
  bold: boolean;
  italic: boolean;
}

/** Tách các run thành token: từ, khoảng trắng, xuống dòng, tab. */
export function tokenize(runs: readonly Inline[]): Tok[] {
  const out: Tok[] = [];
  for (const r of runs) {
    const bold = !!r.bold;
    const italic = !!r.italic;
    for (const m of r.text.matchAll(/\n|\t| +|[^ \n\t]+/g)) {
      const s = m[0];
      out.push({ t: s === '\n' ? 'br' : s === '\t' ? 'tab' : s[0] === ' ' ? 's' : 'w', text: s, bold, italic });
    }
  }
  return out;
}

interface Pos {
  page: number;
  y: number;
}

class Layout {
  doc: PDFDocument;
  regular: PDFFont;
  bold: PDFFont;
  W: number;
  H: number;
  m: number;
  fs: number;
  pages: PDFPage[] = [];
  page: PDFPage | null = null;
  /** Đường trên của vùng còn trống trên trang hiện tại (toạ độ PDF, gốc dưới-trái). */
  y = 0;
  empty = true;
  missing = 0;
  skippedImages = 0;
  private widths = new Map<string, number>();
  private chars: Set<number>;
  private embedded = new Map<string, PDFImage | null>();

  constructor(
    doc: PDFDocument,
    regular: PDFFont,
    bold: PDFFont,
    opts: EpubPdfOptions,
    private images: Map<string, EpubPdfImage>,
  ) {
    this.doc = doc;
    this.regular = regular;
    this.bold = bold;
    const size = paperPt(paperById(opts.paper) ?? paperById('a4')!, false);
    this.W = size.width;
    this.H = size.height;
    this.m = Math.min(opts.marginMm * MM_TO_PT, this.W / 4);
    this.fs = opts.fontSize;
    const b = new Set(bold.getCharacterSet());
    this.chars = new Set(regular.getCharacterSet().filter((c) => b.has(c)));
  }

  get left() {
    return this.m;
  }
  get right() {
    return this.W - this.m;
  }
  get top() {
    return this.H - this.m;
  }
  get bottom() {
    return this.m;
  }

  newPage() {
    if (this.pages.length >= LIMITS.maxPdfPages) throw new PdfError('tooManyPages', String(this.pages.length + 1));
    this.page = this.doc.addPage([this.W, this.H]);
    this.pages.push(this.page);
    this.y = this.top;
    this.empty = true;
  }

  ensure(h: number) {
    if (!this.page || (this.y - h < this.bottom - 0.01 && !this.empty)) this.newPage();
  }

  /** Thay ký tự font không có bằng "?" (đếm lại). */
  safe(s: string): string {
    let out = '';
    for (const ch of s) {
      const cp = ch.codePointAt(0)!;
      if (this.chars.has(cp)) out += ch;
      else if (cp === 0xa0 || cp === 0x2009 || cp === 0x202f) out += ' ';
      else {
        out += '?';
        this.missing++;
      }
    }
    return out;
  }

  font(bold: boolean) {
    return bold ? this.bold : this.regular;
  }

  width(text: string, bold: boolean, size: number): number {
    const key = `${bold ? 'b' : 'r'}${size}|${text}`;
    let w = this.widths.get(key);
    if (w === undefined) {
      w = this.font(bold).widthOfTextAtSize(text, size);
      if (this.widths.size > 200_000) this.widths.clear();
      this.widths.set(key, w);
    }
    return w;
  }

  /** Ngắt dòng một dãy token trong độ rộng maxW. `pre`: giữ khoảng trắng (kể cả đầu dòng). */
  wrap(toks: readonly Tok[], size: number, maxW: number, pre = false): Line[] {
    const lines: Line[] = [];
    let segs: Seg[] = [];
    let x = 0;
    let pending: Tok | null = null;
    const flush = () => {
      lines.push({ segs, width: x });
      segs = [];
      x = 0;
      pending = null;
    };
    const put = (text: string, tk: { bold: boolean; italic: boolean }, w: number) => {
      const last = segs[segs.length - 1];
      if (last && last.bold === tk.bold && last.italic === tk.italic) last.text += text;
      else segs.push({ text, bold: tk.bold, italic: tk.italic, x });
      x += w;
    };
    const fits = (w: number) => x + w <= maxW + 0.01;
    for (const tk of toks) {
      if (tk.t === 'br') {
        flush();
        continue;
      }
      if (tk.t === 'tab') {
        // Ngăn cách ô bảng: khoảng trống rộng cố định
        const w = this.width(' ', tk.bold, size) * 4;
        pending = null;
        if (!fits(w)) flush();
        else if (segs.length) put('    ', tk, w);
        continue;
      }
      if (tk.t === 's') {
        if (pre) {
          const w = this.width(tk.text, tk.bold, size);
          if (!fits(w) && segs.length) flush();
          put(tk.text, tk, w);
        } else if (segs.length) pending = tk;
        continue;
      }
      const text = this.safe(tk.text);
      const w = this.width(text, tk.bold, size);
      const sp: Tok | null = pending;
      pending = null;
      const spW = sp && segs.length ? this.width(' ', sp.bold, size) : 0;
      if (segs.length && !fits(spW + w)) flush();
      else if (sp && spW) put(' ', sp, spW);
      if (fits(w)) {
        put(text, tk, w);
        continue;
      }
      // Từ dài hơn cả dòng (URL, chuỗi viết liền): cắt theo ký tự
      let chunk = '';
      for (const ch of text) {
        if (chunk && !fits(this.width(chunk + ch, tk.bold, size))) {
          put(chunk, tk, this.width(chunk, tk.bold, size));
          flush();
          chunk = ch;
        } else chunk += ch;
      }
      if (chunk) put(chunk, tk, this.width(chunk, tk.bold, size));
    }
    if (segs.length || !lines.length) flush();
    return lines;
  }

  drawLine(line: Line, x0: number, baseline: number, size: number, color = TEXT) {
    for (const s of line.segs) {
      if (!s.text.trim()) continue;
      this.page!.drawText(s.text, {
        x: x0 + s.x,
        y: baseline,
        size,
        font: this.font(s.bold),
        color,
        ...(s.italic ? { ySkew: ITALIC } : {}),
      });
    }
  }

  /** Vẽ các dòng của một đoạn, tự sang trang. Trả về vị trí (trang, y) của dòng đầu. */
  flow(
    lines: readonly Line[],
    opts: { x: number; size: number; lineH: number; bar?: { x: number }; marker?: { text: string; x: number }; keep?: number },
  ): Pos {
    const { size, lineH } = opts;
    const asc = (lineH - size) / 2 + size * 0.82;
    let first: Pos | null = null;
    for (let i = 0; i < lines.length; i++) {
      this.ensure(i === 0 ? lineH * (opts.keep ?? 1) : lineH);
      first ??= { page: this.pages.length - 1, y: this.y };
      const base = this.y - asc;
      this.drawLine(lines[i]!, opts.x, base, size);
      if (i === 0 && opts.marker)
        this.page!.drawText(opts.marker.text, { x: opts.marker.x, y: base, size, font: this.regular, color: TEXT });
      if (opts.bar)
        this.page!.drawRectangle({ x: opts.bar.x, y: this.y - lineH, width: 1.5, height: lineH, color: rgb(0.78, 0.78, 0.78) });
      this.y -= lineH;
      this.empty = false;
    }
    return first ?? { page: Math.max(0, this.pages.length - 1), y: this.y };
  }

  gap(h: number) {
    if (!this.empty) this.y -= h;
  }

  /** Vẽ ảnh căn giữa, co vừa khung chữ. Trả về vị trí đỉnh ảnh, hoặc null nếu không vẽ được. */
  async image(src: string): Promise<Pos | null> {
    let img = this.embedded.get(src);
    if (img === undefined) {
      const it = this.images.get(src);
      img = null;
      if (it) {
        try {
          img = it.kind === 'jpeg' ? await this.doc.embedJpg(it.data) : await this.doc.embedPng(it.data);
        } catch {
          this.skippedImages++;
        }
      }
      this.embedded.set(src, img);
    }
    if (!img) return null;
    const cw = this.right - this.left;
    const ch = this.top - this.bottom;
    // 96 dpi: 1 px = 0,75 pt; ảnh lớn hơn khung chữ thì thu nhỏ (giữ tỉ lệ)
    const k = Math.min(0.75, cw / img.width, ch / img.height);
    const w = img.width * k;
    const h = img.height * k;
    if (w < 2 || h < 2) return null;
    this.ensure(h);
    const top: Pos = { page: this.pages.length - 1, y: this.y };
    this.page!.drawImage(img, { x: this.left + (cw - w) / 2, y: this.y - h, width: w, height: h });
    this.y -= h;
    this.empty = false;
    return top;
  }
}

async function layoutBlocks(L: Layout, blocks: readonly Block[], opts: EpubPdfOptions): Promise<Pos[]> {
  const fs = L.fs;
  const pos: Pos[] = [];
  const cw = L.right - L.left;
  const here = (): Pos => ({ page: Math.max(0, L.pages.length - 1), y: L.y });
  for (const b of blocks) {
    if (b.k === 'h') {
      const size = Math.round(fs * HEADING_SCALE[b.level] * 10) / 10;
      const lineH = size * 1.28;
      L.gap(size * 0.9);
      const toks = tokenize(b.runs.map((r) => ({ ...r, bold: true })));
      const lines = L.wrap(toks, size, cw);
      // Không để tiêu đề cuối trang: cần chỗ cho tiêu đề + 2 dòng chữ
      L.ensure(lines.length * lineH + fs * 1.45 * 2);
      pos.push(L.flow(lines, { x: L.left, size, lineH }));
      L.y -= size * 0.4;
    } else if (b.k === 'p') {
      const size = b.pre ? fs * 0.88 : fs;
      const lineH = size * (b.pre ? 1.3 : 1.45);
      let indent = 0;
      let rightIndent = 0;
      let marker: { text: string; x: number } | undefined;
      let bar: { x: number } | undefined;
      if (b.quote) {
        indent += fs * 1.4 * Math.min(4, b.quote);
        rightIndent = fs * 1.4;
        bar = { x: L.left + indent - fs * 0.8 };
      }
      if (b.list) {
        indent += fs * 1.5 * Math.min(6, b.list.depth);
        if (b.list.marker) {
          const mt = L.safe(b.list.marker);
          const mw = L.width(mt, false, size);
          marker = { text: mt, x: L.left + indent - mw - fs * 0.45 };
        }
      }
      const lines = L.wrap(tokenize(b.runs), size, Math.max(fs * 4, cw - indent - rightIndent), b.pre);
      pos.push(L.flow(lines, { x: L.left + indent, size, lineH, bar, marker, keep: lines.length > 1 ? 2 : 1 }));
      L.gap(b.list ? fs * 0.25 : fs * 0.55);
    } else if (b.k === 'hr') {
      L.gap(fs * 0.6);
      L.ensure(fs);
      pos.push(here());
      const w = cw * 0.3;
      L.page!.drawLine({
        start: { x: L.left + (cw - w) / 2, y: L.y - fs * 0.5 },
        end: { x: L.left + (cw + w) / 2, y: L.y - fs * 0.5 },
        thickness: 0.6,
        color: MUTED,
      });
      L.y -= fs;
      L.empty = false;
      L.gap(fs * 0.6);
    } else if (b.k === 'img') {
      if (!opts.images) {
        pos.push(here());
        continue;
      }
      L.gap(fs * 0.3);
      pos.push((await L.image(b.src)) ?? here());
      L.gap(fs * 0.6);
    }
  }
  return pos;
}

interface OutlineItem {
  title: string;
  depth: number;
  page: number;
  y: number;
}

/** Ghi dấu trang (outline) dạng cây từ danh sách phẳng có độ sâu. */
function writeOutline(doc: PDFDocument, items: readonly OutlineItem[], pageRefs: readonly PDFRef[]) {
  if (!items.length) return;
  const ctx = doc.context;
  const rootRef = ctx.nextRef();
  const refs = items.map(() => ctx.nextRef());
  // Cha của mỗi mục: mục gần nhất phía trước có độ sâu nhỏ hơn
  const parent: number[] = [];
  const stack: number[] = [];
  items.forEach((it, i) => {
    while (stack.length && items[stack[stack.length - 1]!]!.depth >= it.depth) stack.pop();
    parent.push(stack.length ? stack[stack.length - 1]! : -1);
    stack.push(i);
  });
  const kids = (p: number) => items.map((_, i) => i).filter((i) => parent[i] === p);
  items.forEach((it, i) => {
    const siblings = kids(parent[i]!);
    const k = siblings.indexOf(i);
    const ch = kids(i);
    const d = ctx.obj({});
    d.set(PDFName.of('Title'), PDFHexString.fromText(it.title));
    d.set(PDFName.of('Parent'), parent[i]! >= 0 ? refs[parent[i]!]! : rootRef);
    if (k > 0) d.set(PDFName.of('Prev'), refs[siblings[k - 1]!]!);
    if (k < siblings.length - 1) d.set(PDFName.of('Next'), refs[siblings[k + 1]!]!);
    if (ch.length) {
      d.set(PDFName.of('First'), refs[ch[0]!]!);
      d.set(PDFName.of('Last'), refs[ch[ch.length - 1]!]!);
      d.set(PDFName.of('Count'), PDFNumber.of(-ch.length)); // đóng sẵn
    }
    d.set(PDFName.of('Dest'), ctx.obj([pageRefs[it.page]!, PDFName.of('XYZ'), PDFNull, PDFNumber.of(Math.round(it.y)), PDFNull]));
    ctx.assign(refs[i]!, d);
  });
  const top = kids(-1);
  const root = ctx.obj({});
  root.set(PDFName.of('Type'), PDFName.of('Outlines'));
  root.set(PDFName.of('First'), refs[top[0]!]!);
  root.set(PDFName.of('Last'), refs[top[top.length - 1]!]!);
  root.set(PDFName.of('Count'), PDFNumber.of(top.length));
  ctx.assign(rootRef, root);
  doc.catalog.set(PDFName.of('Outlines'), rootRef);
  doc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
}

/** Liên kết nội bộ (bấm vào dòng mục lục → tới trang). */
function addLink(page: PDFPage, rect: [number, number, number, number], target: PDFRef, y: number) {
  const ctx = page.doc.context;
  const annot = ctx.obj({});
  annot.set(PDFName.of('Type'), PDFName.of('Annot'));
  annot.set(PDFName.of('Subtype'), PDFName.of('Link'));
  annot.set(PDFName.of('Rect'), ctx.obj(rect));
  annot.set(PDFName.of('Border'), ctx.obj([0, 0, 0]));
  annot.set(PDFName.of('Dest'), ctx.obj([target, PDFName.of('XYZ'), PDFNull, PDFNumber.of(Math.round(y)), PDFNull]));
  const ref = ctx.register(annot);
  const annots = page.node.Annots();
  if (annots) annots.push(ref);
  else page.node.set(PDFName.of('Annots'), ctx.obj([ref]));
}

export async function epubToPdf(task: EpubPdfTask, progress: (v: number) => void = () => {}): Promise<EpubPdfResult> {
  const { opts } = task;
  const doc = await PDFDocument.create();
  const regular = await embedVnFont(doc, task.fonts.regular);
  const bold = await embedVnFont(doc, task.fonts.bold);
  const images = new Map(task.images.map((i) => [i.src, i]));
  const L = new Layout(doc, regular, bold, opts, images);

  // 1) Nội dung
  const chapterPos: Pos[][] = [];
  for (let c = 0; c < task.chapters.length; c++) {
    const ch = task.chapters[c]!;
    const hasContent = ch.blocks.some((b) => b.k !== 'img' || opts.images);
    if (!hasContent) {
      chapterPos.push([]);
      continue;
    }
    if (!L.page || !L.empty) L.newPage();
    chapterPos.push(await layoutBlocks(L, ch.blocks, opts));
    progress(((c + 1) / task.chapters.length) * 0.85);
  }
  if (!L.pages.length) throw new PdfError('empty');

  // 2) Các mục cho dấu trang / trang mục lục
  const entries: OutlineItem[] = [];
  const startOf = (c: number, block: number): Pos | null => {
    const ps = chapterPos[c];
    if (!ps?.length) return null;
    return ps[Math.min(block, ps.length - 1)] ?? null;
  };
  if (task.toc.length) {
    for (const t of task.toc) {
      const p = startOf(t.chapter, t.block);
      if (p && t.title.trim()) entries.push({ title: t.title.trim(), depth: Math.max(0, Math.min(8, t.depth)), page: p.page, y: p.y });
    }
  } else {
    task.chapters.forEach((ch, c) => {
      const p = startOf(c, 0);
      if (p && ch.title?.trim()) entries.push({ title: ch.title.trim(), depth: 0, page: p.page, y: p.y });
    });
  }
  const outline = entries.slice(0, 5000);

  // 3) Trang "Mục lục" (chèn lên đầu): đo trước số trang cần, rồi mới biết số trang của từng mục
  let tocPages: number;
  const contentRefs = L.pages.map((p) => p.ref);
  if (opts.tocPage && outline.length) {
    const fs = L.fs;
    const size = fs * 0.95;
    const lineH = size * 1.45;
    const titleSize = Math.round(fs * HEADING_SCALE[1] * 10) / 10;
    const cw = L.right - L.left;
    const numW = L.width('0000', false, size) + fs;
    const laid = outline.map((e) => {
      const indent = Math.min(6, e.depth) * fs * 1.2;
      const lines = L.wrap(tokenize([{ text: e.title, bold: e.depth === 0 }]), size, Math.max(fs * 4, cw - indent - numW));
      return { e, indent, lines };
    });
    const avail = L.top - L.bottom;
    const firstAvail = avail - titleSize * 1.28 - fs;
    // Đếm số trang mục lục
    let used = 0;
    let cap = firstAvail;
    tocPages = 1;
    for (const it of laid) {
      const h = it.lines.length * lineH + fs * 0.2;
      if (used + h > cap && used > 0) {
        tocPages++;
        used = 0;
        cap = avail;
      }
      used += h;
    }
    if (L.pages.length + tocPages > LIMITS.maxPdfPages) throw new PdfError('tooManyPages', String(L.pages.length + tocPages));
    const tp: PDFPage[] = [];
    for (let i = 0; i < tocPages; i++) tp.push(doc.insertPage(i, [L.W, L.H]));
    let pi = 0;
    let page = tp[0]!;
    let y = L.top;
    page.drawText(L.safe(task.labels.contents), { x: L.left, y: y - titleSize, size: titleSize, font: bold, color: TEXT });
    y -= titleSize * 1.28 + fs;
    for (const it of laid) {
      const h = it.lines.length * lineH + fs * 0.2;
      if (y - h < L.bottom - 0.01 && y < L.top) {
        page = tp[++pi] ?? page;
        y = L.top;
      }
      const yTop = y;
      const asc = (lineH - size) / 2 + size * 0.82;
      for (const line of it.lines) {
        for (const s of line.segs)
          if (s.text.trim())
            page.drawText(s.text, { x: L.left + it.indent + s.x, y: y - asc, size, font: s.bold ? bold : regular, color: TEXT });
        y -= lineH;
      }
      const num = String(it.e.page + tocPages + 1);
      const nw = L.width(num, false, size);
      const last = it.lines[it.lines.length - 1]!;
      const lastBase = y + lineH - asc;
      // Dấu chấm dẫn tới số trang
      const dotsFrom = L.left + it.indent + last.width + fs * 0.5;
      const dotsTo = L.right - nw - fs * 0.5;
      const unit = L.width('. ', false, size);
      const n = Math.floor((dotsTo - dotsFrom) / unit);
      if (n >= 2) {
        const dots = '. '.repeat(n).trimEnd();
        page.drawText(dots, { x: dotsTo - L.width(dots, false, size), y: lastBase, size, font: regular, color: MUTED });
      }
      page.drawText(num, { x: L.right - nw, y: lastBase, size, font: regular, color: TEXT });
      addLink(page, [L.left, y, L.right, yTop], contentRefs[it.e.page]!, it.e.y);
      y -= fs * 0.2;
    }
  }

  // 4) Số trang, dấu trang, metadata
  const all = doc.getPages();
  if (opts.pageNumbers) {
    const size = Math.max(7, L.fs * 0.72);
    all.forEach((p, i) => {
      const s = String(i + 1);
      p.drawText(s, { x: (L.W - L.width(s, false, size)) / 2, y: Math.max(8, L.m / 2 - size / 2), size, font: regular, color: MUTED });
    });
  }
  writeOutline(doc, outline, contentRefs);
  if (task.meta.title) doc.setTitle(task.meta.title, { showInWindowTitleBar: true });
  if (task.meta.author) doc.setAuthor(task.meta.author);
  if (task.meta.language) doc.setLanguage(task.meta.language);
  doc.setProducer('FastKit');
  doc.setCreator('FastKit');
  progress(0.9);
  const pdf = await savePdf(doc);
  progress(1);
  return { pdf, pages: all.length, missingChars: L.missing, skippedImages: L.skippedImages };
}
