/**
 * Thao tác PDF (pdf-lib) cho bộ công cụ PDF mở rộng — tách khỏi worker.ts để test được trong Node.
 * Mọi PDF đầu ra đều qua savePdf (src/lib/pdf/pdflib.ts) → sanitizePdf (gỡ JavaScript/hành động tự chạy).
 * Mật khẩu KHÔNG bao giờ được ghi log hay trả về giao diện.
 */
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFInvalidObject,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFString,
  degrees,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from '@cantoo/pdf-lib';
import { LIMITS } from '@/config/limits';
import { loadPdf, savePdf, PdfError } from '@/lib/pdf/pdflib';
import { randomBytes } from '@/lib/random';
import { cleanText, embedVnFont, hexToRgb01, safeForFont } from './font';
import { clamp, fracToVisual, mmToPt, normRot, originForCenter, rotatedOffset, toUserSpace, visualSize, type PageBox } from './geometry';
import { paperById, paperPt } from './paper';
import type { FontBytes, KitResult, KitTask, PdfMeta, ProbeResult } from './tasks';
import { diagonalAngle, tileCenters } from '@/tools/pdf/watermark-pdf/logic';
import { formatPageNumber, numberAnchor, numberPlan } from '@/tools/pdf/page-numbers-pdf/logic';
import { autoLandscape, fitInCell, nupCells, nupGrid } from '@/tools/pdf/n-up-pdf/logic';
import { placeContent, targetSize } from '@/tools/pdf/resize-pdf/logic';
import { interleaveOrder } from '@/tools/pdf/odd-even-pdf/logic';
import { alignX, BASELINE, fillPlaceholders, LINE_HEIGHT } from '@/tools/pdf/add-text-pdf/logic';
import { drawEdits } from '@/tools/pdf/edit-pdf/render';

/** Lỗi có mã riêng của bộ công cụ (ngoài các mã của PdfError). */
export class KitError extends Error {
  constructor(
    public code: 'wrongPassword' | 'unlockFailed' | 'badImage' | 'badSize' | 'badFont',
    message: string = code,
  ) {
    super(message);
  }
}

function toBuffer(u: Uint8Array): ArrayBuffer {
  if (u.byteOffset === 0 && u.byteLength === u.buffer.byteLength && u.buffer instanceof ArrayBuffer) return u.buffer;
  return u.slice().buffer as ArrayBuffer;
}

async function newDoc(): Promise<PDFDocument> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.setProducer('FastKit');
  doc.setCreator('FastKit');
  return doc;
}

interface Geom {
  box: PageBox;
  rot: number;
  w: number;
  h: number;
}

function geom(page: PDFPage): Geom {
  const box = page.getCropBox();
  const rot = normRot(page.getRotation().angle);
  const { w, h } = visualSize(box, rot);
  return { box, rot, w, h };
}

/**
 * Bọc nội dung gốc của trang trong q…Q trước khi vẽ thêm: nội dung gốc có thể để lại phép biến đổi
 * (cm) chưa khôi phục, làm chữ/ảnh vẽ thêm bị lệch hoặc méo.
 */
const isolated = new WeakSet<PDFPage>();
function isolate(page: PDFPage): void {
  if (isolated.has(page)) return;
  isolated.add(page);
  page.node.normalize();
  const ctx = page.doc.context;
  const start = ctx.register(ctx.contentStream([pushGraphicsState()]));
  const end = ctx.register(ctx.contentStream([popGraphicsState()]));
  page.node.wrapContentStreams(start, end);
}

/** Trang trắng không có /Contents → thêm stream rỗng (embedPages không nhận trang thiếu Contents). */
function ensureContents(page: PDFPage): void {
  if (page.node.Contents()) return;
  const ctx = page.doc.context;
  page.node.set(PDFName.of('Contents'), ctx.register(ctx.contentStream([])));
}

function color(hex: string) {
  const [r, g, b] = hexToRgb01(hex);
  return rgb(r, g, b);
}

