/**
 * Xoay trang PDF: thumbnail từng trang, xoay trái/phải từng trang hoặc tất cả.
 * Lưu bằng pdf-lib `setRotation` trong Web Worker (cộng dồn góc /Rotate sẵn có, chuẩn hoá 0/90/180/270),
 * giữ nguyên nội dung, liên kết, bookmark của file gốc.
 * Icon "rotate" là mũi tên ngược chiều kim đồng hồ → xoay trái; lật ngang (-scale-x-100) → xoay phải.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { usePdfThumbnails } from '@/lib/pdf/thumbnails';
import { normalizeAngle } from '@/lib/pdf/rotation';
import { FileBar } from '@/lib/pdf/FileBar';
import { PageThumb } from '@/lib/pdf/PageThumb';
import { ResultCard } from '@/lib/pdf/ResultCard';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần xoay vào đây',
    allLeft: 'Xoay tất cả sang trái',
    allRight: 'Xoay tất cả sang phải',
    resetAll: 'Bỏ xoay',
    left: 'Xoay trái trang {n}',
    right: 'Xoay phải trang {n}',
    rotated: 'đã xoay {deg}°',
    hint: 'Bấm nút xoay dưới mỗi trang, hoặc xoay tất cả cùng lúc. Góc xoay hiển thị ngay trên ảnh xem trước.',
    nothing: 'Chưa có trang nào được xoay.',
    changed: 'Đã xoay {count} trang.',
    save: 'Lưu PDF đã xoay',
    saving: 'Đang lưu…',
    summary: '{pages} trang, {count} trang đã xoay · {size}',
    suffix: '-da-xoay',
  },
  en: {
    dropTitle: 'Drop the PDF to rotate here',
    allLeft: 'Rotate all left',
    allRight: 'Rotate all right',
    resetAll: 'Reset',
    left: 'Rotate page {n} left',
    right: 'Rotate page {n} right',
    rotated: 'rotated {deg}°',
    hint: 'Use the buttons under each page, or rotate every page at once. The preview shows the new orientation.',
    nothing: 'No pages rotated yet.',
    changed: '{count} pages rotated.',
    save: 'Save rotated PDF',
    saving: 'Saving…',
    summary: '{pages} pages, {count} rotated · {size}',
    suffix: '-rotated',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const { urls } = usePdfThumbnails(pdf?.doc ?? null);
  const [rot, setRot] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; name: string; changed: number } | null>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  useEffect(() => setRot(new Array(pdf?.pages ?? 0).fill(0)), [pdf]);

  const rotateOne = (i: number, delta: number) =>
    setRot((prev) => prev.map((r, j) => (j === i ? normalizeAngle(r + delta) : r)));
  const rotateAll = (delta: number) => setRot((prev) => prev.map((r) => normalizeAngle(r + delta)));
  const changed = rot.filter((r) => r !== 0).length;

  const reset = () => {
    clear();
    setResult(null);
    setError(null);
    setProgress(0);
  };

  const save = async () => {
    if (!pdf || !changed) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const buf = pdf.buffer.slice(0);
      const res = await runPdfTask({ op: 'rotate', file: buf, rotations: rot }, [buf], { onProgress: setProgress });
      if (!alive.current) return;
      setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), changed });
    } catch (e) {
      if (alive.current) setError(describePdfError(e, locale, pdf.file.name));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  if (result && pdf) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { pages: pdf.pages, count: result.changed, size: formatBytes(result.blob.size, locale) })}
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
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={busy} />
      <p class="hint">{L.hint}</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-secondary btn-sm" onClick={() => rotateAll(-90)} disabled={busy}>
          <Icon name="rotate" size={18} />
          {L.allLeft}
        </button>
        <button type="button" class="btn-secondary btn-sm" onClick={() => rotateAll(90)} disabled={busy}>
          <Icon name="rotate" size={18} class="-scale-x-100" />
          {L.allRight}
        </button>
        <button type="button" class="btn-ghost btn-sm" onClick={() => setRot((p) => p.map(() => 0))} disabled={busy || !changed}>
          <Icon name="refresh" size={18} />
          {L.resetAll}
        </button>
      </div>

      <ol class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {rot.map((r, i) => (
          <li key={i} class={`card p-2 ${r ? 'ring-primary ring-2' : ''}`}>
            <PageThumb url={urls[i]} label={fmt(P.page, { n: i + 1 })} rotation={r} />
            <div class="mt-1 flex items-center justify-between gap-1">
              <button
                type="button"
                class="btn-icon"
                onClick={() => rotateOne(i, -90)}
                aria-label={fmt(L.left, { n: i + 1 })}
                disabled={busy}
              >
                <Icon name="rotate" />
              </button>
              <span class="text-center text-xs">
                <span class="font-semibold">{i + 1}</span>
                {r !== 0 && <span class="text-primary block">{fmt(L.rotated, { deg: r })}</span>}
              </span>
              <button
                type="button"
                class="btn-icon"
                onClick={() => rotateOne(i, 90)}
                aria-label={fmt(L.right, { n: i + 1 })}
                disabled={busy}
              >
                <Icon name="rotate" class="-scale-x-100" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      <div class="space-y-3">
        <p class="text-sm" aria-live="polite">
          {changed ? fmt(L.changed, { count: changed }) : L.nothing}
        </p>
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy || !changed} onClick={save}>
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
