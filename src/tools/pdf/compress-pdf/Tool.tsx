/**
 * Nén PDF — 2 chế độ:
 *  (a) "Nén ảnh bên trong": giữ chữ/liên kết, nén lại ảnh JPEG & ảnh Flate trong Web Worker (src/lib/pdf/compress.ts).
 *  (b) "Nén mạnh dạng scan": render từng trang thành JPEG bằng pdf.js (main thread, có tiến độ, huỷ được)
 *      rồi dựng PDF mới trong worker — chữ không còn chọn/tìm được (có cảnh báo rõ).
 * Luôn hiện dung lượng trước/sau; nếu không nhỏ hơn thì khuyên giữ bản gốc.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { LIMITS } from '@/config/limits';
import { t, fmt } from '@/i18n';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import { canvasBlob, pageSizePt, releaseCanvas, renderPageToCanvas, yieldToUI } from '@/lib/pdf/pdfjs';
import { fitRenderSize } from '@/lib/pdf/render-size';
import type { CompressLevel, CompressStats } from '@/lib/pdf/compress';
import type { ImagePageInput } from '@/lib/pdf/tasks';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { SCAN_SETTINGS, sizeChange, type CompressMode } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần nén vào đây',
    mode: 'Cách nén',
    modes: { images: 'Nén ảnh bên trong (giữ chữ)', scan: 'Nén mạnh dạng scan' },
    modeHint: {
      images: 'Giữ nguyên chữ, liên kết, bookmark; chỉ nén lại các ảnh trong file. Hiệu quả với PDF có nhiều ảnh chụp.',
      scan: 'Chuyển mỗi trang thành ảnh JPEG rồi ghép lại. Hợp với PDF scan hoặc khi cần file thật nhỏ.',
    },
    scanWarn:
      'Lưu ý: ở chế độ này chữ trong PDF kết quả sẽ KHÔNG còn bôi đen, sao chép hay tìm kiếm được; liên kết, bookmark và trường biểu mẫu cũng bị mất.',
    level: 'Mức nén',
    levels: { low: 'Nhẹ · đẹp nhất', medium: 'Vừa · khuyên dùng', high: 'Mạnh · nhỏ nhất' },
    compress: 'Nén PDF',
    compressing: 'Đang nén…',
    rendering: 'Đang xử lý trang {n}/{total}…',
    building: 'Đang tạo PDF…',
    before: 'Bản gốc',
    after: 'Sau khi nén',
    saved: 'Giảm {pct}% dung lượng.',
    notSmaller:
      'File sau khi nén không nhỏ hơn bản gốc (PDF này có lẽ đã được tối ưu sẵn). Bạn nên giữ file gốc, hoặc thử mức nén mạnh hơn / chế độ scan.',
    stats: 'Đã nén lại {replaced}/{total} ảnh trong file.',
    noImageSupport: 'Trình duyệt này không hỗ trợ nén ảnh trong nền, chỉ tối ưu được cấu trúc file. Hãy thử Chrome, Edge hoặc Firefox bản mới.',
    suffix: '-da-nen',
  },
  en: {
    dropTitle: 'Drop the PDF to compress here',
    mode: 'Compression mode',
    modes: { images: 'Compress images (keep text)', scan: 'Strong, scan-style' },
    modeHint: {
      images: 'Text, links and bookmarks stay intact; only the embedded images are recompressed. Works best on PDFs with photos.',
      scan: 'Turns every page into a JPEG image and rebuilds the PDF. Good for scanned documents or when you need a very small file.',
    },
    scanWarn:
      'Note: in this mode the text in the resulting PDF can NO LONGER be selected, copied or searched, and links, bookmarks and form fields are lost.',
    level: 'Compression level',
    levels: { low: 'Light · best quality', medium: 'Medium · recommended', high: 'Strong · smallest' },
    compress: 'Compress PDF',
    compressing: 'Compressing…',
    rendering: 'Processing page {n} of {total}…',
    building: 'Building PDF…',
    before: 'Original',
    after: 'Compressed',
    saved: '{pct}% smaller.',
    notSmaller:
      'The compressed file is not smaller than the original (this PDF is probably already optimized). Keep the original, or try a stronger level or the scan-style mode.',
    stats: 'Recompressed {replaced} of {total} images in the file.',
    noImageSupport: 'This browser cannot compress images in the background, so only the file structure was optimized. Try a recent Chrome, Edge or Firefox.',
    suffix: '-compressed',
  },
} as const;

interface Result {
  blob: Blob;
  name: string;
  before: number;
  stats?: CompressStats;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const ui = t(locale).ui;
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [mode, setMode] = useState<CompressMode>('images');
  const [level, setLevel] = useState<CompressLevel>('medium');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const cancelRef = useRef<AbortController | null>(null);
  useEffect(() => () => cancelRef.current?.abort(), []);

  const reset = () => {
    cancelRef.current?.abort();
    clear();
    setResult(null);
    setError(null);
    setProgress(0);
  };

  /** Chế độ scan: render từng trang → JPEG (main thread), trả dữ liệu cho worker dựng PDF. */
  const renderScan = async (signal: AbortSignal): Promise<ImagePageInput[]> => {
    if (!pdf) return [];
    const { dpi, quality } = SCAN_SETTINGS[level];
    const out: ImagePageInput[] = [];
    for (let n = 1; n <= pdf.pages; n++) {
      if (signal.aborted) throw new DOMException('aborted', 'AbortError');
      setStage(fmt(L.rendering, { n, total: pdf.pages }));
      const page = await pdf.doc.getPage(n);
      try {
        const size = pageSizePt(page);
        const fit = fitRenderSize(size.width, size.height, dpi);
        const canvas = await renderPageToCanvas(page, fit.scale);
        try {
          const blob = await canvasBlob(canvas, 'image/jpeg', quality);
          out.push({
            bytes: await blob.arrayBuffer(),
            format: 'jpeg',
            place: { pageW: size.width, pageH: size.height, x: 0, y: 0, w: size.width, h: size.height },
          });
        } finally {
          releaseCanvas(canvas);
        }
      } finally {
        page.cleanup();
      }
      setProgress((n / pdf.pages) * 0.85);
      await yieldToUI();
    }
    return out;
  };

  const run = async () => {
    if (!pdf) return;
    const ctrl = new AbortController();
    cancelRef.current = ctrl;
    setBusy(true);
    setError(null);
    setProgress(0);
    setStage(L.compressing);
    try {
      let res;
      if (mode === 'images') {
        const buf = pdf.buffer.slice(0);
        res = await runPdfTask({ op: 'compress', file: buf, level }, [buf], {
          onProgress: setProgress,
          signal: ctrl.signal,
          timeoutMs: LIMITS.workerTimeoutMs * 3,
        });
      } else {
        const pages = await renderScan(ctrl.signal);
        setStage(L.building);
        res = await runPdfTask(
          { op: 'images', pages, title: pdf.file.name },
          pages.map((p) => p.bytes),
          { onProgress: (v) => setProgress(0.85 + v * 0.15), signal: ctrl.signal, timeoutMs: LIMITS.workerTimeoutMs * 3 },
        );
      }
      if (ctrl.signal.aborted) return;
      setResult({
        blob: pdfBlob(res.pdfs[0]!),
        name: withSuffix(pdf.file.name, L.suffix, 'pdf'),
        before: pdf.file.size,
        stats: res.compress,
      });
    } catch (e) {
      if (!ctrl.signal.aborted) setError(describePdfError(e, locale, pdf.file.name));
    } finally {
      if (cancelRef.current === ctrl) cancelRef.current = null;
      setBusy(false);
    }
  };

  if (result) {
    const change = sizeChange(result.before, result.blob.size);
    const s = result.stats;
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={change.smaller ? fmt(L.saved, { pct: change.pct }) : ui.larger}
        onReset={reset}
      >
        <dl class="grid grid-cols-2 gap-3 text-center">
          <div class="bg-surface-2 rounded-xl p-3">
            <dt class="text-muted text-sm">{L.before}</dt>
            <dd class="text-lg font-bold">{formatBytes(result.before, locale)}</dd>
          </div>
          <div class="bg-surface-2 rounded-xl p-3">
            <dt class="text-muted text-sm">{L.after}</dt>
            <dd class={`text-lg font-bold ${change.smaller ? 'text-success' : 'text-warning'}`}>
              {formatBytes(result.blob.size, locale)}
            </dd>
          </div>
        </dl>
        {!change.smaller && <p class="alert-warning">{L.notSmaller}</p>}
        {s && s.imageSupport && s.images > 0 && <p class="hint">{fmt(L.stats, { replaced: s.imagesReplaced, total: s.images })}</p>}
        {s && !s.imageSupport && <p class="alert-info">{L.noImageSupport}</p>}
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
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={busy} />

      <div class="space-y-2">
        <p class="label" id="cp-mode">
          {L.mode}
        </p>
        <div class="seg" role="group" aria-labelledby="cp-mode">
          {(['images', 'scan'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} disabled={busy}>
              {L.modes[m]}
            </button>
          ))}
        </div>
        <p class="hint">{L.modeHint[mode]}</p>
        {mode === 'scan' && (
          <div class="alert-warning" role="note">
            <Icon name="alert" class="mt-0.5 shrink-0" />
            <p>{L.scanWarn}</p>
          </div>
        )}
      </div>

      <div class="space-y-2">
        <p class="label" id="cp-level">
          {L.level}
        </p>
        <div class="seg" role="group" aria-labelledby="cp-level">
          {(['low', 'medium', 'high'] as const).map((lv) => (
            <button key={lv} type="button" aria-pressed={level === lv} onClick={() => setLevel(lv)} disabled={busy}>
              {L.levels[lv]}
            </button>
          ))}
        </div>
      </div>

      <div class="space-y-3">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy} onClick={run}>
            <Icon name="compress" />
            {busy ? L.compressing : L.compress}
          </button>
          {busy && (
            <button type="button" class="btn-secondary" onClick={() => cancelRef.current?.abort()}>
              {ui.cancel}
            </button>
          )}
        </div>
        {busy && <ProgressBar value={progress} label={stage} />}
        <ErrorMessage messages={error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
