/**
 * Tách PDF: theo khoảng trang (mỗi khoảng một file hoặc gộp), mỗi trang một file, hoặc cứ N trang một file.
 * Xem trước trang bằng pdf.js; tách bằng pdf-lib trong Web Worker; nhiều file → tải .zip.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { LIMITS } from '@/config/limits';
import { fmt } from '@/i18n';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import { describePdfError, describeRangeError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { usePdfThumbnails } from '@/lib/pdf/thumbnails';
import { groupLabel } from '@/lib/pdf/ranges';
import { FileBar } from '@/lib/pdf/FileBar';
import { PageThumb } from '@/lib/pdf/PageThumb';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { ResultFiles, ZipButton, type OutFile } from '@/lib/pdf/ResultFiles';
import { planSplit, type SplitMode } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần tách vào đây',
    mode: 'Cách tách',
    modes: { ranges: 'Theo khoảng trang', single: 'Mỗi trang một file', every: 'Cứ N trang một file' },
    ranges: 'Khoảng trang',
    rangesPh: 'VD: 1-3, 5, 8-10',
    merge: 'Gộp tất cả khoảng đã chọn thành một file PDF',
    every: 'Số trang mỗi file',
    everyErr: 'Số trang mỗi file phải từ 1 đến {max}.',
    willCreate: 'Sẽ tạo {count} file PDF.',
    selected: 'Trang được chọn có viền màu và dấu ✓.',
    split: 'Tách PDF',
    splitting: 'Đang tách…',
    summaryOne: '1 file PDF, {pages} trang · {size}',
    summaryMany: '{count} file PDF · tổng {size}',
    more: 'Còn {count} file khác — có trong file .zip.',
    selectedMark: 'được chọn',
  },
  en: {
    dropTitle: 'Drop the PDF to split here',
    mode: 'Split mode',
    modes: { ranges: 'By page ranges', single: 'One file per page', every: 'Every N pages' },
    ranges: 'Page ranges',
    rangesPh: 'e.g. 1-3, 5, 8-10',
    merge: 'Combine all selected ranges into a single PDF',
    every: 'Pages per file',
    everyErr: 'Pages per file must be between 1 and {max}.',
    willCreate: '{count} PDF files will be created.',
    selected: 'Selected pages have a colored border and a ✓.',
    split: 'Split PDF',
    splitting: 'Splitting…',
    summaryOne: '1 PDF file, {pages} pages · {size}',
    summaryMany: '{count} PDF files · {size} in total',
    more: '{count} more files are included in the .zip.',
    selectedMark: 'selected',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const { urls } = usePdfThumbnails(pdf?.doc ?? null);
  const [mode, setMode] = useState<SplitMode>('ranges');
  const [ranges, setRanges] = useState('');
  const [mergeRanges, setMergeRanges] = useState(false);
  const [every, setEvery] = useState(2);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OutFile[] | null>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const pages = pdf?.pages ?? 0;
  const plan = useMemo(
    () => (pages ? planSplit({ mode, ranges, mergeRanges, every }, pages) : null),
    [mode, ranges, mergeRanges, every, pages],
  );
  const selected = useMemo(() => {
    const s = new Set<number>();
    if (plan?.ok) for (const g of plan.groups) for (const i of g) s.add(i);
    return s;
  }, [plan]);
  const planError =
    plan && !plan.ok
      ? plan.error.kind === 'every'
        ? fmt(L.everyErr, { max: pages })
        : // Ô trống: chỉ nhắc nhẹ, không hiện như lỗi
          plan.error.kind === 'empty'
          ? null
          : describeRangeError(plan.error, locale)
      : null;

  const reset = () => {
    clear();
    setResult(null);
    setError(null);
    setRanges('');
    setProgress(0);
  };

  const run = async () => {
    if (!pdf || !plan?.ok) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const buf = pdf.buffer.slice(0);
      const res = await runPdfTask({ op: 'split', file: buf, groups: plan.groups }, [buf], {
        onProgress: setProgress,
        timeoutMs: LIMITS.workerTimeoutMs * 3,
      });
      if (!alive.current) return;
      const word = locale === 'vi' ? '-trang-' : '-pages-';
      setResult(
        res.pdfs.map((b, i) => ({
          name: withSuffix(pdf.file.name, `${word}${groupLabel(plan.groups[i]!)}`, 'pdf'),
          blob: pdfBlob(b),
        })),
      );
    } catch (e) {
      if (alive.current) setError(describePdfError(e, locale, pdf.file.name));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  if (result && pdf) {
    const total = result.reduce((s, f) => s + f.blob.size, 0);
    const one = result.length === 1 ? result[0]! : null;
    return (
      <ResultCard
        locale={locale}
        blob={one?.blob ?? null}
        filename={one?.name ?? ''}
        summary={
          one
            ? fmt(L.summaryOne, { pages: plan?.ok ? plan.groups[0]!.length : '?', size: formatBytes(one.blob.size, locale) })
            : fmt(L.summaryMany, { count: result.length, size: formatBytes(total, locale) })
        }
        onReset={reset}
      >
        {!one && (
          <>
            <ZipButton locale={locale} files={result} zipName={withSuffix(pdf.file.name, locale === 'vi' ? '-da-tach' : '-split', 'zip')} />
            <ResultFiles locale={locale} files={result} moreLabel={(n) => fmt(L.more, { count: n })} />
          </>
        )}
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

  const groupCount = plan?.ok ? plan.groups.length : 0;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pages} onChange={reset} disabled={busy} />

      <fieldset class="space-y-4">
        <legend class="label">{L.mode}</legend>
        <div class="seg" role="group" aria-label={L.mode}>
          {(['ranges', 'single', 'every'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {L.modes[m]}
            </button>
          ))}
        </div>

        {mode === 'ranges' && (
          <div class="space-y-2">
            <label class="label" for="split-ranges">
              {L.ranges}
            </label>
            <input
              id="split-ranges"
              class="field"
              type="text"
              inputMode="text"
              autoComplete="off"
              spellcheck={false}
              placeholder={L.rangesPh}
              value={ranges}
              onInput={(e) => setRanges(e.currentTarget.value)}
              aria-describedby="split-ranges-hint"
              aria-invalid={!!planError}
            />
            <p id="split-ranges-hint" class="hint">
              {P.rangeHint}
            </p>
            <label class="check">
              <input type="checkbox" checked={mergeRanges} onChange={(e) => setMergeRanges(e.currentTarget.checked)} />
              <span>{L.merge}</span>
            </label>
          </div>
        )}

        {mode === 'every' && (
          <div class="max-w-48">
            <label class="label" for="split-every">
              {L.every}
            </label>
            <input
              id="split-every"
              class="field"
              type="number"
              min={1}
              max={pages}
              step={1}
              value={every}
              onInput={(e) => setEvery(Number(e.currentTarget.value))}
            />
          </div>
        )}
      </fieldset>

      <div aria-live="polite" class="space-y-2">
        {planError && <p class="alert-warning">{planError}</p>}
        {groupCount > 0 && <p class="text-sm font-semibold">{fmt(L.willCreate, { count: groupCount })}</p>}
      </div>

      <div class="space-y-3">
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy || !plan?.ok} onClick={run}>
          <Icon name="split" />
          {busy ? L.splitting : L.split}
        </button>
        {busy && <ProgressBar value={progress} label={L.splitting} />}
        <ErrorMessage messages={error} />
      </div>

      {mode === 'ranges' && <p class="hint">{L.selected}</p>}
      <ol class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {Array.from({ length: pages }, (_, i) => {
          const on = mode !== 'ranges' || selected.has(i);
          return (
            <li key={i} class={`rounded-xl p-1 ${mode === 'ranges' && on ? 'ring-primary ring-2' : ''}`}>
              <PageThumb url={urls[i]} label={fmt(P.page, { n: i + 1 })} dim={mode === 'ranges' && plan?.ok && !on} />
              <p class="text-muted mt-1 text-center text-xs">
                {i + 1}
                {mode === 'ranges' && plan?.ok && on && <span aria-label={L.selectedMark}> ✓</span>}
              </p>
            </li>
          );
        })}
      </ol>
      <p class="hint">{P.privacy}</p>
    </div>
  );
}