/** Vẽ chữ tại gốc (u, v) toạ độ hiển thị, xoay thêm `angle` độ so với chiều đọc. */
function drawTextAt(
  page: PDFPage,
  g: Geom,
  text: string,
  o: { u: number; v: number; angle?: number; size: number; font: PDFFont; color: string; opacity?: number },
) {
  const p = toUserSpace(g.box, g.rot, o.u, o.v);
  page.drawText(text, {
    x: p.x,
    y: p.y,
    size: o.size,
    font: o.font,
    color: color(o.color),
    opacity: o.opacity ?? 1,
    rotate: degrees(g.rot + (o.angle ?? 0)),
  });
}

function drawImageAt(
  page: PDFPage,
  g: Geom,
  img: PDFImage,
  o: { u: number; v: number; w: number; h: number; angle?: number; opacity?: number },
) {
  const p = toUserSpace(g.box, g.rot, o.u, o.v);
  page.drawImage(img, {
    x: p.x,
    y: p.y,
    width: o.w,
    height: o.h,
    opacity: o.opacity ?? 1,
    rotate: degrees(g.rot + (o.angle ?? 0)),
  });
}

async function embedImage(doc: PDFDocument, bytes: ArrayBuffer): Promise<PDFImage> {
  const b = new Uint8Array(bytes);
  try {
    if (b[0] === 0x89 && b[1] === 0x50) return await doc.embedPng(b);
    if (b[0] === 0xff && b[1] === 0xd8) return await doc.embedJpg(b);
  } catch (e) {
    throw new KitError('badImage', String((e as Error)?.message ?? e));
  }
  throw new KitError('badImage');
}

function validIndices(indices: number[], count: number): number[] {
  return [...new Set(indices)].filter((i) => Number.isInteger(i) && i >= 0 && i < count).sort((a, b) => a - b);
}

async function fontFor(doc: PDFDocument, fonts: FontBytes, bold: boolean, cache: Map<string, PDFFont>): Promise<PDFFont> {
  const key = bold ? 'b' : 'r';
  let f = cache.get(key);
  if (!f) {
    try {
      f = await embedVnFont(doc, bold ? (fonts.bold ?? fonts.regular) : fonts.regular);
    } catch {
      throw new KitError('badFont');
    }
    cache.set(key, f);
  }
  return f;
}

// ───────────────────────────── Mật khẩu ─────────────────────────────

const N = {
  Type: PDFName.of('Type'),
  XRef: PDFName.of('XRef'),
  Info: PDFName.of('Info'),
  Filter: PDFName.of('Filter'),
  Standard: PDFName.of('Standard'),
  Metadata: PDFName.of('Metadata'),
  Annots: PDFName.of('Annots'),
  Rect: PDFName.of('Rect'),
};

/** Nhận biết lỗi sai mật khẩu của @cantoo/pdf-lib. */
const isPasswordError = (e: unknown) => /password|NEEDS PASSWORD/i.test(String((e as Error)?.message ?? e));

export async function probeEncryption(bytes: ArrayBuffer): Promise<ProbeResult> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false });
  } catch (e) {
    if (e instanceof RangeError) throw new PdfError('memory');
    throw new PdfError('decode', String((e as Error)?.message ?? e));
  }
  if (!doc.isEncrypted) return 'none';
  try {
    await PDFDocument.load(bytes, { password: '', updateMetadata: false, throwOnInvalidObject: false });
    return 'ownerOnly';
  } catch {
    return 'password';
  }
}

/**
 * Sau khi giải mã, context vẫn còn XRef stream cũ (pdf-lib không đọc được nên giữ dạng PDFInvalidObject, bên
 * trong có /Encrypt) và từ điển mã hoá — nếu ghi lại, trình đọc PDF sẽ tưởng file vẫn bị mã hoá. Xoá chúng;
 * khôi phục /Info (thông tin tài liệu) từ XRef stream cũ nếu bị mất khi giải mã.
 */
