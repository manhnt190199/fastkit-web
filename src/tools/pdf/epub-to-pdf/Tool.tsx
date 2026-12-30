/**
 * EPUB sang PDF: đọc sách bằng src/lib/epub (luồng chính — cần DOMParser), chuẩn bị ảnh (JPEG/PNG giữ nguyên,
 * GIF/WebP/BMP đổi sang PNG bằng canvas), rồi dàn trang + ghi PDF chữ thật trong Worker (./layout.ts, ./worker.ts)
 * với font Nunito tự host (tiếng Việt). Nội dung EPUB không bao giờ được chèn vào trang.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { withExtension } from '@/lib/security/filename';
import { detectKind } from '@/lib/security/magic-bytes';
import { parseDimensions } from '@/lib/security/image-dimensions';
import { formatBytes } from '@/lib/format';
import { t, fmt } from '@/i18n';
import { LIMITS } from '@/config/limits';
import { runWorker } from '@/lib/worker-client';
import { loadFonts } from '@/lib/pdf-kit/fonts';
import { describeKitError } from '@/lib/pdf-kit/strings';
import { Seg } from '@/lib/pdf-kit/ui';
import { useStoredOpts, pick, bool } from '@/lib/pdf-kit/useStoredOpts';
import { EpubDrop, EpubFileBar, EPUB_T, useEpubFile } from '@/lib/epub/ui';
import type { EpubBook } from '@/lib/epub/model';
import type { EpubPdfImage, EpubPdfOptions, EpubPdfResult, EpubPdfTask, PaperId } from './layout';

const T = {
  vi: {
    dropTitle: 'Kéo thả file EPUB cần chuyển sang PDF vào đây',
    paper: 'Khổ giấy',
    fontSize: 'Cỡ chữ',
    fontSizes: { 10: 'Nhỏ', 11: 'Vừa', 12: 'Lớn', 14: 'Rất lớn' },
    margin: 'Lề',
    margins: { 10: 'Hẹp', 15: 'Vừa', 20: 'Rộng' },
    images: 'Giữ hình ảnh trong sách',
    tocPage: 'Thêm trang mục lục ở đầu (bấm vào để tới chương)',
    pageNumbers: 'Đánh số trang ở chân trang',
    hintA5: 'Khổ A5 gần với khổ sách in, đọc thoải mái trên điện thoại và máy tính bảng.',
    convert: 'Chuyển sang PDF',
    preparing: 'Đang chuẩn bị hình ảnh…',
    fonts: 'Đang tải font tiếng Việt…',
    building: 'Đang dàn trang… {pct}%',
    summary: '{pages} trang · {size}',
    missing:
      'Có {count} ký tự font không hỗ trợ (VD chữ Hán, Ả Rập, Thái, biểu tượng cảm xúc) đã được thay bằng dấu “?”.',
    skipped: '{count} hình không đưa được vào PDF (định dạng SVG, file hỏng hoặc quá lớn).',
    note: 'Bố cục được dàn lại theo khổ giấy đã chọn với font Nunito: chữ chọn, tìm và sao chép được; dấu trang (bookmark) theo mục lục của sách. Kiểu trình bày riêng của sách (font, màu, căn lề, bảng phức tạp) không được giữ nguyên.',
  },
  en: {
    dropTitle: 'Drop the EPUB file to convert to PDF here',
    paper: 'Paper size',
    fontSize: 'Font size',
    fontSizes: { 10: 'Small', 11: 'Medium', 12: 'Large', 14: 'Extra large' },
    margin: 'Margins',
    margins: { 10: 'Narrow', 15: 'Normal', 20: 'Wide' },
    images: 'Keep the book’s images',
    tocPage: 'Add a table of contents page at the start (click to jump to a chapter)',
    pageNumbers: 'Number the pages in the footer',
    hintA5: 'A5 is close to a printed book and comfortable to read on phones and tablets.',
    convert: 'Convert to PDF',
    preparing: 'Preparing images…',
    fonts: 'Loading the font…',
    building: 'Laying out pages… {pct}%',
    summary: '{pages} pages · {size}',
    missing:
      '{count} characters the font does not support (e.g. Chinese, Arabic, Thai, emoji) were replaced with “?”.',
    skipped: '{count} images could not be added to the PDF (SVG format, damaged or too large).',
    note: 'The book is laid out again on the chosen paper size with the Nunito font: text is selectable, searchable and copyable, and bookmarks follow the book’s table of contents. The book’s own styling (fonts, colors, alignment, complex tables) is not preserved.',
  },
} as const;

const PAPERS = ['a4', 'a5', 'letter'] as const satisfies readonly PaperId[];
const SIZES = [10, 11, 12, 14] as const;
const MARGINS = [10, 15, 20] as const;

type Opts = Omit<EpubPdfOptions, 'fontSize' | 'marginMm'> & {
  fontSize: (typeof SIZES)[number];
  marginMm: (typeof MARGINS)[number];
};

interface Result {
  blob: Blob;
  pages: number;
  missing: number;
  skipped: number;
}

/** Ảnh dùng trong sách → JPEG/PNG cho pdf-lib. GIF/WebP/BMP đổi sang PNG bằng canvas. Không được → null. */
async function prepareImage(src: string, data: Uint8Array): Promise<EpubPdfImage | null> {
  const kind = detectKind(data.subarray(0, 64));
  if (kind !== 'jpeg' && kind !== 'png' && kind !== 'gif' && kind !== 'webp' && kind !== 'bmp') return null;
  const dim = parseDimensions(kind, data.subarray(0, 256 * 1024));
  if (!dim || dim.width * dim.height > LIMITS.maxImagePixels || !dim.width || !dim.height) return null;
  if (kind === 'jpeg' || kind === 'png') return { src, data, kind };
  try {
    const bmp = await createImageBitmap(new Blob([data as BlobPart]));
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    c.getContext('2d')?.drawImage(bmp, 0, 0);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
    c.width = 0;
    c.height = 0;
    return blob ? { src, data: new Uint8Array(await blob.arrayBuffer()), kind: 'png' } : null;
  } catch {
    return null;
  }
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const { epub, progress: openProgress, error: openError, open, clear } = useEpubFile(locale, true);
  const [o, set] = useStoredOpts<Opts>('epub-to-pdf:opts', (v) => ({
    paper: pick(v.paper, PAPERS, 'a5'),
    fontSize: SIZES.includes(v.fontSize as never) ? (v.fontSize as Opts['fontSize']) : 11,
    marginMm: MARGINS.includes(v.marginMm as never) ? (v.marginMm as Opts['marginMm']) : 15,
    images: bool(v.images, true),
    tocPage: bool(v.tocPage, true),
    pageNumbers: bool(v.pageNumbers, true),
  }));
  const [busy, setBusy] = useState<{ label: string; value?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  // Đổi tuỳ chọn → kết quả cũ không còn đúng
  useEffect(() => setResult(null), [o, epub]);

  const reset = () => {
    abort.current?.abort();
    clear();
    setResult(null);
    setError(null);
    setBusy(null);
  };

  const run = async (book: EpubBook, file: File) => {
    const ctl = new AbortController();
    abort.current = ctl;
    setError(null);
    setResult(null);
    try {
      let skipped = 0;
      const images: EpubPdfImage[] = [];
      if (o.images) {
        setBusy({ label: L.preparing });
        const used = new Set<string>();
        for (const ch of book.chapters) for (const b of ch.blocks) if (b.k === 'img') used.add(b.src);
        for (const src of used) {
          if (ctl.signal.aborted) return;
          const data = book.images.get(src);
          const img = data ? await prepareImage(src, data) : null;
          if (img) images.push(img);
          else skipped++;
        }
      }
      setBusy({ label: L.fonts });
      const { fonts, transfer } = await loadFonts({ regular: true, bold: true });
      if (ctl.signal.aborted) return;
      const task: EpubPdfTask = {
        fonts: { regular: fonts.regular!, bold: fonts.bold! },
        meta: { title: book.title || file.name.replace(/\.epub$/i, ''), author: book.author, language: book.language },
        chapters: book.chapters.map((c) => ({ title: c.title, blocks: c.blocks })),
        toc: book.toc,
        images,
        opts: o,
        labels: { contents: locale === 'vi' ? 'Mục lục' : 'Contents' },
      };
      setBusy({ label: fmt(L.building, { pct: 0 }), value: 0 });
      // Sách dài trên máy yếu có thể mất vài phút → cho thời gian gấp đôi mức mặc định
      const res = await runWorker<EpubPdfResult>(
        () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
        task,
        transfer,
        {
          signal: ctl.signal,
          timeoutMs: LIMITS.workerTimeoutMs * 2,
          onProgress: (v) => setBusy({ label: fmt(L.building, { pct: Math.round(v * 100) }), value: v }),
        },
      );
      setResult({
        blob: new Blob([res.pdf as BlobPart], { type: 'application/pdf' }),
        pages: res.pages,
        missing: res.missingChars,
        skipped: skipped + res.skippedImages,
      });
    } catch (e) {
      if (!ctl.signal.aborted) setError(describeKitError(e, locale, file.name));
    } finally {
      if (abort.current === ctl) setBusy(null);
    }
  };

  if (!epub)
    return (
      <EpubDrop locale={locale} toolId={toolId} title={L.dropTitle} progress={openProgress} error={openError} onFiles={open} />
    );

  if (result)
    return (
      <div class="space-y-5">
        <EpubFileBar locale={locale} epub={epub} onChange={reset} />
        <ResultCard
          locale={locale}
          blob={result.blob}
          filename={withExtension(epub.file.name, 'pdf')}
          summary={fmt(L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
          onReset={reset}
        >
          {result.missing > 0 && (
            <div class="alert-warning">
              <Icon name="alert" class="mt-0.5 shrink-0" />
              <p>{fmt(L.missing, { count: result.missing })}</p>
            </div>
          )}
          {result.skipped > 0 && (
            <div class="alert-info">
              <Icon name="info" class="mt-0.5 shrink-0" />
              <p>{fmt(L.skipped, { count: result.skipped })}</p>
            </div>
          )}
          <p class="hint">{L.note}</p>
        </ResultCard>
      </div>
    );

  const disabled = !!busy;
  return (
    <div class="space-y-5">
      <EpubFileBar locale={locale} epub={epub} onChange={reset} disabled={disabled} />
      <div class="grid gap-5 sm:grid-cols-2">
        <div>
          <Seg
            label={L.paper}
            value={o.paper}
            options={PAPERS.map((p) => ({ value: p, label: p === 'letter' ? 'Letter' : p.toUpperCase() }))}
            onChange={(paper) => set({ paper })}
            disabled={disabled}
          />
          <p class="hint mt-1">{L.hintA5}</p>
        </div>
        <Seg
          label={L.fontSize}
          value={o.fontSize}
          options={SIZES.map((s) => ({ value: s, label: `${L.fontSizes[s]} · ${s}pt` }))}
          onChange={(fontSize) => set({ fontSize })}
          disabled={disabled}
        />
        <Seg
          label={L.margin}
          value={o.marginMm}
          options={MARGINS.map((m) => ({ value: m, label: `${L.margins[m]} · ${m} mm` }))}
          onChange={(marginMm) => set({ marginMm })}
          disabled={disabled}
        />
      </div>
      <div class="space-y-2">
        <label class="check">
          <input type="checkbox" checked={o.images} disabled={disabled} onChange={(e) => set({ images: e.currentTarget.checked })} />
          <span>{L.images}</span>
        </label>
        <label class="check">
          <input type="checkbox" checked={o.tocPage} disabled={disabled} onChange={(e) => set({ tocPage: e.currentTarget.checked })} />
          <span>{L.tocPage}</span>
        </label>
        <label class="check">
          <input
            type="checkbox"
            checked={o.pageNumbers}
            disabled={disabled}
            onChange={(e) => set({ pageNumbers: e.currentTarget.checked })}
          />
          <span>{L.pageNumbers}</span>
        </label>
      </div>
      <div class="space-y-3">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary w-full sm:w-auto" disabled={disabled} onClick={() => void run(epub.book, epub.file)}>
            <Icon name="dc-epub-pdf" />
            {busy ? ui.processing : L.convert}
          </button>
          {busy && (
            <button type="button" class="btn-secondary" onClick={() => abort.current?.abort()}>
              {ui.cancel}
            </button>
          )}
        </div>
        {busy && <ProgressBar value={busy.value} label={busy.label} />}
        <ErrorMessage messages={error} />
        <p class="hint">{L.note}</p>
        <p class="hint">{EPUB_T[locale].privacy}</p>
      </div>
    </div>
  );
}
