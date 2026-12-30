/**
 * Word (.docx) → PDF, chế độ nhanh (chạy trên mọi thiết bị, không tải thêm gì lớn):
 * 1. docx-preview dựng tài liệu thành HTML (mỗi trang Word ≈ một <section class="docx">) trong vùng ngoài màn hình.
 *    Ảnh nhúng dạng data: URL (useBase64URL) → không cần mạng/proxy. Bỏ font nhúng (CSP font-src 'self').
 * 2. Trang nào dài hơn khổ giấy nhiều (file không lưu vị trí ngắt trang, VD xuất từ Google Docs): dàn lại trang
 *    bằng cách chuyển các khối nội dung/dòng bảng sang trang mới (giữ lề, đầu trang, chân trang).
 * 3. Chụp từng trang bằng html2canvas-pro (×2), JPEG 0,9 → mỗi trang PDF có đúng khổ của trang Word (px × 0,75 = pt).
 *    Trang vẫn hơi dài → thu nhỏ cho vừa; quá dài → cắt ảnh tại hàng trắng (./logic.ts).
 * Hạn chế: PDF là ẢNH (không chọn được chữ); font máy không có được thay bằng font tương tự.
 */
import { OfficeError, assertUnzippedSize } from '@/lib/office/zip';
import {
  blankRowsOf,
  canvasToJpeg,
  captureElement,
  createStage,
  cropCanvas,
  ImagePdf,
  waitForAssets,
} from '@/lib/office/capture';
import { PX_TO_PT } from '@/lib/office/capture-logic';
import { releaseCanvas, yieldToUI } from '@/lib/pdf/pdfjs';
import { LIMITS } from '@/config/limits';
import { findPageCuts, markBlankRows, planFit, shrinkBox } from './logic';

export type WordStage = { k: 'render' } | { k: 'page'; n: number; total: number } | { k: 'save' };

const A4_RATIO = 297 / 210;

/** Tách bảng tại dòng đầu tiên vượt quá `limitBottom` (toạ độ màn hình). Trả về bảng chứa các dòng còn lại. */
function splitTable(table: HTMLTableElement, limitBottom: number): HTMLTableElement | null {
  const rows = Array.from(table.rows);
  const i = rows.findIndex((r) => r.getBoundingClientRect().bottom > limitBottom + 0.5);
  if (i <= 0) return null;
  const t2 = table.cloneNode(false) as HTMLTableElement;
  const colgroup = table.querySelector(':scope > colgroup');
  if (colgroup) t2.appendChild(colgroup.cloneNode(true));
  const parents = new Map<Element, Element>();
  for (const r of rows.slice(i)) {
    const p = r.parentElement;
    if (!p || p === table) t2.appendChild(r);
    else {
      let np = parents.get(p);
      if (!np) {
        np = p.cloneNode(false) as Element;
        parents.set(p, np);
        t2.appendChild(np);
      }
      np.appendChild(r);
    }
  }
  return t2;
}

/**
 * Dàn lại một "trang" quá dài thành nhiều trang khổ chuẩn: chuyển các khối con của <article> (đoạn, bảng…)
 * sang trang mới khi vượt đáy vùng nội dung. Mỗi trang mới sao chép đầu trang/chân trang.
 */
function repaginate(sec: HTMLElement): void {
  const pageH = parseFloat(getComputedStyle(sec).minHeight);
  if (!(pageH > 0)) return;
  let cur = sec;
  for (let guard = 0; guard < 2000; guard++) {
    if (planFit(cur.getBoundingClientRect().height, pageH, 0.15) !== 'split') return;
    const article = cur.querySelector<HTMLElement>(':scope > article');
    if (!article) return;
    const kids = Array.from(article.children) as HTMLElement[];
    if (kids.length === 0) return;
    const footer = cur.querySelector<HTMLElement>(':scope > footer');
    const header = cur.querySelector<HTMLElement>(':scope > header');
    const padB = parseFloat(getComputedStyle(cur).paddingBottom) || 0;
    const limit = cur.getBoundingClientRect().top + pageH - padB - (footer?.offsetHeight ?? 0);
    let idx = kids.findIndex((k) => k.getBoundingClientRect().bottom > limit + 0.5);
    if (idx < 0) return; // phần tràn không nằm trong nội dung chính (VD chú thích cuối trang)
    let tail: HTMLElement | null = null;
    const k = kids[idx]!;
    if (k instanceof HTMLTableElement && k.getBoundingClientRect().top < limit) {
      tail = splitTable(k, limit);
      if (tail) idx++;
    }
    if (idx === 0 && !tail) idx = 1; // khối đầu tiên đã cao hơn cả trang → để riêng
    if (idx >= kids.length && !tail) return;
    const next = cur.cloneNode(false) as HTMLElement;
    if (header) next.appendChild(header.cloneNode(true));
    const art = article.cloneNode(false) as HTMLElement;
    if (tail) art.appendChild(tail);
    for (const kk of kids.slice(idx)) art.appendChild(kk);
    next.appendChild(art);
    if (footer) next.appendChild(footer.cloneNode(true));
    cur.after(next);
    cur = next;
  }
}

/**
 * Chụp một trang HTML và thêm vào PDF (1 hoặc nhiều trang nếu phải cắt). Trang được CHUYỂN sang khung chụp `shot`
 * (bọc trong `frameClass` để giữ CSS của docx-preview), chụp xong thì gỡ hẳn khỏi DOM.
 */
