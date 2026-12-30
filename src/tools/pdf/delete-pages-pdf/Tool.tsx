/**
 * Xoá trang PDF: bấm vào ảnh thu nhỏ để đánh dấu trang cần xoá, hoặc nhập khoảng trang ("2, 5-7").
 * Lưu bằng pdf-lib (thao tác reorder của worker PDF dùng chung) — các trang còn lại giữ nguyên chất lượng.
 */
import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import { describeRangeError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { usePdfThumbnails } from '@/lib/pdf/thumbnails';
import { FileBar } from '@/lib/pdf/FileBar';
import { PageThumb } from '@/lib/pdf/PageThumb';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { PdfDrop, useJob } from '@/lib/pdf-kit/ui';
import { keptPages, markRanges, toggle } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần xoá trang vào đây',
    hint: 'Bấm vào trang để đánh dấu xoá (bấm lần nữa để bỏ). Trang bị đánh dấu có dấu ✕ đỏ.',
    ranges: 'Hoặc nhập trang cần xoá',
    rangesPh: 'VD: 2, 5-7',
    mark: 'Đánh dấu',
    clearAll: 'Bỏ đánh dấu tất cả',
    markPage: 'Đánh dấu xoá trang {n}',
    unmarkPage: 'Bỏ đánh dấu trang {n}',
    marked: 'sẽ xoá',
    status: 'Sẽ xoá {del} trang, còn lại {keep} trang.',
    nothing: 'Chưa chọn trang nào để xoá.',
    allMarked: 'Không thể xoá tất cả các trang. Hãy giữ lại ít nhất một trang.',
    run: 'Xoá trang đã chọn',
    running: 'Đang xoá trang…',
    summary: 'Đã xoá {del} trang, còn {keep} trang · {size}',
    suffix: '-da-xoa-trang',
  },
  en: {
    dropTitle: 'Drop the PDF to delete pages from here',
    hint: 'Click a page to mark it for deletion (click again to unmark). Marked pages show a red ✕.',
    ranges: 'Or type the pages to delete',
    rangesPh: 'e.g. 2, 5-7',
    mark: 'Mark',
    clearAll: 'Unmark all',
    markPage: 'Mark page {n} for deletion',
    unmarkPage: 'Unmark page {n}',
    marked: 'will be deleted',
    status: '{del} pages will be deleted, {keep} will remain.',
    nothing: 'No pages selected for deletion yet.',
    allMarked: 'You cannot delete every page. Keep at least one.',
    run: 'Delete selected pages',
    running: 'Deleting pages…',
    summary: '{del} pages deleted, {keep} remaining · {size}',
    suffix: '-pages-deleted',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const { urls } = usePdfThumbnails(pdf?.doc ?? null);
  const [del, setDel] = useState<Set<number>>(new Set());
  const [text, setText] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; del: number; keep: number } | null>(null);

  const pages = pdf?.pages ?? 0;
  const keep = pages - del.size;

  const reset = () => {
    clear();
    setDel(new Set());
    setText('');
    setResult(null);
    job.setError(null);
  };

  const applyRanges = () => {
    const r = markRanges(text, pages, del);
    if (!r.ok) {
      setRangeError(describeRangeError(r.error, locale));
      return;
    }
    setRangeError(null);
    setDel(r.set);
    setText('');
  };

  const run = async () => {
    if (!pdf || !del.size || keep < 1) return;
    const order = keptPages(pages, del);
    const count = del.size;
    const res = await job.run(async (onProgress) => {
      const buf = pdf.buffer.slice(0);
      return runPdfTask({ op: 'reorder', file: buf, order }, [buf], { onProgress });
    }, pdf.file.name);
    if (res) setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), del: count, keep: res.pages });
  };

  if (result && pdf) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { del: result.del, keep: result.keep, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  if (!pdf) return <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pages} onChange={reset} disabled={job.busy} />

      <div class="flex flex-wrap items-end gap-2">
        <div class="min-w-48 flex-1">
          <label class="label" for="del-ranges">
            {L.ranges}
          </label>
          <input
            id="del-ranges"
            class="field"
            type="text"
            autoComplete="off"
            spellcheck={false}
            placeholder={L.rangesPh}
            value={text}
            onInput={(e) => setText(e.currentTarget.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyRanges()}
            aria-invalid={!!rangeError}
          />
        </div>
        <button type="button" class="btn-secondary" onClick={applyRanges} disabled={!text.trim() || job.busy}>
          <Icon name="check" />
          {L.mark}
        </button>
        <button type="button" class="btn-ghost" onClick={() => setDel(new Set())} disabled={!del.size || job.busy}>
          <Icon name="refresh" />
          {L.clearAll}
        </button>
      </div>
      {rangeError && <p class="alert-warning">{rangeError}</p>}
      <p class="hint">{L.hint}</p>

      <ol class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {Array.from({ length: pages }, (_, i) => {
          const on = del.has(i);
          return (
            <li key={i}>
              <button
                type="button"
                class={`card block w-full cursor-pointer p-1.5 text-left ${on ? 'ring-error ring-2' : 'hover:ring-primary/50 hover:ring-2'}`}
                aria-pressed={on}
                aria-label={fmt(on ? L.unmarkPage : L.markPage, { n: i + 1 })}
                onClick={() => setDel((s) => toggle(s, i))}
                disabled={job.busy}
              >
                <PageThumb url={urls[i]} label={fmt(P.page, { n: i + 1 })} dim={on}>
                  {on && (
                    <span class="bg-error absolute inset-0 m-auto flex h-10 w-10 items-center justify-center rounded-full text-white shadow">
                      <Icon name="x" />
                    </span>
                  )}
                </PageThumb>
                <span class={`mt-1 block text-center text-xs ${on ? 'text-error font-semibold' : 'text-muted'}`}>
                  {i + 1}
                  {on && <span class="sr-only"> — {L.marked}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div class="space-y-3" aria-live="polite">
        {!del.size ? (
          <p class="text-sm">{L.nothing}</p>
        ) : keep < 1 ? (
          <p class="alert-warning">{L.allMarked}</p>
        ) : (
          <p class="text-sm font-semibold">{fmt(L.status, { del: del.size, keep })}</p>
        )}
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || !del.size || keep < 1} onClick={run}>
          <Icon name="trash" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
