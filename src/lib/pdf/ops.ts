/**
 * Các thao tác PDF (pdf-lib) — tách khỏi worker.ts để test được trong Node.
 * Mọi PDF đầu ra đều qua savePdf → sanitizePdf (gỡ JavaScript/hành động tự chạy).
 */
import { PDFDocument, degrees } from '@cantoo/pdf-lib';
import { LIMITS } from '@/config/limits';
import { loadPdf, savePdf, PdfError } from './pdflib';
import { compressImages } from './compress';
import { addRotation } from './rotation';
import type { PdfResult, PdfTask } from './tasks';

/** Uint8Array → ArrayBuffer riêng (để transfer được). */
function toBuffer(u: Uint8Array): ArrayBuffer {
  if (u.byteOffset === 0 && u.byteLength === u.buffer.byteLength && u.buffer instanceof ArrayBuffer) return u.buffer;
  return u.slice().buffer as ArrayBuffer;
}

async function newDoc(): Promise<PDFDocument> {
  const doc = await PDFDocument.create();
  doc.setProducer('FastKit');
  doc.setCreator('FastKit');
  return doc;
}

export async function runPdfOp(task: PdfTask, progress: (v: number) => void): Promise<PdfResult> {
  switch (task.op) {
    case 'merge': {
      const out = await newDoc();
      let total = 0;
      for (let i = 0; i < task.files.length; i++) {
        const src = await loadPdf(task.files[i]!);
        total += src.getPageCount();
        if (total > LIMITS.maxPdfPages) throw new PdfError('tooManyPages', String(total));
        const pages = await out.copyPages(src, src.getPageIndices());
        for (const p of pages) out.addPage(p);
        progress(((i + 1) / task.files.length) * 0.85);
      }
      const bytes = await savePdf(out);
      return { pdfs: [toBuffer(bytes)], pages: out.getPageCount() };
    }
    case 'split': {
      const src = await loadPdf(task.file);
      const pdfs: ArrayBuffer[] = [];
      let pages = 0;
      for (let i = 0; i < task.groups.length; i++) {
        const group = task.groups[i]!;
        const out = await newDoc();
        const copied = await out.copyPages(src, group);
        for (const p of copied) out.addPage(p);
        pdfs.push(toBuffer(await savePdf(out)));
        pages += group.length;
        progress((i + 1) / task.groups.length);
      }
      return { pdfs, pages };
    }
    case 'rotate': {
      const doc = await loadPdf(task.file);
      doc.getPages().forEach((page, i) => {
        const delta = task.rotations[i] ?? 0;
        if (delta % 360 !== 0) page.setRotation(degrees(addRotation(page.getRotation().angle, delta)));
      });
      progress(0.5);
      return { pdfs: [toBuffer(await savePdf(doc))], pages: doc.getPageCount() };
    }
    case 'reorder': {
      const src = await loadPdf(task.file);
      const count = src.getPageCount();
      if (!task.order.length || task.order.some((i) => !Number.isInteger(i) || i < 0 || i >= count))
        throw new PdfError('empty');
      const out = await newDoc();
      const title = src.getTitle();
      if (title) out.setTitle(title);
      const copied = await out.copyPages(src, task.order);
      for (const p of copied) out.addPage(p);
      progress(0.6);
      return { pdfs: [toBuffer(await savePdf(out))], pages: out.getPageCount() };
    }
    case 'compress': {
      const doc = await loadPdf(task.file);
      const stats = await compressImages(doc, task.level, (v) => progress(v * 0.9));
      return { pdfs: [toBuffer(await savePdf(doc))], pages: doc.getPageCount(), compress: stats };
    }
    case 'images': {
      if (task.pages.length > LIMITS.maxPdfPages) throw new PdfError('tooManyPages', String(task.pages.length));
      const out = await newDoc();
      if (task.title) out.setTitle(task.title);
      for (let i = 0; i < task.pages.length; i++) {
        const { bytes, format, place } = task.pages[i]!;
        let img;
        try {
          img = format === 'jpeg' ? await out.embedJpg(bytes) : await out.embedPng(bytes);
        } catch (e) {
          throw new PdfError('decode', String((e as Error)?.message ?? e));
        }
        const page = out.addPage([place.pageW, place.pageH]);
        page.drawImage(img, { x: place.x, y: place.y, width: place.w, height: place.h });
        // Giải phóng tham chiếu tới dữ liệu gốc sớm
        task.pages[i] = { ...task.pages[i]!, bytes: new ArrayBuffer(0) };
        progress(((i + 1) / task.pages.length) * 0.9);
      }
      return { pdfs: [toBuffer(await savePdf(out))], pages: out.getPageCount() };
    }
  }
}
