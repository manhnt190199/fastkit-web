/**
 * PDF sang Word: đọc lớp chữ bằng pdf.js (main thread, lần lượt từng trang, nhường UI), dựng lại đoạn văn,
 * tiêu đề, kiểu chữ (./logic.ts) rồi ghi file .docx (src/lib/ooxml/docx.ts) — tất cả trong trình duyệt.
 * Trang không có lớp chữ (scan) được chèn thành ảnh JPEG; công cụ KHÔNG có OCR.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withExtension } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { t, fmt } from '@/i18n';
import {
  canvasBlob,
  loadPdfjs,
  releaseCanvas,
  renderPageToCanvas,
  yieldToUI,
  type PDFPageProxy,
} from '@/lib/pdf/pdfjs';
import { fitRenderSize } from '@/lib/pdf/render-size';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { PdfDrop } from '@/lib/pdf-kit/ui';
import { useStoredOpts, bool } from '@/lib/pdf-kit/useStoredOpts';
import { buildDocx, DOCX_MIME } from '@/lib/ooxml/docx';
import { buildWordDocument, toPiece, type FontFamily, type PageInput, type WordPiece } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần chuyển sang Word vào đây',
    pageBreaks: 'Ngắt trang giống bản PDF (mỗi trang PDF bắt đầu một trang Word mới)',
    convert: 'Chuyển sang Word',
    converting: 'Đang đọc trang {n}/{total}…',
    building: 'Đang tạo file Word…',
    summary: '{pages} trang · {size}',
    download: 'Tải file .docx',
    allScanned:
      'File này không có lớp chữ (thường là PDF scan hoặc ảnh chụp). File Word chỉ chứa ảnh của các trang nên không sửa được chữ. FastKit không có tính năng nhận dạng chữ (OCR).',
    someScanned:
      'Không có lớp chữ ở {count} trang ({pages}) — các trang này được chèn thành ảnh vì công cụ không có OCR.',
    pictures:
      'Trang {pages} có hình ảnh. Công cụ chỉ chép chữ, hình ảnh trong trang chữ không được đưa sang Word.',
    note: 'Bố cục được dựng lại gần đúng từ vị trí chữ: đoạn văn, tiêu đề, căn lề và cỡ chữ thường giữ được; bảng, văn bản nhiều cột, chú thích và hình vẽ có thể khác bản gốc. Hãy rà lại trước khi dùng.',
    boldNote:
      'Chữ đậm/nghiêng thường không giữ được vì phần lớn PDF không cho biết kiểu chữ của font nhúng — có thể cần định dạng lại. Tiêu đề vẫn được nhận ra nhờ cỡ chữ.',
  },
  en: {
    dropTitle: 'Drop the PDF to convert to Word here',
    pageBreaks: 'Keep page breaks (each PDF page starts a new Word page)',
    convert: 'Convert to Word',
    converting: 'Reading page {n} of {total}…',
    building: 'Creating the Word file…',
    summary: '{pages} pages · {size}',
    download: 'Download .docx',
    allScanned:
      'This file has no text layer (it is usually a scan or a photo). The Word file only contains images of the pages, so the text is not editable. FastKit does not include OCR (text recognition).',
    someScanned:
      'No text layer on {count} pages ({pages}) — these pages were inserted as images because OCR is not included.',
    pictures:
      'Pages {pages} contain images. Only the text is copied; images on text pages are not included in the Word file.',
    note: 'The layout is rebuilt approximately from text positions: paragraphs, headings, alignment and font sizes usually survive; tables, multi-column text, footnotes and drawings may differ from the original. Please review before use.',
    boldNote:
      'Bold and italic are usually lost because most PDFs do not reveal the style of embedded fonts — you may need to reapply them. Headings are still detected from the font size.',
  },
} as const;

interface Opts {
  pageBreaks: boolean;
}

interface Result {
  blob: Blob;
  pages: number;
  scanned: number[];
  pictures: number[];
}

/** Cạnh dài tối đa (pixel) khi chèn trang scan thành ảnh. */
const SCAN_LONG_SIDE = 1700;