function stripEncryptionLeftovers(doc: PDFDocument): void {
  const ctx = doc.context;
  const remove: PDFRef[] = [];
  const restore = (src: string) => {
    if (ctx.trailerInfo.Info) return;
    const m = /\/Info\s+(\d+)\s+(\d+)\s+R/.exec(src);
    if (m) {
      const ref = PDFRef.of(Number(m[1]), Number(m[2]));
      if (ctx.lookup(ref) instanceof PDFDict) ctx.trailerInfo.Info = ref;
    }
  };
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (obj instanceof PDFInvalidObject) {
      const n = Math.min(obj.sizeInBytes(), 4096);
      const buf = new Uint8Array(obj.sizeInBytes());
      obj.copyBytesInto(buf, 0);
      const head = new TextDecoder('latin1').decode(buf.subarray(0, n));
      if (/\/Type\s*\/XRef/.test(head)) {
        restore(head);
        remove.push(ref);
      }
      continue;
    }
    const dict = obj instanceof PDFDict ? obj : obj instanceof PDFStream || obj instanceof PDFRawStream ? obj.dict : null;
    if (!dict) continue;
    if (dict.get(N.Type) === N.XRef) {
      const info = dict.get(N.Info);
      if (!ctx.trailerInfo.Info && info) ctx.trailerInfo.Info = info;
      remove.push(ref);
    } else if (dict.get(N.Filter) === N.Standard && dict.has(PDFName.of('O')) && dict.has(PDFName.of('U'))) {
      remove.push(ref);
    }
  }
  for (const r of remove) ctx.delete(r);
  delete ctx.trailerInfo.Encrypt;
}

async function unlock(bytes: ArrayBuffer, password: string): Promise<KitResult> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { password, updateMetadata: false, throwOnInvalidObject: false });
  } catch (e) {
    if (e instanceof RangeError) throw new PdfError('memory');
    if (isPasswordError(e)) throw new KitError('wrongPassword');
    throw new KitError('unlockFailed', String((e as Error)?.message ?? e).slice(0, 120));
  }
  const count = doc.getPageCount();
  if (count === 0) throw new PdfError('empty');
  if (count > LIMITS.maxPdfPages) throw new PdfError('tooManyPages', String(count));
  stripEncryptionLeftovers(doc);
  const out = await savePdf(doc);
  // Kiểm tra lại: file kết quả phải mở được KHÔNG cần mật khẩu
  try {
    const check = await PDFDocument.load(out, { updateMetadata: false, throwOnInvalidObject: false });
    if (check.isEncrypted) throw new Error('still encrypted');
  } catch {
    throw new KitError('unlockFailed');
  }
  return { pdfs: [toBuffer(out)], pages: count };
}

function randomPassword(): string {
  return Array.from(randomBytes(24), (b) => b.toString(16).padStart(2, '0')).join('');
}

// ───────────────────────────── Thông tin tài liệu ─────────────────────────────

const META_KEYS: [keyof PdfMeta, string][] = [
  ['title', 'Title'],
  ['author', 'Author'],
  ['subject', 'Subject'],
  ['keywords', 'Keywords'],
  ['creator', 'Creator'],
  ['producer', 'Producer'],
];

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn() ?? fallback;
  } catch {
    return fallback;
  }
}

function readMeta(doc: PDFDocument): PdfMeta & { xmp: boolean } {
  const date = (fn: () => Date | undefined) => {
    const d = safe(fn, undefined);
    return d && !Number.isNaN(d.getTime()) ? d.toISOString() : '';
  };
  return {
    title: safe(() => doc.getTitle(), '') ?? '',
    author: safe(() => doc.getAuthor(), '') ?? '',
    subject: safe(() => doc.getSubject(), '') ?? '',
    keywords: safe(() => doc.getKeywords(), '') ?? '',
    creator: safe(() => doc.getCreator(), '') ?? '',
    producer: safe(() => doc.getProducer(), '') ?? '',
    created: date(() => doc.getCreationDate()),
    modified: date(() => doc.getModificationDate()),
    xmp: !!doc.catalog.get(N.Metadata),
  };
}

