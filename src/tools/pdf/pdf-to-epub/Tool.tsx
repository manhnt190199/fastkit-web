/**
 * PDF sang EPUB: đọc lớp chữ bằng pdf.js (luồng chính, lần lượt từng trang, nhường UI), dựng đoạn/tiêu đề bằng
 * logic của PDF sang Word, chia chương (./logic.ts) rồi ghi EPUB 3 (src/lib/epub/write.ts) — tất cả trong trình duyệt.
 * Trang không có lớp chữ (scan) được chèn thành ảnh JPEG (tuỳ chọn); công cụ KHÔNG có OCR.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withExtension } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { uuidV4 } from '@/lib/random';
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
import { PdfDrop, NumberField, Seg } from '@/lib/pdf-kit/ui';
import { useStoredOpts, bool, num, pick } from '@/lib/pdf-kit/useStoredOpts';
import { buildEpub } from '@/lib/epub/write';
import { toPiece, type FontFamily, type PageInput, type WordPiece } from '../pdf-to-word/logic';
import { buildEpubContent } from './logic';

const LANGS = ['vi', 'en', 'fr', 'de', 'es', 'zh', 'ja', 'ko'] as const;
type Lang = (typeof LANGS)[number];

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần chuyển sang EPUB vào đây',
    bookTitle: 'Tên sách',
    author: 'Tác giả',
    language: 'Ngôn ngữ của sách',
    langNames: { vi: 'Tiếng Việt', en: 'Tiếng Anh', fr: 'Tiếng Pháp', de: 'Tiếng Đức', es: 'Tiếng Tây Ban Nha', zh: 'Tiếng Trung', ja: 'Tiếng Nhật', ko: 'Tiếng Hàn' },
    split: 'Chia chương',
    byHeadings: 'Theo tiêu đề',
    byPages: 'Theo số trang',
    splitHint: 'Theo tiêu đề: nhận ra tiêu đề nhờ cỡ chữ lớn hơn thân bài; không tìm thấy tiêu đề thì tự chia theo số trang.',
    perChapter: 'Số trang PDF mỗi chương',
    strip: 'Bỏ đầu trang, chân trang và số trang lặp lại',
    scanImages: 'Chèn trang không có chữ (trang scan) thành ảnh',
    convert: 'Chuyển sang EPUB',
    reading: 'Đang đọc trang {n}/{total}…',
    building: 'Đang tạo file EPUB…',
    summary: '{chapters} chương · {size}',
    download: 'Tải file .epub',
    start: 'Mở đầu',
    pages: 'Trang {from}–{to}',
    page: 'Trang {n}',
    allScanned:
      'File này không có lớp chữ (thường là PDF scan hoặc ảnh chụp). EPUB chỉ chứa ảnh các trang nên không đổi cỡ chữ được. FastKit không có tính năng nhận dạng chữ (OCR).',
    noText:
      'File này không có lớp chữ (thường là PDF scan) nên không có gì để đưa vào EPUB. Hãy bật “Chèn trang không có chữ thành ảnh”, hoặc dùng phần mềm OCR trước. FastKit không có OCR.',
    someScanned: 'Không có lớp chữ ở {count} trang ({pages}) — {what}',
    asImages: 'các trang này được chèn thành ảnh.',
    skippedPages: 'các trang này bị bỏ qua.',
    note: 'EPUB tự dàn trang theo màn hình nên chỉ giữ chữ, tiêu đề và thứ tự đọc: hình ảnh trong trang chữ, bảng, chú thích và bố cục nhiều cột không được giữ nguyên. Chữ đậm/nghiêng thường bị mất vì PDF ít khi cho biết kiểu chữ.',
  },
  en: {
    dropTitle: 'Drop the PDF to convert to EPUB here',
    bookTitle: 'Book title',
    author: 'Author',
    language: 'Book language',
    langNames: { vi: 'Vietnamese', en: 'English', fr: 'French', de: 'German', es: 'Spanish', zh: 'Chinese', ja: 'Japanese', ko: 'Korean' },
    split: 'Split into chapters',
    byHeadings: 'By headings',
    byPages: 'By page count',
    splitHint: 'By headings: headings are detected by a larger font size than the body text; if none are found, the book is split by page count.',
    perChapter: 'PDF pages per chapter',
    strip: 'Remove repeated headers, footers and page numbers',
    scanImages: 'Insert pages without text (scanned pages) as images',
    convert: 'Convert to EPUB',
    reading: 'Reading page {n} of {total}…',
    building: 'Creating the EPUB file…',
    summary: '{chapters} chapters · {size}',
    download: 'Download .epub',
    start: 'Beginning',
    pages: 'Pages {from}–{to}',
    page: 'Page {n}',
    allScanned:
      'This file has no text layer (it is usually a scan or a photo). The EPUB only contains page images, so the text cannot reflow. FastKit does not include OCR (text recognition).',
    noText:
      'This file has no text layer (it is usually a scan), so there is nothing to put in the EPUB. Turn on “Insert pages without text as images” or run OCR software first. FastKit does not include OCR.',
    someScanned: 'No text layer on {count} pages ({pages}) — {what}',
    asImages: 'they were inserted as images.',
    skippedPages: 'they were skipped.',
    note: 'EPUB reflows to fit the screen, so only the text, headings and reading order are kept: images on text pages, tables, footnotes and multi-column layouts are not preserved. Bold and italic are often lost because PDFs rarely reveal font styles.',
  },
} as const;

interface Opts {
  split: 'headings' | 'pages';
  perChapter: number;
  strip: boolean;
  scanImages: boolean;
}

interface Result {
  blob: Blob;
  chapters: number;
  pages: number;
  scanned: number[];
  scanImages: boolean;
}

const SCAN_LONG_SIDE = 1600;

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

function fontStyle(page: PDFPageProxy, fontName: string, family: string | undefined): { bold?: boolean; italic?: boolean } {
  let bold = /bold|black|heavy/i.test(family ?? '');
  let italic = /italic|oblique/i.test(family ?? '');
  try {
    if (page.commonObjs.has(fontName)) {
      const f = page.commonObjs.get(fontName) as { bold?: unknown; black?: unknown; italic?: unknown } | null;
      bold ||= !!f?.bold || !!f?.black;
      italic ||= !!f?.italic;
    }
  } catch {
    // font chưa sẵn sàng → chữ thường
  }
  return { bold: bold || undefined, italic: italic || undefined };
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const ui = t(locale).ui;
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<Opts>('pdf-to-epub:opts', (v) => ({
    split: pick(v.split, ['headings', 'pages'] as const, 'headings'),
    perChapter: num(v.perChapter, 1, 200, 10),
    strip: bool(v.strip, true),
    scanImages: bool(v.scanImages, true),
  }));
  const [meta, setMeta] = useState({ title: '', author: '', lang: (locale === 'vi' ? 'vi' : 'en') as Lang });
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

  // Điền sẵn tên sách / tác giả từ thông tin của PDF
  useEffect(() => {
    if (!pdf) return;
    let alive = true;
    const fallback = pdf.file.name.replace(/\.pdf$/i, '');
    setMeta((m) => ({ ...m, title: fallback, author: '' }));
    pdf.doc
      .getMetadata()
      .then(({ info }) => {
        const i = info as { Title?: unknown; Author?: unknown };
        const title = typeof i.Title === 'string' && i.Title.trim() ? i.Title.trim() : fallback;
        const author = typeof i.Author === 'string' ? i.Author.trim() : '';
        if (alive) setMeta((m) => ({ ...m, title, author }));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [pdf]);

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
    const scanImages = o.scanImages;
    try {
      await loadPdfjs();
      const pages: PageInput[] = [];
      for (let i = 1; i <= pdf.pages; i++) {
        if (cancelRef.current) return;
        setProgress({ n: i, total: pdf.pages });
        const page = await pdf.doc.getPage(i);
        try {
          const vp = page.getViewport({ scale: 1 });
          const tc = await page.getTextContent();
          const hasText = tc.items.some((it) => 'str' in it && it.str.trim());
          if (!hasText) {
            if (!scanImages) {
              pages.push({ kind: 'text', widthPt: vp.width, heightPt: vp.height, pieces: [] });
              continue;
            }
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
            // Nạp font (để biết đậm/nghiêng khi pdf.js cho biết)
            await page.getOperatorList();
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
              const piece = toPiece(it.str, it.transform as number[], it.width, it.height, vp.transform, style);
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
      const built = buildEpubContent(pages, {
        split: o.split,
        pagesPerChapter: o.perChapter,
        stripHeaders: o.strip,
        labels: {
          start: L.start,
          pages: (from, to) => (from === to ? fmt(L.page, { n: from }) : fmt(L.pages, { from, to })),
          page: (n) => fmt(L.page, { n }),
        },
      });
      if (!built.chapters.length) {
        setError(built.scanned.length ? L.noText : fmt(P.noPages, { name: pdf.file.name }));
        return;
      }
      const bytes = buildEpub({
        title: meta.title.trim() || pdf.file.name.replace(/\.pdf$/i, ''),
        author: meta.author.trim(),
        language: meta.lang,
        identifier: `urn:uuid:${uuidV4()}`,
        chapters: built.chapters,
        images: built.images,
      });
      if (cancelRef.current) return;
      setResult({
        blob: new Blob([bytes as BlobPart], { type: 'application/epub+zip' }),
        chapters: built.chapters.length,
        pages: pdf.pages,
        scanned: built.scanned,
        scanImages,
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
    return <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />;

  if (result) {
    const allScanned = result.scanned.length === result.pages;
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={withExtension(pdf.file.name, 'epub')}
        summary={fmt(L.summary, { chapters: result.chapters, size: formatBytes(result.blob.size, locale) })}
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
              <p>
                {fmt(L.someScanned, {
                  count: result.scanned.length,
                  pages: pageList(result.scanned),
                  what: result.scanImages ? L.asImages : L.skippedPages,
                })}
              </p>
            </div>
          )
        )}
        <p class="hint">{L.note}</p>
      </ResultCard>
    );
  }

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={busy} />
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="p2e-title">
            {L.bookTitle}
          </label>
          <input
            id="p2e-title"
            class="field"
            type="text"
            maxLength={300}
            value={meta.title}
            disabled={busy}
            onInput={(e) => setMeta({ ...meta, title: e.currentTarget.value })}
          />
        </div>
        <div>
          <label class="label" for="p2e-author">
            {L.author}
          </label>
          <input
            id="p2e-author"
            class="field"
            type="text"
            maxLength={300}
            value={meta.author}
            disabled={busy}
            onInput={(e) => setMeta({ ...meta, author: e.currentTarget.value })}
          />
        </div>
        <div>
          <label class="label" for="p2e-lang">
            {L.language}
          </label>
          <select
            id="p2e-lang"
            class="field"
            value={meta.lang}
            disabled={busy}
            onChange={(e) => setMeta({ ...meta, lang: pick(e.currentTarget.value, LANGS, 'vi') })}
          >
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {L.langNames[l]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <Seg
            label={L.split}
            value={o.split}
            options={[
              { value: 'headings', label: L.byHeadings },
              { value: 'pages', label: L.byPages },
            ]}
            onChange={(split) => set({ split })}
            disabled={busy}
          />
          <p class="hint mt-1">{L.splitHint}</p>
        </div>
        <NumberField id="p2e-per" label={L.perChapter} value={o.perChapter} min={1} max={200} onChange={(perChapter) => set({ perChapter })} />
      </div>
      <div class="space-y-2">
        <label class="check">
          <input type="checkbox" checked={o.strip} disabled={busy} onChange={(e) => set({ strip: e.currentTarget.checked })} />
          <span>{L.strip}</span>
        </label>
        <label class="check">
          <input type="checkbox" checked={o.scanImages} disabled={busy} onChange={(e) => set({ scanImages: e.currentTarget.checked })} />
          <span>{L.scanImages}</span>
        </label>
      </div>
      <div class="space-y-3">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy} onClick={run}>
            <Icon name="dc-pdf-epub" />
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
          <ProgressBar value={(progress.n - 1) / progress.total} label={fmt(L.reading, { n: progress.n, total: progress.total })} />
        )}
        <ErrorMessage messages={error} />
        <p class="hint">{L.note}</p>
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
