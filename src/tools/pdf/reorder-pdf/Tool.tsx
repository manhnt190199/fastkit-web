/**
 * Sắp xếp trang PDF: lưới thumbnail, kéo-thả (chuột + cảm ứng qua Pointer Events) hoặc nút trái/phải
 * cho bàn phím, xoá trang, khôi phục thứ tự gốc. Xuất PDF mới theo thứ tự (pdf-lib copyPages trong worker).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { moveItem } from '@/ui/FileList';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { usePdfThumbnails } from '@/lib/pdf/thumbnails';
import { useSortable } from '@/lib/pdf/sortable';
import { FileBar } from '@/lib/pdf/FileBar';
import { PageThumb } from '@/lib/pdf/PageThumb';
import { ResultCard } from '@/lib/pdf/ResultCard';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần sắp xếp vào đây',
    hint: 'Kéo tay nắm ở góc mỗi trang để đổi vị trí, hoặc dùng nút mũi tên. Bấm nút thùng rác để bỏ trang.',
    restore: 'Khôi phục thứ tự gốc',
    left: 'Đưa trang {n} lên trước',
    right: 'Đưa trang {n} ra sau',
    del: 'Xoá trang {n}',
    pos: 'Vị trí {pos}',
    status: '{count}/{total} trang, {moved}',
    movedYes: 'đã thay đổi thứ tự',
    movedNo: 'thứ tự chưa đổi',
    empty: 'Bạn đã xoá hết các trang. Hãy khôi phục để chọn lại.',
    save: 'Lưu PDF mới',
    saving: 'Đang lưu…',
    summary: '{pages} trang · {size}',
    suffix: '-da-sap-xep',
  },
  en: {
    dropTitle: 'Drop the PDF to reorder here',
    hint: 'Drag the handle in the corner of a page to move it, or use the arrow buttons. Use the bin button to remove a page.',
    restore: 'Restore original order',
    left: 'Move page {n} earlier',
    right: 'Move page {n} later',
    del: 'Delete page {n}',
    pos: 'Position {pos}',
    status: '{count} of {total} pages, {moved}',
    movedYes: 'order changed',
    movedNo: 'order unchanged',
    empty: 'All pages were removed. Restore the original order to start again.',
    save: 'Save new PDF',
    saving: 'Saving…',
    summary: '{pages} pages · {size}',
    suffix: '-reordered',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const { urls } = usePdfThumbnails(pdf?.doc ?? null);
  const [order, setOrder] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const original = () => Array.from({ length: pdf?.pages ?? 0 }, (_, i) => i);
  useEffect(() => setOrder(original()), [pdf]);

  const move = (from: number, to: number) => setOrder((prev) => moveItem(prev, from, to));
  const { drag, handleProps, itemProps } = useSortable(move, 'pages');
  const total = pdf?.pages ?? 0;
  const moved = order.length !== total || order.some((v, i) => v !== i);

  const reset = () => {
    clear();
    setResult(null);
    setError(null);
    setProgress(0);
  };

  const save = async () => {
    if (!pdf || !order.length) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const buf = pdf.buffer.slice(0);
      const res = await runPdfTask({ op: 'reorder', file: buf, order }, [buf], { onProgress: setProgress });
      if (!alive.current) return;
      setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), pages: res.pages });
    } catch (e) {
      if (alive.current) setError(describePdfError(e, locale, pdf.file.name));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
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
      <FileBar locale={locale} file={pdf.file} pages={total} onChange={reset} disabled={busy} />
      <p class="hint">{L.hint}</p>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-sm" aria-live="polite">
          {fmt(L.status, { count: order.length, total, moved: moved ? L.movedYes : L.movedNo })}
        </p>
        <button type="button" class="btn-ghost btn-sm" onClick={() => setOrder(original())} disabled={busy || !moved}>
          <Icon name="refresh" size={18} />
          {L.restore}
        </button>
      </div>

      {order.length === 0 ? (
        <p class="alert-warning">{L.empty}</p>
      ) : (
        <ol class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {order.map((pageIdx, i) => {
            const n = pageIdx + 1;
            const dragging = drag?.from === i;
            const target = drag && drag.over === i && drag.from !== i;
            return (
              <li
                key={pageIdx}
                {...itemProps(i)}
                class={`card relative p-2 ${dragging ? 'shadow-lg' : ''} ${target ? 'ring-primary ring-2' : ''}`}
              >
                <PageThumb url={urls[pageIdx]} label={fmt(P.page, { n })}>
                  {!busy && (
                    <span
                      {...handleProps(i)}
                      class="bg-surface/90 border-line text-ink absolute top-1 left-1 flex h-10 w-10 cursor-grab touch-none items-center justify-center rounded-lg border shadow-sm select-none active:cursor-grabbing"
                      title={P.dragHandle}
                      aria-hidden="true"
                    >
                      <Icon name="reorder" size={18} />
                    </span>
                  )}
                </PageThumb>
                <p class="mt-1 text-center text-xs">
                  <span class="font-semibold">{fmt(P.page, { n })}</span>
                  {pageIdx !== i && <span class="text-muted"> · {fmt(L.pos, { pos: i + 1 })}</span>}
                </p>
                <div class="mt-1 flex justify-between">
                  <button
                    type="button"
                    class="btn-icon"
                    disabled={busy || i === 0}
                    onClick={() => move(i, i - 1)}
                    aria-label={fmt(L.left, { n })}
                  >
                    <Icon name="chevron" class="rotate-180" />
                  </button>
                  <button
                    type="button"
                    class="btn-icon text-error"
                    disabled={busy}
                    onClick={() => setOrder((prev) => prev.filter((_, j) => j !== i))}
                    aria-label={fmt(L.del, { n })}
                  >
                    <Icon name="trash" />
                  </button>
                  <button
                    type="button"
                    class="btn-icon"
                    disabled={busy || i === order.length - 1}
                    onClick={() => move(i, i + 1)}
                    aria-label={fmt(L.right, { n })}
                  >
                    <Icon name="chevron" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div class="space-y-3">
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy || !order.length || !moved} onClick={save}>
          <Icon name="download" />
          {busy ? L.saving : L.save}
        </button>
        {busy && <ProgressBar value={progress} label={L.saving} />}
        <ErrorMessage messages={error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