function infoDict(doc: PDFDocument): PDFDict {
  const ctx = doc.context;
  const d = ctx.lookup(ctx.trailerInfo.Info);
  if (d instanceof PDFDict) return d;
  const fresh = ctx.obj({});
  ctx.trailerInfo.Info = ctx.register(fresh);
  return fresh;
}

/** Gỡ XMP metadata của tài liệu (catalog /Metadata) và xoá luôn stream khỏi file. */
function removeXmp(doc: PDFDocument): void {
  const ref = doc.catalog.get(N.Metadata);
  doc.catalog.delete(N.Metadata);
  if (ref && 'objectNumber' in (ref as object)) doc.context.delete(ref as PDFRef);
}

function writeMeta(doc: PDFDocument, meta: PdfMeta, strip: boolean): void {
  removeXmp(doc);
  const ctx = doc.context;
  if (strip) {
    const ref = ctx.trailerInfo.Info;
    if (ref && 'objectNumber' in (ref as object)) ctx.delete(ref as PDFRef);
    delete ctx.trailerInfo.Info;
    return;
  }
  const info = infoDict(doc);
  for (const [k, key] of META_KEYS) {
    const v = cleanText(String(meta[k] ?? '')).replace(/\n/g, ' ').trim().slice(0, 1000);
    if (v) info.set(PDFName.of(key), PDFHexString.fromText(v));
    else info.delete(PDFName.of(key));
  }
  const setDate = (key: string, iso: string) => {
    const d = iso ? new Date(iso) : null;
    if (d && !Number.isNaN(d.getTime())) info.set(PDFName.of(key), PDFString.fromDate(d));
    else info.delete(PDFName.of(key));
  };
  setDate('CreationDate', meta.created);
  setDate('ModDate', meta.modified);
}

// ───────────────────────────── Đổi khổ giấy ─────────────────────────────

function transformAnnotRects(page: PDFPage, fn: (x: number, y: number) => [number, number]): void {
  const annots = page.node.lookupMaybe(N.Annots, PDFArray);
  if (!annots) return;
  for (let i = 0; i < annots.size(); i++) {
    const a = annots.lookup(i);
    if (!(a instanceof PDFDict)) continue;
    const rect = a.lookupMaybe(N.Rect, PDFArray);
    if (!rect || rect.size() !== 4) continue;
    const n = [0, 1, 2, 3].map((k) => {
      const v = rect.lookup(k);
      return v instanceof PDFNumber ? v.asNumber() : 0;
    });
    const [x1, y1] = fn(n[0]!, n[1]!);
    const [x2, y2] = fn(n[2]!, n[3]!);
    a.set(N.Rect, page.doc.context.obj([x1, y1, x2, y2]));
  }
}

// ───────────────────────────── Bộ xử lý chính ─────────────────────────────

