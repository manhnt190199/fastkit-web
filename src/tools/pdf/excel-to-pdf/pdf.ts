/**
 * Vẽ bảng tính (đã dàn trang bởi ./logic.ts) thành PDF có CHỮ THẬT (chọn/tìm/sao chép được) bằng pdf-lib
 * + font tiếng Việt Nunito nhúng subset. Chạy được trong trình duyệt và Node (test).
 */
import {
  PDFDocument,
  clip,
  endPath,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
  type PDFFont,
  type PDFPage,
} from '@cantoo/pdf-lib';
import { LIMITS } from '@/config/limits';
import { savePdf } from '@/lib/pdf/pdflib';
import { cleanText, embedVnFont } from '@/lib/pdf-kit/font';
import { OfficeError } from '@/lib/office/zip';
import { baselineY, layoutSheet, lineX, type DrawPage, type LayoutOptions } from './logic';
import type { RGB, Workbook } from './xlsx';

const col = ([r, g, b]: RGB) => rgb(r / 255, g / 255, b / 255);

/** Thay ký tự font không có bằng "?" (tập ký tự tính một lần). */
export function makeSanitizer(font: PDFFont): (s: string) => string {
  const set = new Set(font.getCharacterSet());
  return (s: string) => {
    let out = '';
    for (const ch of cleanText(s)) {
      const cp = ch.codePointAt(0)!;
      out += ch === '\n' || set.has(cp) ? ch : ch === '\t' ? ' ' : '?';
    }
    return out;
  };
}

export function drawPage(page: PDFPage, p: DrawPage, fonts: { regular: PDFFont; bold: PDFFont }): void {
  const H = p.height;
  for (const f of p.fills)
    page.drawRectangle({ x: f.x, y: H - f.y - f.h, width: f.w, height: f.h, color: col(f.color) });
  for (const l of p.lines)
    page.drawLine({
      start: { x: l.x1, y: H - l.y1 },
      end: { x: l.x2, y: H - l.y2 },
      thickness: l.w,
      color: col(l.color),
    });
  for (const t of p.texts) {
    const font = t.bold ? fonts.bold : fonts.regular;
    const color = col(t.color);
    if (t.clip)
      page.pushOperators(pushGraphicsState(), rectangle(t.x, H - t.y - t.h, t.w, t.h), clip(), endPath());
    t.lines.forEach((line, i) => {
      if (!line) return;
      const by = baselineY(t, i);
      if (by - t.size > t.y + t.h + t.lineH) return; // dòng nằm hẳn ngoài ô
      const x = lineX(t, i);
      page.drawText(line, { x, y: H - by, size: t.size, font, color });
      if (t.underline) {
        const uy = H - by - t.size * 0.12;
        page.drawLine({
          start: { x, y: uy },
          end: { x: x + (t.widths[i] ?? 0), y: uy },
          thickness: Math.max(0.3, t.size * 0.06),
          color,
        });
      }
    });
    if (t.clip) page.pushOperators(popGraphicsState());
  }
}

export interface XlsxPdfInput {
  wb: Workbook;
  /** Chỉ số các trang tính cần in, theo thứ tự. */
  sheets: number[];
  opts: Omit<LayoutOptions, 'sanitize'>;
  fonts: { regular: ArrayBuffer; bold: ArrayBuffer };
  title?: string;
  onProgress?: (v: number) => void;
  /** Nhường luồng chính giữa các trang tính (trình duyệt). */
  yieldFn?: () => Promise<void>;
}

/** Dựng PDF từ workbook. Ném OfficeError('empty') nếu các trang tính đã chọn đều trống. */
export async function xlsxToPdf(input: XlsxPdfInput): Promise<{ bytes: Uint8Array; pages: number }> {
  const { wb, sheets, opts, onProgress, yieldFn } = input;
  const doc = await PDFDocument.create();
  const regular = await embedVnFont(doc, input.fonts.regular);
  const bold = await embedVnFont(doc, input.fonts.bold);
  const sanitize = makeSanitizer(regular);
  const fonts = { regular, bold };
  const measure = (s: string, size: number, b: boolean) => (b ? bold : regular).widthOfTextAtSize(s, size);
  let count = 0;
  for (let k = 0; k < sheets.length; k++) {
    const sheet = wb.sheets[sheets[k]!];
    if (!sheet) continue;
    const pages = layoutSheet(wb, sheet, { ...opts, sanitize }, measure);
    count += pages.length;
    if (count > LIMITS.maxPdfPages) throw new OfficeError('tooLarge', 'pages');
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i]!;
      drawPage(doc.addPage([p.width, p.height]), p, fonts);
      if (yieldFn && i % 20 === 19) await yieldFn();
    }
    onProgress?.((k + 1) / sheets.length);
    if (yieldFn) await yieldFn();
  }
  if (!count) throw new OfficeError('empty');
  if (input.title) doc.setTitle(input.title);
  doc.setProducer('FastKit');
  doc.setCreator('FastKit');
  return { bytes: await savePdf(doc), pages: count };
}
