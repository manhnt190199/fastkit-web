/**
 * In nhiều trang trên một tờ (N-up): 2, 4, 6, 8, 9 trang/tờ trên A4/A3/Letter, dọc/ngang/tự động,
 * thứ tự theo hàng hoặc cột, lề, khoảng cách, viền. Trang gốc được nhúng dạng vector (embedPages) trong Web Worker.
 */
import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { pdfBlob } from '@/lib/pdf/client';
import { PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { useStoredOpts, pick, num, bool } from '@/lib/pdf-kit/useStoredOpts';
import { NumberField, PdfDrop, Seg, useJob } from '@/lib/pdf-kit/ui';
import type { NupOpts } from '@/lib/pdf-kit/tasks';
import { autoLandscape, nupCells, nupGrid, PER_SHEET, sheetCount } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần in nhiều trang/tờ vào đây',
    perSheet: 'Số trang trên mỗi tờ',
    paper: 'Khổ giấy',
    orientation: 'Hướng tờ giấy',
    orientations: { auto: 'Tự động', portrait: 'Dọc', landscape: 'Ngang' },
    order: 'Thứ tự trang',
    orders: { row: 'Theo hàng (trái → phải)', column: 'Theo cột (trên → dưới)' },
    gap: 'Khoảng cách giữa trang (mm)',
    border: 'Kẻ viền quanh từng trang',
    layout: 'Bố cục mỗi tờ',
    sheets: '{pages} trang → {sheets} tờ (mỗi tờ {n} trang).',
    run: 'Tạo PDF',
    running: 'Đang sắp trang…',
    summary: '{sheets} tờ, mỗi tờ {n} trang · {size}',
    suffix: '-{n}-trang-1-to',
    tip: 'Mẹo: in ở chế độ “Thực tế/Actual size” (không co giãn) để chữ không bị nhỏ thêm.',
  },
  en: {
    dropTitle: 'Drop the PDF to print several pages per sheet here',
    perSheet: 'Pages per sheet',
    paper: 'Paper size',
    orientation: 'Sheet orientation',
    orientations: { auto: 'Auto', portrait: 'Portrait', landscape: 'Landscape' },
    order: 'Page order',
    orders: { row: 'By rows (left → right)', column: 'By columns (top → bottom)' },
    gap: 'Gap between pages (mm)',
    border: 'Draw a border around each page',
    layout: 'Sheet layout',
    sheets: '{pages} pages → {sheets} sheets ({n} per sheet).',
    run: 'Create PDF',
    running: 'Arranging pages…',
    summary: '{sheets} sheets, {n} pages each · {size}',
    suffix: '-{n}-up',
    tip: 'Tip: print at “Actual size” (no scaling) so text does not shrink further.',
  },
} as const;

const PAPERS = [
  { id: 'a4', label: 'A4', w: 210, h: 297 },
  { id: 'a3', label: 'A3', w: 297, h: 420 },
  { id: 'letter', label: 'Letter', w: 215.9, h: 279.4 },
] as const;

const sanitize = (v: Partial<NupOpts>): NupOpts => ({
  perSheet: PER_SHEET.includes(v.perSheet as NupOpts['perSheet']) ? (v.perSheet as NupOpts['perSheet']) : 2,
  paper: pick(v.paper, PAPERS.map((p) => p.id), 'a4'),
  orientation: pick(v.orientation, ['auto', 'portrait', 'landscape'] as const, 'auto'),
  order: pick(v.order, ['row', 'column'] as const, 'row'),
  marginMm: num(v.marginMm, 0, 50, 8),
  gapMm: num(v.gapMm, 0, 30, 4),
  border: bool(v.border, false),
});