export async function runKitOp(task: KitTask, progress: (v: number) => void): Promise<KitResult> {
  switch (task.op) {
    case 'watermark': {
      const doc = await loadPdf(task.file);
      const pages = doc.getPages();
      const idx = validIndices(task.pages, pages.length);
      const o = task.opts;
      const opacity = clamp(o.opacity, 0.02, 1);
      let font: PDFFont | null = null;
      let img: PDFImage | null = null;
      let text = '';
      if (o.kind === 'text') {
        font = await fontFor(doc, task.fonts, o.bold, new Map());
        text = safeForFont(font, cleanText(o.text).replace(/\n+/g, ' ')).trim();
        if (!text) throw new PdfError('empty');
      } else {
        if (!task.image) throw new KitError('badImage');
        img = await embedImage(doc, task.image);
      }
      const size = clamp(o.fontSize, 4, 400);
      for (let k = 0; k < idx.length; k++) {
        const page = pages[idx[k]!]!;
        const g = geom(page);
        isolate(page);
        let w: number;
        let h: number;
        if (font) {
          w = font.widthOfTextAtSize(text, size);
          h = size * 0.7; // chiều cao chữ in hoa ≈ 0.7 cỡ chữ → căn giữa theo mắt nhìn
        } else {
          w = g.w * clamp(o.imageScale, 0.02, 1);
          h = (w * img!.height) / img!.width;
        }
        const angle = o.layout === 'diagonal' ? diagonalAngle(g.w, g.h) : clamp(o.rotation, -360, 360);
        const centers = o.layout === 'tiled' ? tileCenters(g.w, g.h, w, h, angle) : [{ x: g.w / 2, y: g.h / 2 }];
        for (const c of centers) {
          const at = originForCenter(c.x, c.y, w, h, angle);
          if (font) drawTextAt(page, g, text, { u: at.x, v: at.y, angle, size, font, color: o.color, opacity });
          else drawImageAt(page, g, img!, { u: at.x, v: at.y, w, h, angle, opacity });
        }
        progress(((k + 1) / idx.length) * 0.8);
      }
      return { pdfs: [toBuffer(await savePdf(doc))], pages: pages.length, touched: idx.length };
    }

    case 'pageNumbers': {
      const doc = await loadPdf(task.file);
      const pages = doc.getPages();
      const o = task.opts;
      const plan = numberPlan(validIndices(task.pages, pages.length), task.skip, o.start);
      if (!plan.map.size) throw new PdfError('empty');
      const font = await fontFor(doc, task.fonts, false, new Map());
      const size = clamp(o.fontSize, 4, 72);
      const margin = mmToPt(clamp(o.marginMm, 0, 100));
      const word = safeForFont(font, cleanText(o.word));
      let k = 0;
      for (const [i, n] of plan.map) {
        const page = pages[i]!;
        const g = geom(page);
        isolate(page);
        const label = formatPageNumber(o.format, word, n, plan.last);
        const w = font.widthOfTextAtSize(label, size);
        const a = numberAnchor(o.position, g.w, g.h, w, size * 0.72, margin);
        drawTextAt(page, g, label, { u: a.u, v: a.v, size, font, color: o.color });
        progress((++k / plan.map.size) * 0.8);
      }
      return { pdfs: [toBuffer(await savePdf(doc))], pages: pages.length, touched: plan.map.size };
    }

    case 'protect': {
      if (!task.user) throw new KitError('wrongPassword');
      const doc = await loadPdf(task.file);
      const p = task.perms;
      doc.encrypt({
        userPassword: task.user,
        // Không nhập mật khẩu chủ → tạo ngẫu nhiên (không ai biết) để các hạn chế vẫn có hiệu lực.
        ownerPassword: task.owner || randomPassword(),
        algorithm: task.algorithm,
        permissions: {
          printing: p.print ? 'highResolution' : false,
          copying: p.copy,
          contentAccessibility: true,
          modifying: p.modify,
          annotating: p.modify,
          fillingForms: p.modify,
          documentAssembly: p.modify,
        },
      });
      progress(0.4);
      return { pdfs: [toBuffer(await savePdf(doc))], pages: doc.getPageCount() };
    }

    case 'probe':
      return { pdfs: [], pages: 0, probe: await probeEncryption(task.file) };

    case 'unlock':
      return unlock(task.file, task.password);

    case 'stamp': {
      const doc = await loadPdf(task.file);
      const pages = doc.getPages();
      const fonts = new Map<string, PDFFont>();
      const images: PDFImage[] = [];
      for (const b of task.images) images.push(await embedImage(doc, b));
      const total = task.imgs.length + task.texts.length + (task.hf ? 1 : 0);
      let done = 0;
      for (const it of task.imgs) {
        const page = pages[it.page];
        const img = images[it.img];
        if (!page || !img) continue;
        const g = geom(page);
        isolate(page);
        const r = fracToVisual(it, g.w, g.h);
        drawImageAt(page, g, img, { u: r.u, v: r.v, w: r.w, h: r.h });
        progress((++done / total) * 0.7);
      }
      for (const it of task.texts) {
        const page = pages[it.page];
        if (!page) continue;
        const font = await fontFor(doc, task.fonts, it.bold, fonts);
        const lines = safeForFont(font, cleanText(it.text)).split('\n');
        const g = geom(page);
        isolate(page);
        const size = clamp(it.size, 4, 200);
        const top = g.h - it.y * g.h;
        lines.forEach((line, k) => {
          if (!line.trim()) return;
          const v = top - BASELINE * size - k * LINE_HEIGHT * size;
          drawTextAt(page, g, line, { u: it.x * g.w, v, size, font, color: it.color });
        });
        progress((++done / total) * 0.7);
      }
      const hf = task.hf;
      if (hf && (hf.header.trim() || hf.footer.trim())) {
        const font = await fontFor(doc, task.fonts, false, fonts);
        const size = clamp(hf.size, 4, 72);
        const margin = mmToPt(clamp(hf.marginMm, 0, 100));
        const idx = validIndices(task.hfPages ?? pages.map((_, i) => i), pages.length);
        for (const i of idx) {
          const page = pages[i]!;
          const g = geom(page);
          isolate(page);
          const vars = { date: hf.date, page: i + 1, total: pages.length };
          const head = safeForFont(font, cleanText(fillPlaceholders(hf.header, vars)).replace(/\n+/g, ' ')).trim();
          const foot = safeForFont(font, cleanText(fillPlaceholders(hf.footer, vars)).replace(/\n+/g, ' ')).trim();
          if (head) {
            const w = font.widthOfTextAtSize(head, size);
            drawTextAt(page, g, head, { u: alignX(hf.align, g.w, w, margin), v: g.h - margin - size * 0.72, size, font, color: hf.color });
          }
          if (foot) {
            const w = font.widthOfTextAtSize(foot, size);
            drawTextAt(page, g, foot, { u: alignX(hf.align, g.w, w, margin), v: margin, size, font, color: hf.color });
          }
        }
        progress(0.75);
      }
      return { pdfs: [toBuffer(await savePdf(doc))], pages: pages.length };
    }

    case 'metaRead': {
      const doc = await loadPdf(task.file);
      return { pdfs: [], pages: doc.getPageCount(), meta: readMeta(doc) };
    }

    case 'metaWrite': {
      const doc = await loadPdf(task.file);
      writeMeta(doc, task.meta, task.strip);
      progress(0.4);
      return { pdfs: [toBuffer(await savePdf(doc))], pages: doc.getPageCount() };
    }

    case 'nup': {
      const src = await loadPdf(task.file);
      const o = task.opts;
      const srcPages = src.getPages();
      const geoms = srcPages.map(geom);
      const paper = paperById(o.paper) ?? paperById('a4')!;
      const portrait = paperPt(paper, false);
      const first = geoms[0]!;
      const landscape =
        o.orientation === 'landscape' ||
        (o.orientation === 'auto' && autoLandscape(o.perSheet, portrait.width, portrait.height, first.w, first.h));
      const sheet = paperPt(paper, landscape);
      const { cols, rows } = nupGrid(o.perSheet, landscape);
      const margin = mmToPt(clamp(o.marginMm, 0, 50));
      const gap = mmToPt(clamp(o.gapMm, 0, 30));
      const cells = nupCells(sheet.width, sheet.height, cols, rows, margin, gap, o.order);
      for (const p of srcPages) ensureContents(p);
      const out = await newDoc();
      const embedded = await out.embedPages(
        srcPages,
        geoms.map((g) => ({ left: g.box.x, bottom: g.box.y, right: g.box.x + g.box.width, top: g.box.y + g.box.height })),
      );
      let page: PDFPage | null = null;
      for (let i = 0; i < embedded.length; i++) {
        const slot = i % o.perSheet;
        if (slot === 0) page = out.addPage([sheet.width, sheet.height]);
        const g = geoms[i]!;
        const fit = fitInCell(cells[slot]!, g.w, g.h);
        const off = rotatedOffset(g.box.width, g.box.height, -g.rot);
        page!.drawPage(embedded[i]!, {
          x: fit.x + off.dx * fit.scale,
          y: fit.y + off.dy * fit.scale,
          xScale: fit.scale,
          yScale: fit.scale,
          rotate: degrees(-g.rot),
        });
        if (o.border) {
          page!.drawRectangle({
            x: fit.x,
            y: fit.y,
            width: g.w * fit.scale,
            height: g.h * fit.scale,
            borderColor: rgb(0.55, 0.55, 0.55),
            borderWidth: 0.5,
          });
        }
        progress(((i + 1) / embedded.length) * 0.7);
      }
      return { pdfs: [toBuffer(await savePdf(out))], pages: out.getPageCount() };
    }

    case 'resize': {
      const doc = await loadPdf(task.file);
      const o = task.opts;
      const pages = doc.getPages();
      const marginPt = mmToPt(clamp(o.marginMm, 0, 100));
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i]!;
        const g = geom(page);
        const target = targetSize(o, g.w, g.h);
        if (!target) throw new KitError('badSize');
        // Toạ độ thật (chưa xoay) của trang đích
        const swap = g.rot % 180 !== 0;
        const tw = swap ? target.height : target.width;
        const th = swap ? target.width : target.height;
        const { scale, ox, oy } = placeContent(g.box.width, g.box.height, tw, th, marginPt, o.mode);
        // Lệnh mới nhất bọc ngoài cùng → áp dụng sau cùng: dời về gốc → co giãn → căn giữa
        page.translateContent(-g.box.x, -g.box.y);
        page.scaleContent(scale, scale);
        page.translateContent(ox, oy);
        transformAnnotRects(page, (x, y) => [(x - g.box.x) * scale + ox, (y - g.box.y) * scale + oy]);
        page.setMediaBox(0, 0, tw, th);
        page.setCropBox(0, 0, tw, th);
        for (const k of ['BleedBox', 'TrimBox', 'ArtBox']) page.node.delete(PDFName.of(k));
        progress(((i + 1) / pages.length) * 0.7);
      }
      return { pdfs: [toBuffer(await savePdf(doc))], pages: pages.length };
    }

    case 'interleave': {
      const a = await loadPdf(task.front);
      const b = await loadPdf(task.back);
      const total = a.getPageCount() + b.getPageCount();
      if (total > LIMITS.maxPdfPages) throw new PdfError('tooManyPages', String(total));
      const out = await newDoc();
      const ca = await out.copyPages(a, a.getPageIndices());
      progress(0.3);
      const cb = await out.copyPages(b, b.getPageIndices());
      progress(0.5);
      for (const s of interleaveOrder(ca.length, cb.length, task.reverseBack)) out.addPage((s.src === 0 ? ca : cb)[s.index]!);
      return { pdfs: [toBuffer(await savePdf(out))], pages: out.getPageCount() };
    }

    case 'edit': {
      const doc = await loadPdf(task.file);
      const fonts = new Map<string, PDFFont>();
      const touched = await drawEdits(
        doc,
        task.objects,
        task.images,
        { prepare: isolate, image: (b) => embedImage(doc, b), font: (bold) => fontFor(doc, task.fonts, bold, fonts) },
        progress,
      );
      return { pdfs: [toBuffer(await savePdf(doc))], pages: doc.getPageCount(), touched };
    }

    case 'raster': {
      const src = await loadPdf(task.file);
      const count = src.getPageCount();
      const replace = new Map(task.pages.filter((p) => p.index >= 0 && p.index < count).map((p) => [p.index, p]));
      const keep = src.getPageIndices().filter((i) => !replace.has(i));
      const out = await newDoc();
      const copied = keep.length ? await out.copyPages(src, keep) : [];
      progress(0.3);
      let k = 0;
      for (let i = 0; i < count; i++) {
        const r = replace.get(i);
        if (!r) {
          out.addPage(copied[k++]!);
          continue;
        }
        const img = r.format === 'png' ? await out.embedPng(r.bytes) : await out.embedJpg(r.bytes);
        const page = out.addPage([r.width, r.height]);
        page.drawImage(img, { x: 0, y: 0, width: r.width, height: r.height });
        r.bytes = new ArrayBuffer(0);
        progress(0.3 + ((i + 1) / count) * 0.5);
      }
      return { pdfs: [toBuffer(await savePdf(out))], pages: out.getPageCount() };
    }
  }
}
