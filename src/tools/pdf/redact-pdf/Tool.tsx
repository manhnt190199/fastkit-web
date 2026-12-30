/**
 * Che thông tin PDF: kéo chuột/ngón tay trên ảnh trang để vẽ ô đen. Khi lưu, MỖI TRANG CÓ Ô CHE được render
 * thành ảnh bằng pdf.js (DPI chọn được), tô đen trên ảnh rồi thay trang gốc bằng ảnh đó → chữ/ảnh bên dưới
 * bị xoá thật (không chỉ bị phủ lên). Các trang không che giữ nguyên dạng vector. Dựng PDF mới trong Web Worker,
 * không chép thông tin tài liệu (tiêu đề, tác giả…).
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
import { canvasBlob, pageSizePt, releaseCanvas, renderPageToCanvas, yieldToUI } from '@/lib/pdf/pdfjs';
import { fitRenderSize } from '@/lib/pdf/render-size';
import { PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { PagePlacer, type PlacedItem } from '@/lib/pdf-kit/PagePlacer';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { useStoredOpts } from '@/lib/pdf-kit/useStoredOpts';
import { PdfDrop, Seg, useJob } from '@/lib/pdf-kit/ui';
import type { RasterPage } from '@/lib/pdf-kit/tasks';
import { DPIS, rectToPixels, redactedPages } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần che thông tin vào đây',
    how: 'Cách hoạt động',
    explain:
      'Trang có ô che sẽ được chuyển thành ẢNH rồi tô đen, nên chữ, số, hình bên dưới bị xoá hẳn khỏi file — không thể bôi đen, sao chép hay gỡ ô che ra được. Đổi lại, chữ trên các trang này không còn chọn/tìm kiếm được. Trang không có ô che giữ nguyên như gốc.',
    hint: 'Kéo trên trang để vẽ ô che. Kéo ô để di chuyển, kéo chấm tròn ở góc để đổi cỡ, phím Delete để xoá.',
    box: 'Ô che',
    dpi: 'Độ nét trang đã che',
    dpiLabels: { 150: '150 DPI · nhẹ', 200: '200 DPI · cân bằng', 300: '300 DPI · in ấn' },
    clearPage: 'Xoá ô che trang này',
    status: '{boxes} ô che trên {pages} trang: {list}.',
    nothing: 'Chưa có ô che nào.',
    checkTip: 'Hãy kiểm tra lại cả những chỗ thông tin xuất hiện ở trang khác (đầu trang, chân trang, phụ lục).',
    run: 'Che và lưu PDF',
    rendering: 'Đang xử lý trang {n} ({k}/{total})…',
    saving: 'Đang dựng PDF…',
    summary: 'Đã che {boxes} vùng trên {pages} trang · {size}',
    suffix: '-da-che',
    meta: 'Thông tin tài liệu (tiêu đề, tác giả…) không được chép sang file mới.',
  },
  en: {
    dropTitle: 'Drop the PDF to redact here',
    how: 'How it works',
    explain:
      'Pages with redaction boxes are turned into IMAGES and the boxes are painted black, so the text, numbers and graphics underneath are removed from the file for good — they cannot be selected, copied or uncovered. The trade-off: text on those pages is no longer selectable or searchable. Pages without boxes stay exactly as they were.',
    hint: 'Drag on the page to draw a box. Drag a box to move it, drag the corner dot to resize, press Delete to remove.',
    box: 'Redaction box',
    dpi: 'Quality of redacted pages',
    dpiLabels: { 150: '150 DPI · small', 200: '200 DPI · balanced', 300: '300 DPI · print' },
    clearPage: 'Clear boxes on this page',
    status: '{boxes} boxes on {pages} pages: {list}.',
    nothing: 'No redaction boxes yet.',
    checkTip: 'Double-check other places the information may appear (headers, footers, appendices).',
    run: 'Redact and save PDF',
    rendering: 'Processing page {n} ({k} of {total})…',
    saving: 'Building PDF…',
    summary: '{boxes} areas redacted on {pages} pages · {size}',
    suffix: '-redacted',
    meta: 'Document properties (title, author…) are not copied to the new file.',
  },
} as const;

type Box = PlacedItem;
let nextId = 1;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const K = KIT_T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<{ dpi: (typeof DPIS)[number] }>('redact-pdf:opts', (v) => ({
    dpi: DPIS.includes(v.dpi as (typeof DPIS)[number]) ? (v.dpi as (typeof DPIS)[number]) : 200,
  }));
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [label, setLabel] = useState('');
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; boxes: number; pages: number } | null>(null);

  useEffect(() => {
    setBoxes([]);
    setPage(0);
  }, [pdf]);

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const pages = redactedPages(boxes);

  const run = async () => {
    if (!pdf || !boxes.length) return;
    const snapshot = boxes.slice();
    const dpi = o.dpi;
    const res = await job.run(async (onProgress) => {
      const raster: RasterPage[] = [];
      for (let k = 0; k < pages.length; k++) {
        const index = pages[k]!;
        setLabel(fmt(L.rendering, { n: index + 1, k: k + 1, total: pages.length }));
        const pg = await pdf.doc.getPage(index + 1);
        try {
          const { width, height } = pageSizePt(pg);
          const size = fitRenderSize(width, height, dpi);
          const canvas = await renderPageToCanvas(pg, size.scale);
          try {
            const ctx = canvas.getContext('2d')!;
            ctx.fillStyle = '#000';
            for (const b of snapshot.filter((s) => s.page === index)) {
              const r = rectToPixels(b, canvas.width, canvas.height);
              ctx.fillRect(r.x, r.y, r.w, r.h);
            }
            const blob = await canvasBlob(canvas, 'image/jpeg', 0.9);
            raster.push({ index, bytes: await blob.arrayBuffer(), format: 'jpeg', width, height });
          } finally {
            releaseCanvas(canvas);
          }
        } finally {
          pg.cleanup();
        }
        onProgress(((k + 1) / pages.length) * 0.6);
        await yieldToUI();
      }
      setLabel(L.saving);
      const buf = pdf.buffer.slice(0);
      return runKitTask({ op: 'raster', file: buf, pages: raster }, [buf, ...raster.map((r) => r.bytes)], {
        onProgress: (v) => onProgress(0.6 + v * 0.4),
      });
    }, pdf.file.name);
    if (res)
      setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), boxes: snapshot.length, pages: pages.length });
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { boxes: result.boxes, pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      >
        <p class="hint">{L.meta}</p>
      </ResultCard>
    );
  }

  const explain = (
    <div class="alert-info">
      <Icon name="info" class="mt-0.5 shrink-0" />
      <div>
        <p class="font-semibold">{L.how}</p>
        <p>{L.explain}</p>
      </div>
    </div>
  );

  if (!pdf) {
    return (
      <div class="space-y-4">
        <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />
        {explain}
      </div>
    );
  }

  const onThisPage = boxes.filter((b) => b.page === page).length;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />
      {explain}
      <PagePlacer<Box>
        locale={locale}
        doc={pdf.doc}
        pageCount={pdf.pages}
        page={page}
        onPage={(n) => setPage(Math.max(0, Math.min(pdf.pages - 1, n)))}
        items={boxes}
        onItems={setBoxes}
        selected={selected}
        onSelect={setSelected}
        hint={L.hint}
        disabled={job.busy}
        itemLabel={() => L.box}
        renderItem={() => <span class="block h-full w-full bg-black" />}
        resizable={() => true}
        onDrawRect={(r) => {
          const id = nextId++;
          setBoxes((l) => [...l, { id, page, ...r }]);
          setSelected(id);
        }}
      />
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-ghost btn-sm" disabled={!onThisPage || job.busy} onClick={() => setBoxes((l) => l.filter((b) => b.page !== page))}>
          <Icon name="trash" size={18} />
          {L.clearPage}
        </button>
        {selected != null && (
          <button
            type="button"
            class="btn-ghost btn-sm text-error"
            onClick={() => {
              setBoxes((l) => l.filter((b) => b.id !== selected));
              setSelected(null);
            }}
          >
            <Icon name="x" size={18} />
            {K.remove}
          </button>
        )}
      </div>

      <Seg label={L.dpi} value={o.dpi} options={DPIS.map((d) => ({ value: d, label: L.dpiLabels[d] }))} onChange={(dpi) => set({ dpi })} />

      <div class="space-y-3" aria-live="polite">
        <p class="text-sm">
          {boxes.length
            ? fmt(L.status, {
                boxes: boxes.length,
                pages: pages.length,
                list:
                  pages
                    .slice(0, 15)
                    .map((p) => p + 1)
                    .join(', ') + (pages.length > 15 ? '…' : ''),
              })
            : L.nothing}
        </p>
        {boxes.length > 0 && <p class="hint">{L.checkTip}</p>}
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || !boxes.length} onClick={run}>
          <Icon name="pd-redact" />
          {job.busy ? label || K.saving : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={label || K.saving} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
