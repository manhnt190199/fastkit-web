/**
 * Ghép PDF: chọn 2–20 file, sắp xếp (kéo-thả hoặc nút lên/xuống), ghép trong Web Worker (pdf-lib).
 * Số trang mỗi file đếm bằng pdf.js ngay khi thêm (phát hiện sớm file hỏng/có mật khẩu).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { moveItem } from '@/ui/FileList';
import type { CheckedFile } from '@/lib/security/validate-files';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { LIMITS } from '@/config/limits';
import { t, fmt } from '@/i18n';
import { countPages } from '@/lib/pdf/pdfjs';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { SortableFileList } from '@/lib/pdf/SortableFileList';
import { ResultCard } from '@/lib/pdf/ResultCard';

const T = {
  vi: {
    dropTitle: 'Kéo thả các file PDF cần ghép vào đây',
    add: 'Thêm file PDF',
    counting: 'đang đếm trang…',
    needTwo: 'Cần ít nhất 2 file PDF để ghép.',
    orderHint: 'File được ghép theo đúng thứ tự trong danh sách. Kéo tay nắm hoặc dùng nút mũi tên để đổi thứ tự.',
    merge: 'Ghép PDF',
    merging: 'Đang ghép…',
    summary: '{files} file → 1 PDF {pages} trang · {size}',
    total: 'Tổng: {files} file, {pages} trang',
    suffix: '-da-ghep',
  },
  en: {
    dropTitle: 'Drop the PDF files to merge here',
    add: 'Add PDFs',
    counting: 'counting pages…',
    needTwo: 'Add at least 2 PDF files to merge.',
    orderHint: 'Files are merged in the order shown. Drag the handle or use the arrow buttons to change it.',
    merge: 'Merge PDF',
    merging: 'Merging…',
    summary: '{files} files → one {pages}-page PDF · {size}',
    total: 'Total: {files} files, {pages} pages',
    suffix: '-merged',
  },
} as const;

interface Item {
  id: string;
  file: File;
  pages?: number;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const ui = t(locale).ui;
  const [items, setItems] = useState<Item[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; pages: number; files: number; name: string } | null>(null);
  const nextId = useRef(0);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const addFiles = async (files: CheckedFile[]) => {
    setResult(null);
    setErrors([]);
    const room = Math.max(0, LIMITS.maxFiles - items.length);
    const fresh: Item[] = files.slice(0, room).map((f) => ({ id: `f${nextId.current++}`, file: f.file }));
    const errs: string[] = files.length > room ? [fmt(ui.errors.tooMany, { max: LIMITS.maxFiles })] : [];
    setItems((prev) => [...prev, ...fresh]);
    // Đếm trang lần lượt (mỗi lần mở một tài liệu pdf.js rồi đóng ngay)
    for (const it of fresh) {
      try {
        const pages = await countPages(await it.file.arrayBuffer());
        if (!alive.current) return;
        setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, pages } : x)));
      } catch (e) {
        if (!alive.current) return;
        errs.push(describePdfError(e, locale, it.file.name));
        setItems((prev) => prev.filter((x) => x.id !== it.id));
      }
    }
    setErrors(errs);
  };

  const counting = items.some((it) => it.pages === undefined);
  const totalPages = items.reduce((s, it) => s + (it.pages ?? 0), 0);
  const tooManyPages = totalPages > LIMITS.maxPdfPages;

  const merge = async () => {
    if (items.length < 2 || counting || tooManyPages) return;
    setBusy(true);
    setErrors([]);
    setProgress(0);
    try {
      const buffers = await Promise.all(items.map((it) => it.file.arrayBuffer()));
      const res = await runPdfTask({ op: 'merge', files: buffers }, buffers, {
        onProgress: setProgress,
        timeoutMs: LIMITS.workerTimeoutMs * 3,
      });
      if (!alive.current) return;
      setResult({
        blob: pdfBlob(res.pdfs[0]!),
        pages: res.pages,
        files: items.length,
        name: withSuffix(items[0]!.file.name, L.suffix, 'pdf'),
      });
    } catch (e) {
      if (alive.current) setErrors([describePdfError(e, locale)]);
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const reset = () => {
    setItems([]);
    setResult(null);
    setErrors([]);
    setProgress(0);
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { files: result.files, pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  return (
    <div class="space-y-5">
      {items.length === 0 ? (
        <Dropzone locale={locale} accept={['pdf']} multiple toolId={toolId} onFiles={addFiles} title={L.dropTitle} />
      ) : (
        <>
          <p class="hint">{L.orderHint}</p>
          <SortableFileList
            items={items.map((it) => ({
              id: it.id,
              name: it.file.name,
              size: it.file.size,
              meta: it.pages === undefined ? L.counting : fmt(ui.pages, { count: it.pages }),
            }))}
            locale={locale}
            disabled={busy}
            onMove={(from, to) => setItems((prev) => moveItem(prev, from, to))}
            onRemove={(i) => setItems((prev) => prev.filter((_, j) => j !== i))}
          />
          <div class="flex flex-wrap items-center justify-between gap-3">
            {items.length < LIMITS.maxFiles && (
              <Dropzone
                locale={locale}
                accept={['pdf']}
                multiple
                compact
                maxFiles={LIMITS.maxFiles - items.length}
                onFiles={addFiles}
                title={L.add}
                disabled={busy}
              />
            )}
            <p class="text-muted text-sm" aria-live="polite">
              {fmt(L.total, { files: items.length, pages: totalPages })}
            </p>
          </div>
        </>
      )}

      <ErrorMessage
        messages={tooManyPages ? [...errors, fmt(P.tooManyPagesTotal, { max: LIMITS.maxPdfPages })] : errors}
      />

      {items.length > 0 && (
        <div class="space-y-3">
          {items.length < 2 && !counting && <p class="alert-info">{L.needTwo}</p>}
          <button
            type="button"
            class="btn-primary w-full sm:w-auto"
            disabled={busy || counting || items.length < 2 || tooManyPages}
            onClick={merge}
          >
            <Icon name="merge" />
            {busy ? L.merging : L.merge}
          </button>
          {busy && <ProgressBar value={progress} label={L.merging} />}
          <p class="hint">{P.privacy}</p>
        </div>
      )}
    </div>
  );
}