async function addPage(
  pdf: ImagePdf,
  el: HTMLElement,
  shot: HTMLElement,
  frameClass: string,
  pageWpx: number,
  pageHpx: number,
): Promise<void> {
  const frame = document.createElement('div');
  frame.className = frameClass;
  frame.appendChild(el);
  shot.appendChild(frame);
  let canvas: HTMLCanvasElement;
  let rect: DOMRect;
  try {
    rect = el.getBoundingClientRect();
    canvas = await captureElement(el, shot, 2);
  } finally {
    frame.remove();
  }
  const pw = pageWpx * PX_TO_PT;
  const ph = pageHpx * PX_TO_PT;
  const plan = planFit(rect.height, pageHpx, 0.15);
  if (plan === 'exact') {
    await pdf.add(await canvasToJpeg(canvas), pw, ph);
    return;
  }
  if (plan === 'shrink') {
    await pdf.add(await canvasToJpeg(canvas), pw, ph, shrinkBox(pw, ph, rect.width, rect.height));
    return;
  }
  try {
    const k = canvas.height / Math.max(1, rect.height); // điểm ảnh canvas / px CSS
    const blank = blankRowsOf(canvas, markBlankRows);
    const cuts = [0, ...findPageCuts(blank, canvas.height, pageHpx * k), canvas.height];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const y0 = cuts[i]!;
      const y1 = cuts[i + 1]!;
      const piece = cropCanvas(canvas, y0, y1);
      const hPt = ((y1 - y0) / k) * PX_TO_PT;
      await pdf.add(await canvasToJpeg(piece), pw, ph, { x: 0, top: 0, w: pw, h: Math.min(ph, hPt) });
      if (pdf.pages > LIMITS.maxPdfPages) throw new OfficeError('tooLarge', 'pages');
    }
  } finally {
    releaseCanvas(canvas);
  }
}

export async function wordToPdf(
  file: File,
  report: (v: number | undefined, stage: WordStage) => void,
): Promise<{ bytes: Uint8Array; pages: number }> {
  const data = new Uint8Array(await file.arrayBuffer());
  assertUnzippedSize(data);
  report(undefined, { k: 'render' });
  const { renderAsync } = await import('docx-preview');
  // stage: nơi docx-preview dựng cả tài liệu; shot: khung chụp từng trang, chứa luôn các <style> của docx-preview
  // (thẻ <style> có hiệu lực toàn trang, và phải nằm trong phần được html2canvas sao chép).
  const stage = createStage();
  const shot = createStage();
  try {
    const styleBox = document.createElement('div');
    const body = document.createElement('div');
    shot.appendChild(styleBox);
    stage.appendChild(body);
    try {
      await renderAsync(data, body, styleBox, {
        className: 'docx',
        inWrapper: true,
        hideWrapperOnPrint: false,
        ignoreWidth: false,
        ignoreHeight: false,
        ignoreFonts: true,
        breakPages: true,
        ignoreLastRenderedPageBreak: false,
        experimental: true,
        trimXmlDeclaration: true,
        useBase64URL: true,
        renderHeaders: true,
        renderFooters: true,
        renderFootnotes: true,
        renderEndnotes: true,
        renderChanges: false,
        renderComments: false,
        renderAltChunks: false,
        debug: false,
      });
    } catch (e) {
      if (e instanceof RangeError) throw new OfficeError('tooLarge');
      throw new OfficeError('corrupt', String((e as Error)?.message ?? e));
    }
    await waitForAssets(stage);

    const pdf = new ImagePdf();
    let sections = Array.from(body.querySelectorAll<HTMLElement>('section.docx'));
    if (sections.length === 0) {
      // Không có trang nào (cấu trúc lạ): chụp cả tài liệu rồi cắt theo khổ A4 tại khoảng trắng
      const target = (body.firstElementChild as HTMLElement | null) ?? body;
      const w = target.getBoundingClientRect().width;
      if (!(w > 0)) throw new OfficeError('empty');
      report(0.5, { k: 'page', n: 1, total: 1 });
      await addPage(pdf, target, shot, '', w, w * A4_RATIO);
    } else {
      for (const s of sections) repaginate(s);
      sections = Array.from(body.querySelectorAll<HTMLElement>('section.docx'));
      if (sections.length > LIMITS.maxPdfPages) throw new OfficeError('tooLarge', 'pages');
      for (let i = 0; i < sections.length; i++) {
        report(i / sections.length, { k: 'page', n: i + 1, total: sections.length });
        const sec = sections[i]!;
        const cs = getComputedStyle(sec);
        const rect = sec.getBoundingClientRect();
        const wpx = parseFloat(cs.width) || rect.width;
        const hpx = parseFloat(cs.minHeight) || rect.height;
        await addPage(pdf, sec, shot, 'docx-wrapper', wpx, hpx);
        await yieldToUI();
      }
    }
    if (!pdf.pages) throw new OfficeError('empty');
    report(undefined, { k: 'save' });
    const bytes = await pdf.save(file.name.replace(/\.[^.]+$/, ''));
    return { bytes, pages: pdf.pages };
  } finally {
    stage.remove();
    shot.remove();
  }
}
