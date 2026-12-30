/**
 * Đổi khổ giấy PDF: A3/A4/A5/B5/Letter/Legal hoặc tự nhập (mm); giữ hướng trang hoặc ép dọc/ngang;
 * co giãn vừa khổ hoặc giữ nguyên cỡ rồi căn giữa; thêm lề. Biến đổi nội dung trang tại chỗ (vẫn là vector,
 * chữ vẫn chọn được) bằng pdf-lib trong Web Worker.
 */
import { useEffect, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { pdfBlob } from '@/lib/pdf/client';
import { pageSizePt } from '@/lib/pdf/pdfjs';
import { PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { detectPaper, paperById } from '@/lib/pdf-kit/paper';
import { ptToMm } from '@/lib/pdf-kit/geometry';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { useStoredOpts, pick, num } from '@/lib/pdf-kit/useStoredOpts';
import { NumberField, PdfDrop, Seg, useJob } from '@/lib/pdf-kit/ui';
import type { ResizeOpts } from '@/lib/pdf-kit/tasks';
import { CUSTOM_MAX_MM, CUSTOM_MIN_MM, RESIZE_PAPERS, targetSize } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần đổi khổ giấy vào đây',
    current: 'Trang 1 hiện tại: {size}',
    paper: 'Khổ giấy mới',
    custom: 'Tự nhập',
    customW: 'Rộng (mm)',
    customH: 'Cao (mm)',
    customErr: 'Kích thước phải từ {min} đến {max} mm.',
    orientation: 'Hướng trang',
    orientations: { auto: 'Giữ như trang gốc', portrait: 'Dọc', landscape: 'Ngang' },
    mode: 'Nội dung trang',
    modes: { fit: 'Co giãn vừa khổ mới', center: 'Giữ nguyên cỡ, căn giữa' },
    modeHint: {
      fit: 'Nội dung được phóng to hoặc thu nhỏ đều hai chiều cho vừa khổ mới (trong phạm vi lề), không bị méo.',
      center: 'Nội dung giữ đúng kích thước; nếu khổ mới nhỏ hơn, phần thừa ở mép sẽ bị cắt.',
    },
    result: 'Trang 1 sau khi đổi: {size}',
    run: 'Đổi khổ giấy',
    running: 'Đang đổi khổ…',
    summary: '{pages} trang · {size}',
    suffix: '-doi-kho',
  },
  en: {
    dropTitle: 'Drop the PDF to resize here',
    current: 'Page 1 now: {size}',
    paper: 'New page size',
    custom: 'Custom',
    customW: 'Width (mm)',
    customH: 'Height (mm)',
    customErr: 'Size must be between {min} and {max} mm.',
    orientation: 'Orientation',
    orientations: { auto: 'Keep original', portrait: 'Portrait', landscape: 'Landscape' },
    mode: 'Page content',
    modes: { fit: 'Scale to fit', center: 'Keep size, center' },
    modeHint: {
      fit: 'Content is scaled up or down evenly to fit the new size (inside the margins), without distortion.',
      center: 'Content keeps its size; if the new page is smaller, the edges are cropped.',
    },
    result: 'Page 1 after resizing: {size}',
    run: 'Resize pages',
    running: 'Resizing…',
    summary: '{pages} pages · {size}',
    suffix: '-resized',
  },
} as const;

const sanitize = (v: Partial<ResizeOpts>): ResizeOpts => ({
  paper: pick(v.paper, [...RESIZE_PAPERS, 'custom'] as const, 'a4'),
  customW: num(v.customW, CUSTOM_MIN_MM, CUSTOM_MAX_MM, 210),
  customH: num(v.customH, CUSTOM_MIN_MM, CUSTOM_MAX_MM, 297),
  orientation: pick(v.orientation, ['auto', 'portrait', 'landscape'] as const, 'auto'),
  mode: pick(v.mode, ['fit', 'center'] as const, 'fit'),
  marginMm: num(v.marginMm, 0, 100, 0),
});

const describeSize = (w: number, h: number) => {
  const m = detectPaper(w, h);
  return `${m.paper ? `${m.paper.name} · ` : ''}${Math.round(m.wMm)} × ${Math.round(m.hMm)} mm`;
};

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const K = KIT_T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<ResizeOpts>('resize-pdf:opts', sanitize);
  const [first, setFirst] = useState<{ w: number; h: number } | null>(null);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null);

  useEffect(() => {
    setFirst(null);
    if (!pdf) return;
    pdf.doc
      .getPage(1)
      .then((p) => {
        const s = pageSizePt(p);
        setFirst({ w: s.width, h: s.height });
      })
      .catch(() => undefined);
  }, [pdf]);

  const target = first ? targetSize(o, first.w, first.h) : null;
  const customBad = o.paper === 'custom' && !targetSize(o, 1, 1);

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const run = async () => {
    if (!pdf || customBad) return;
    const opts = { ...o };
    const res = await job.run(async (onProgress) => {
      const buf = pdf.buffer.slice(0);
      return runKitTask({ op: 'resize', file: buf, opts }, [buf], { onProgress });
    }, pdf.file.name);
    if (res) setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), pages: res.pages });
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

  if (!pdf) return <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />
      {first && <p class="text-sm">{fmt(L.current, { size: describeSize(first.w, first.h) })}</p>}

      <Seg
        label={L.paper}
        value={o.paper}
        options={[...RESIZE_PAPERS.map((id) => ({ value: id as string, label: paperById(id)!.name })), { value: 'custom', label: L.custom }]}
        onChange={(paper) => set({ paper })}
      />
      {o.paper === 'custom' && (
        <div class="grid max-w-md grid-cols-2 gap-4">
          <NumberField id="rs-w" label={L.customW} value={o.customW} min={CUSTOM_MIN_MM} max={CUSTOM_MAX_MM} step={0.1} onChange={(customW) => set({ customW })} />
          <NumberField id="rs-h" label={L.customH} value={o.customH} min={CUSTOM_MIN_MM} max={CUSTOM_MAX_MM} step={0.1} onChange={(customH) => set({ customH })} />
        </div>
      )}
      {customBad && <p class="alert-warning">{fmt(L.customErr, { min: CUSTOM_MIN_MM, max: CUSTOM_MAX_MM })}</p>}
      <Seg
        label={L.orientation}
        value={o.orientation}
        options={(['auto', 'portrait', 'landscape'] as const).map((v) => ({ value: v, label: L.orientations[v] }))}
        onChange={(orientation) => set({ orientation })}
      />
      <div class="space-y-1">
        <Seg label={L.mode} value={o.mode} options={(['fit', 'center'] as const).map((v) => ({ value: v, label: L.modes[v] }))} onChange={(mode) => set({ mode })} />
        <p class="hint">{L.modeHint[o.mode]}</p>
      </div>
      <div class="max-w-48">
        <NumberField id="rs-margin" label={K.marginMm} value={o.marginMm} min={0} max={100} onChange={(marginMm) => set({ marginMm })} />
      </div>

      <div class="space-y-3" aria-live="polite">
        {target && (
          <p class="text-sm font-semibold">
            {fmt(L.result, { size: `${Math.round(ptToMm(target.width))} × ${Math.round(ptToMm(target.height))} mm` })}
          </p>
        )}
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || customBad} onClick={run}>
          <Icon name="pd-resize" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
