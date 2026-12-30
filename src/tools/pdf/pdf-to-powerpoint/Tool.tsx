/**
 * PDF sang PowerPoint: render từng trang bằng pdf.js (main thread, lần lượt, nhường UI, giải phóng canvas ngay),
 * xuất JPEG rồi ghép thành .pptx — mỗi trang một slide là ẢNH phủ kín (src/lib/ooxml/pptx.ts).
 * Kích thước slide theo tỉ lệ trang đầu. Chữ trên slide KHÔNG sửa được (là ảnh).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withExtension } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { t, fmt } from '@/i18n';
import { canvasBlob, pageSizePt, releaseCanvas, renderPageToCanvas, yieldToUI } from '@/lib/pdf/pdfjs';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { PdfDrop } from '@/lib/pdf-kit/ui';
import { buildPptx, PPTX_MIME, type PptxSlide } from '@/lib/ooxml/pptx';
import { HEAVY_PAGES, JPEG_QUALITY, longSideFor, pageScale, slideSizeEmu } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần chuyển sang PowerPoint vào đây',
    imagesNote:
      'Mỗi trang PDF trở thành một slide dạng ảnh: giữ nguyên hình thức nhưng chữ trên slide không sửa được.',
    editable: 'Cần sửa chữ? Dùng',
    wordLink: 'PDF sang Word',
    wordHref: '/pdf-sang-word',
    heavy:
      'File có {pages} trang: ảnh slide sẽ được giảm độ phân giải để trình duyệt không bị quá tải, và việc chuyển có thể mất vài phút.',
    convert: 'Chuyển sang PowerPoint',
    converting: 'Đang tạo slide {n}/{total}…',
    building: 'Đang đóng gói file PowerPoint…',
    summary: '{pages} slide · {size}',
    download: 'Tải file .pptx',
    slideName: 'Trang {n}',
    sizeNote: 'Kích thước slide theo trang đầu tiên; trang khác khổ được thu vừa và căn giữa.',
  },
  en: {
    dropTitle: 'Drop the PDF to convert to PowerPoint here',
    imagesNote:
      'Each PDF page becomes one picture slide: the look is preserved, but the text on the slides is not editable.',
    editable: 'Need editable text? Use',
    wordLink: 'PDF to Word',
    wordHref: '/en/pdf-to-word',
    heavy:
      'This file has {pages} pages: slide images will use a lower resolution so the browser is not overloaded, and the conversion may take a few minutes.',
    convert: 'Convert to PowerPoint',
    converting: 'Creating slide {n} of {total}…',
    building: 'Packing the PowerPoint file…',
    summary: '{pages} slides · {size}',
    download: 'Download .pptx',
    slideName: 'Page {n}',
    sizeNote:
      'The slide size follows the first page; pages with a different shape are scaled to fit and centred.',
  },
} as const;

interface Result {
  blob: Blob;
  pages: number;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const ui = t(locale).ui;
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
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
    try {
      const longSide = longSideFor(pdf.pages);
      const slides: PptxSlide[] = [];
      let size = { cx: 0, cy: 0 };
      for (let i = 1; i <= pdf.pages; i++) {
        if (cancelRef.current) return;
        setProgress({ n: i, total: pdf.pages });
        const page = await pdf.doc.getPage(i);
        try {
          const pt = pageSizePt(page);
          if (i === 1) size = slideSizeEmu(pt.width, pt.height);
          const canvas = await renderPageToCanvas(page, pageScale(pt.width, pt.height, longSide));
          try {
            const blob = await canvasBlob(canvas, 'image/jpeg', JPEG_QUALITY);
            slides.push({
              data: new Uint8Array(await blob.arrayBuffer()),
              ext: 'jpeg',
              widthPx: canvas.width,
              heightPx: canvas.height,
              name: fmt(L.slideName, { n: i }),
            });
          } finally {
            releaseCanvas(canvas);
          }
        } finally {
          page.cleanup();
        }
        await yieldToUI();
      }
      if (cancelRef.current) return;
      setBuilding(true);
      await yieldToUI();
      const bytes = buildPptx({
        widthEmu: size.cx,
        heightEmu: size.cy,
        slides,
        title: pdf.file.name.replace(/\.pdf$/i, ''),
      });
      if (cancelRef.current) return;
      setResult({ blob: new Blob([bytes as BlobPart], { type: PPTX_MIME }), pages: slides.length });
    } catch (e) {
      if (!cancelRef.current) setError(describePdfError(e, locale, pdf.file.name));
    } finally {
      setBusy(false);
      setBuilding(false);
      setProgress(null);
    }
  };

  if (!pdf)
    return (
      <PdfDrop
        locale={locale}
        toolId={toolId}
        title={L.dropTitle}
        loading={loading}
        error={openError}
        onFiles={open}
      />
    );

  const note = (
    <div class="alert-info">
      <Icon name="info" class="mt-0.5 shrink-0" />
      <p>
        {L.imagesNote} {L.editable} <a href={L.wordHref}>{L.wordLink}</a>.
      </p>
    </div>
  );

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={withExtension(pdf.file.name, 'pptx')}
        summary={fmt(L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
        downloadLabel={L.download}
      >
        {note}
      </ResultCard>
    );
  }

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={busy} />
      {note}
      {pdf.pages > HEAVY_PAGES && <p class="alert-warning">{fmt(L.heavy, { pages: pdf.pages })}</p>}
      <div class="space-y-3">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy} onClick={run}>
            <Icon name="pd-ppt" />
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
          <ProgressBar
            value={(progress.n - 1) / progress.total}
            label={fmt(L.converting, { n: progress.n, total: progress.total })}
          />
        )}
        <ErrorMessage messages={error} />
        <p class="hint">{L.sizeNote}</p>
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