/** Sơ đồ bố cục (SVG nhỏ) để người dùng hình dung thứ tự trang. */
function LayoutPreview({ o, label }: { o: NupOpts; label: string }) {
  const p = PAPERS.find((x) => x.id === o.paper) ?? PAPERS[0];
  // 'auto': minh hoạ với trang gốc khổ dọc (thường gặp nhất); khi xử lý thật dùng kích thước trang đầu tiên
  const landscape = o.orientation === 'landscape' || (o.orientation === 'auto' && autoLandscape(o.perSheet, p.w, p.h, 210, 297));
  const W = landscape ? p.h : p.w;
  const H = landscape ? p.w : p.h;
  const { cols, rows } = nupGrid(o.perSheet, landscape);
  const cells = nupCells(W, H, cols, rows, o.marginMm, o.gapMm, o.order);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} class="border-field h-40 w-auto rounded border bg-white" role="img" aria-label={label}>
      {cells.map((c, i) => (
        <g key={i}>
          <rect x={c.x} y={H - c.y - c.h} width={c.w} height={c.h} fill="#e2e8f0" stroke={o.border ? '#64748b' : 'none'} />
          <text x={c.x + c.w / 2} y={H - c.y - c.h / 2} text-anchor="middle" dominant-baseline="middle" font-size={Math.min(c.w, c.h) * 0.4} fill="#334155">
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const K = KIT_T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<NupOpts>('n-up-pdf:opts', sanitize);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; sheets: number; n: number } | null>(null);

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const run = async () => {
    if (!pdf) return;
    const opts = { ...o };
    const res = await job.run(async (onProgress) => {
      const buf = pdf.buffer.slice(0);
      return runKitTask({ op: 'nup', file: buf, opts }, [buf], { onProgress });
    }, pdf.file.name);
    if (res)
      setResult({
        blob: pdfBlob(res.pdfs[0]!),
        name: withSuffix(pdf.file.name, fmt(L.suffix, { n: opts.perSheet }), 'pdf'),
        sheets: res.pages,
        n: opts.perSheet,
      });
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { sheets: result.sheets, n: result.n, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      >
        <p class="hint">{L.tip}</p>
      </ResultCard>
    );
  }

  if (!pdf) return <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />
      <div class="grid gap-6 md:grid-cols-[1fr_auto]">
        <div class="space-y-4">
          <Seg label={L.perSheet} value={o.perSheet} options={PER_SHEET.map((n) => ({ value: n, label: String(n) }))} onChange={(perSheet) => set({ perSheet })} />
          <Seg label={L.paper} value={o.paper} options={PAPERS.map((p) => ({ value: p.id as string, label: p.label }))} onChange={(paper) => set({ paper })} />
          <Seg
            label={L.orientation}
            value={o.orientation}
            options={(['auto', 'portrait', 'landscape'] as const).map((v) => ({ value: v, label: L.orientations[v] }))}
            onChange={(orientation) => set({ orientation })}
          />
          <Seg
            label={L.order}
            value={o.order}
            options={(['row', 'column'] as const).map((v) => ({ value: v, label: L.orders[v] }))}
            onChange={(order) => set({ order })}
          />
          <div class="grid max-w-md grid-cols-2 gap-4">
            <NumberField id="nup-margin" label={K.marginMm} value={o.marginMm} min={0} max={50} onChange={(marginMm) => set({ marginMm })} />
            <NumberField id="nup-gap" label={L.gap} value={o.gapMm} min={0} max={30} onChange={(gapMm) => set({ gapMm })} />
          </div>
          <label class="check">
            <input type="checkbox" checked={o.border} onChange={(e) => set({ border: e.currentTarget.checked })} />
            <span>{L.border}</span>
          </label>
        </div>
        <div class="space-y-2">
          <p class="label">{L.layout}</p>
          <LayoutPreview o={o} label={L.layout} />
        </div>
      </div>

      <div class="space-y-3" aria-live="polite">
        <p class="text-sm font-semibold">{fmt(L.sheets, { pages: pdf.pages, sheets: sheetCount(pdf.pages, o.perSheet), n: o.perSheet })}</p>
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy} onClick={run}>
          <Icon name="pd-n-up" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{L.tip}</p>
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