/** Rút gọn danh sách trang: 1, 2, 3, 7 → "1–3, 7"; dài quá thì thêm "…". */
function pageList(pages: number[], max = 12): string {
  const parts: string[] = [];
  let i = 0;
  while (i < pages.length) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j]! + 1) j++;
    parts.push(j > i ? `${pages[i]}–${pages[j]}` : String(pages[i]));
    i = j + 1;
  }
  return parts.length > max ? `${parts.slice(0, max).join(', ')}, …` : parts.join(', ');
}

const familyOf = (f: string | undefined): FontFamily | undefined =>
  f === 'serif' || f === 'sans-serif' || f === 'monospace' ? f : undefined;

/** Đậm/nghiêng của font: pdf.js chỉ cho biết khi phải thay bằng font hệ thống (suy ra từ tên font) — hiếm gặp. */
function fontStyle(
  page: PDFPageProxy,
  fontName: string,
  family: string | undefined,
): { bold?: boolean; italic?: boolean } {
  let bold = /bold|black|heavy/i.test(family ?? '');
  let italic = /italic|oblique/i.test(family ?? '');
  try {
    if (page.commonObjs.has(fontName)) {
      const f = page.commonObjs.get(fontName) as { bold?: unknown; black?: unknown; italic?: unknown } | null;
      bold ||= !!f?.bold || !!f?.black;
      italic ||= !!f?.italic;
    }
  } catch {
    // Font chưa sẵn sàng → bỏ qua, giữ chữ thường
  }
  return { bold: bold || undefined, italic: italic || undefined };
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const ui = t(locale).ui;
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<Opts>('pdf-to-word:opts', (v) => ({ pageBreaks: bool(v.pageBreaks, true) }));
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ n: number; total: number } | null>(null);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const cancelRef = useRef(false);

  useEffect(
    () => () => {
      cancelRef.current = true;
    },
    [],
  );

  const reset = () => {
    cancelRef.current = true;
    clear();
    setResult(null);
    setError(null);
    setProgress(null);
  };

  const run = async () => {
    if (!pdf) return;
    cancelRef.current = false;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const lib = await loadPdfjs();
      const imageOps = new Set([
        lib.OPS.paintImageXObject,
        lib.OPS.paintInlineImageXObject,
        lib.OPS.paintImageXObjectRepeat,
      ]);
      const pages: PageInput[] = [];
      const pictures: number[] = [];
      for (let i = 1; i <= pdf.pages; i++) {
        if (cancelRef.current) return;
        setProgress({ n: i, total: pdf.pages });
        const page = await pdf.doc.getPage(i);
        try {
          const vp = page.getViewport({ scale: 1 });
          const tc = await page.getTextContent();
          const hasText = tc.items.some((it) => 'str' in it && it.str.trim());
          if (!hasText) {
            // Trang scan: chèn ảnh cả trang (không có OCR)
            const fit = fitRenderSize(vp.width, vp.height, 150);
            const scale = Math.min(fit.scale, SCAN_LONG_SIDE / Math.max(vp.width, vp.height, 1));
            const canvas = await renderPageToCanvas(page, scale);
            try {
              const blob = await canvasBlob(canvas, 'image/jpeg', 0.85);
              pages.push({
                kind: 'image',
                widthPt: vp.width,
                heightPt: vp.height,
                data: new Uint8Array(await blob.arrayBuffer()),
                widthPx: canvas.width,
                heightPx: canvas.height,
              });
            } finally {
              releaseCanvas(canvas);
            }
          } else {
            // Danh sách lệnh vẽ: nạp thông tin font (đậm/nghiêng) và biết trang có hình ảnh hay không
            const ops = await page.getOperatorList();
            if (ops.fnArray.some((fn) => imageOps.has(fn))) pictures.push(i);
            const styleCache = new Map<string, { bold?: boolean; italic?: boolean; family?: FontFamily }>();
            const pieces: WordPiece[] = [];
            for (const it of tc.items) {
              if (!('str' in it) || !it.str) continue;
              let style = styleCache.get(it.fontName);
              if (!style) {
                const fam = tc.styles[it.fontName]?.fontFamily;
                style = { ...fontStyle(page, it.fontName, fam), family: familyOf(fam) };
                styleCache.set(it.fontName, style);
              }
              const piece = toPiece(
                it.str,
                it.transform as number[],
                it.width,
                it.height,
                vp.transform,
                style,
              );
              if (piece) pieces.push(piece);
            }
            pages.push({ kind: 'text', widthPt: vp.width, heightPt: vp.height, pieces });
          }
        } finally {
          page.cleanup();
        }
        await yieldToUI();
      }
      if (cancelRef.current) return;
      setBuilding(true);
      await yieldToUI();
      const built = buildWordDocument(pages, { pageBreaks: o.pageBreaks });
      const bytes = buildDocx({
        blocks: built.blocks,
        page: built.page,
        font: built.font,
        sizeHalfPt: built.sizeHalfPt,
        lang: locale === 'vi' ? 'vi-VN' : 'en-US',
        title: pdf.file.name.replace(/\.pdf$/i, ''),
      });
      if (cancelRef.current) return;
      setResult({
        blob: new Blob([bytes as BlobPart], { type: DOCX_MIME }),
        pages: pdf.pages,
        scanned: built.imagePages,
        pictures,
      });
    } catch (e) {
      if (!cancelRef.current) setError(describePdfError(e, locale, pdf.file.name));
    } finally {
      setBusy(false);
      setBuilding(false);
      setProgress(null);
    }
  };

  if (!pdf)
    return (
      <PdfDrop
        locale={locale}
        toolId={toolId}
        title={L.dropTitle}
        loading={loading}
        error={openError}
        onFiles={open}
      />
    );

  if (result) {
    const allScanned = result.scanned.length === result.pages;
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={withExtension(pdf.file.name, 'docx')}
        summary={fmt(L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
        downloadLabel={L.download}
      >
        {allScanned ? (
          <div class="alert-warning">
            <Icon name="alert" class="mt-0.5 shrink-0" />
            <p>{L.allScanned}</p>
          </div>
        ) : (
          result.scanned.length > 0 && (
            <div class="alert-warning">
              <Icon name="alert" class="mt-0.5 shrink-0" />
              <p>{fmt(L.someScanned, { count: result.scanned.length, pages: pageList(result.scanned) })}</p>
            </div>
          )
        )}
        {result.pictures.length > 0 && (
          <div class="alert-info">
            <Icon name="info" class="mt-0.5 shrink-0" />
            <p>{fmt(L.pictures, { pages: pageList(result.pictures) })}</p>
          </div>
        )}
        <p class="hint">{L.note}</p>
      </ResultCard>
    );
  }

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={busy} />
      <label class="check">
        <input
          type="checkbox"
          checked={o.pageBreaks}
          disabled={busy}
          onChange={(e) => set({ pageBreaks: e.currentTarget.checked })}
        />
        <span>{L.pageBreaks}</span>
      </label>
      <div class="space-y-3">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy} onClick={run}>
            <Icon name="pd-word" />
            {busy ? ui.processing : L.convert}
          </button>
          {busy && (
            <button type="button" class="btn-secondary" onClick={() => (cancelRef.current = true)}>
              {ui.cancel}
            </button>
          )}
        </div>
        {busy && building && <ProgressBar label={L.building} />}
        {busy && !building && progress && (
          <ProgressBar
            value={(progress.n - 1) / progress.total}
            label={fmt(L.converting, { n: progress.n, total: progress.total })}
          />
        )}
        <ErrorMessage messages={error} />
        <p class="hint">{L.note}</p>
        <p class="hint">{L.boldNote}</p>
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
