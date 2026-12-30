/**
 * PDF sang ảnh: render từng trang bằng pdf.js (main thread, lần lượt từng trang, nhường UI giữa các trang),
 * xuất JPG/PNG ở 72/150/300 DPI (tự hạ nếu vượt giới hạn canvas), chọn tất cả trang hoặc khoảng trang.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { t, fmt } from '@/i18n';
import { canvasBlob, pageSizePt, releaseCanvas, renderPageToCanvas, yieldToUI } from '@/lib/pdf/pdfjs';
import { fitRenderSize } from '@/lib/pdf/render-size';
import { parsePageRanges, rangesToIndices } from '@/lib/pdf/ranges';
import { describePdfError, describeRangeError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { ResultFiles, ZipButton, type OutFile } from '@/lib/pdf/ResultFiles';

type Format = 'jpeg' | 'png';
const DPIS = [72, 150, 300] as const;

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần chuyển thành ảnh vào đây',
    format: 'Định dạng ảnh',
    formatHint: 'JPG nhẹ, hợp với trang có ảnh chụp. PNG nét hơn cho chữ và hình vẽ nhưng file lớn hơn.',
    dpi: 'Độ phân giải',
    dpiLabels: { 72: '72 DPI · xem màn hình', 150: '150 DPI · chuẩn', 300: '300 DPI · in ấn' },
    pages: 'Trang cần chuyển',
    all: 'Tất cả trang',
    some: 'Chọn trang',
    rangeLabel: 'Khoảng trang',
    rangePh: 'VD: 1-3, 5',
    count: 'Sẽ tạo {count} ảnh.',
    heavy: 'Nhiều trang ở 300 DPI sẽ tốn nhiều bộ nhớ và thời gian. Nếu trình duyệt chậm, hãy chọn ít trang hơn hoặc giảm DPI.',
    convert: 'Chuyển sang ảnh',
    converting: 'Đang tạo ảnh trang {n}/{total}…',
    reduced: 'Một số trang quá lớn nên được hạ xuống khoảng {dpi} DPI để không vượt giới hạn của trình duyệt.',
    summary: '{count} ảnh {format} · tổng {size}',
    pageWord: '-trang-',
    zipSuffix: '-anh',
  },
  en: {
    dropTitle: 'Drop the PDF to convert to images here',
    format: 'Image format',
    formatHint: 'JPG is smaller and suits photo pages. PNG is sharper for text and drawings but larger.',
    dpi: 'Resolution',
    dpiLabels: { 72: '72 DPI · screen', 150: '150 DPI · standard', 300: '300 DPI · print' },
    pages: 'Pages to convert',
    all: 'All pages',
    some: 'Select pages',
    rangeLabel: 'Page ranges',
    rangePh: 'e.g. 1-3, 5',
    count: '{count} images will be created.',
    heavy: 'Many pages at 300 DPI need a lot of memory and time. If your browser slows down, pick fewer pages or a lower DPI.',
    convert: 'Convert to images',
    converting: 'Rendering page {n} of {total}…',
    reduced: 'Some pages were too large and were rendered at about {dpi} DPI to stay within browser limits.',
    summary: '{count} {format} images · {size} in total',
    pageWord: '-page-',
    zipSuffix: '-images',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const ui = t(locale).ui;
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [format, setFormat] = useState<Format>('jpeg');
  const [dpi, setDpi] = useState<(typeof DPIS)[number]>(150);
  const [all, setAll] = useState(true);
  const [range, setRange] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ n: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<OutFile[] | null>(null);
  const [minDpi, setMinDpi] = useState<number | null>(null);
  const cancelRef = useRef(false);
  const urlsRef = useRef<string[]>([]);

  const revokeAll = () => {
    for (const u of urlsRef.current) URL.revokeObjectURL(u);
    urlsRef.current = [];
  };
  useEffect(
    () => () => {
      cancelRef.current = true;
      revokeAll();
    },
    [],
  );

  const pages = pdf?.pages ?? 0;
  const selection = useMemo(() => {
    if (!pages) return null;
    if (all) return { ok: true as const, indices: Array.from({ length: pages }, (_, i) => i) };
    const r = parsePageRanges(range, pages);
    return r.ok ? { ok: true as const, indices: rangesToIndices(r.ranges, true) } : r;
  }, [pages, all, range]);
  const selError = selection && !selection.ok && selection.error.kind !== 'empty' ? describeRangeError(selection.error, locale) : null;
  const count = selection?.ok ? selection.indices.length : 0;

  const reset = () => {
    cancelRef.current = true;
    revokeAll();
    clear();
    setResults(null);
    setError(null);
    setProgress(null);
    setMinDpi(null);
    setRange('');
  };

  const run = async () => {
    if (!pdf || !selection?.ok) return;
    const indices = selection.indices;
    cancelRef.current = false;
    setBusy(true);
    setError(null);
    setMinDpi(null);
    revokeAll();
    const out: OutFile[] = [];
    let lowest: number | null = null;
    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const pad = String(pages).length;
    try {
      for (let k = 0; k < indices.length; k++) {
        if (cancelRef.current) return;
        const n = indices[k]! + 1;
        setProgress({ n: k + 1, total: indices.length });
        const page = await pdf.doc.getPage(n);
        try {
          const size = pageSizePt(page);
          const fit = fitRenderSize(size.width, size.height, dpi);
          if (fit.reduced) lowest = Math.min(lowest ?? Infinity, fit.dpi);
          const canvas = await renderPageToCanvas(page, fit.scale);
          try {
            const blob = await canvasBlob(canvas, format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.92);
            const preview = URL.createObjectURL(blob);
            urlsRef.current.push(preview);
            out.push({ name: withSuffix(pdf.file.name, `${L.pageWord}${String(n).padStart(pad, '0')}`, ext), blob, preview });
          } finally {
            releaseCanvas(canvas);
          }
        } finally {
          page.cleanup();
        }
        await yieldToUI();
      }
      if (cancelRef.current) return;
      setMinDpi(lowest);
      setResults(out);
    } catch (e) {
      if (!cancelRef.current) setError(describePdfError(e, locale, pdf.file.name));
    } finally {
      if (cancelRef.current) {
        // Huỷ giữa chừng: dọn ảnh đã tạo
        for (const f of out) if (f.preview) URL.revokeObjectURL(f.preview);
      }
      setBusy(false);
      setProgress(null);
    }
  };

  if (results && pdf) {
    const total = results.reduce((s, f) => s + f.blob.size, 0);
    const one = results.length === 1 ? results[0]! : null;
    return (
      <ResultCard
        locale={locale}
        blob={one?.blob ?? null}
        filename={one?.name ?? ''}
        summary={fmt(L.summary, { count: results.length, format: format === 'jpeg' ? 'JPG' : 'PNG', size: formatBytes(total, locale) })}
        onReset={reset}
      >
        {minDpi != null && <p class="alert-info">{fmt(L.reduced, { dpi: minDpi })}</p>}
        {!one && <ZipButton locale={locale} files={results} zipName={withSuffix(pdf.file.name, L.zipSuffix, 'zip')} />}
        <ResultFiles locale={locale} files={results} maxShown={one ? 1 : 200} />
      </ResultCard>
    );
  }

  if (!pdf) {
    return (
      <div class="space-y-4">
        <Dropzone locale={locale} accept={['pdf']} toolId={toolId} onFiles={open} title={L.dropTitle} disabled={loading} />
        {loading && <ProgressBar label={P.reading} />}
        <ErrorMessage messages={openError} />
      </div>
    );
  }

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pages} onChange={reset} disabled={busy} />

      <div class="grid gap-5 sm:grid-cols-2">
        <div>
          <p class="label" id="p2i-format">
            {L.format}
          </p>
          <div class="seg" role="group" aria-labelledby="p2i-format">
            {(['jpeg', 'png'] as const).map((f) => (
              <button key={f} type="button" aria-pressed={format === f} onClick={() => setFormat(f)} disabled={busy}>
                {f === 'jpeg' ? 'JPG' : 'PNG'}
              </button>
            ))}
          </div>
          <p class="hint mt-1">{L.formatHint}</p>
        </div>
        <div>
          <p class="label" id="p2i-dpi">
            {L.dpi}
          </p>
          <div class="seg" role="group" aria-labelledby="p2i-dpi">
            {DPIS.map((d) => (
              <button key={d} type="button" aria-pressed={dpi === d} onClick={() => setDpi(d)} disabled={busy}>
                {L.dpiLabels[d]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <fieldset class="space-y-2">
        <legend class="label">{L.pages}</legend>
        <div class="flex flex-wrap gap-x-6">
          <label class="check">
            <input type="radio" name="p2i-pages" checked={all} onChange={() => setAll(true)} disabled={busy} />
            <span>{L.all}</span>
          </label>
          <label class="check">
            <input type="radio" name="p2i-pages" checked={!all} onChange={() => setAll(false)} disabled={busy} />
            <span>{L.some}</span>
          </label>
        </div>
        {!all && (
          <div class="max-w-md space-y-1">
            <label class="label" for="p2i-range">
              {L.rangeLabel}
            </label>
            <input
              id="p2i-range"
              class="field"
              type="text"
              autoComplete="off"
              spellcheck={false}
              placeholder={L.rangePh}
              value={range}
              onInput={(e) => setRange(e.currentTarget.value)}
              aria-invalid={!!selError}
              aria-describedby="p2i-range-hint"
              disabled={busy}
            />
            <p id="p2i-range-hint" class="hint">
              {P.rangeHint}
            </p>
          </div>
        )}
      </fieldset>

      <div aria-live="polite" class="space-y-2">
        {selError && <p class="alert-warning">{selError}</p>}
        {count > 0 && <p class="text-sm font-semibold">{fmt(L.count, { count })}</p>}
        {dpi === 300 && count > 20 && <p class="alert-warning">{L.heavy}</p>}
      </div>

      <div class="space-y-3">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy || !count} onClick={run}>
            <Icon name="pdf-image" />
            {busy ? ui.processing : L.convert}
          </button>
          {busy && (
            <button type="button" class="btn-secondary" onClick={() => (cancelRef.current = true)}>
              {ui.cancel}
            </button>
          )}
        </div>
        {busy && progress && (
          <ProgressBar value={(progress.n - 1) / progress.total} label={fmt(L.converting, { n: progress.n, total: progress.total })} />
        )}
        <ErrorMessage messages={error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
