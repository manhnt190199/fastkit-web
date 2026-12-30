/**
 * Đánh số trang PDF: 6 vị trí, 4 kiểu ("1", "Trang 1", "1/10", "Trang 1 / 10"), số bắt đầu, bỏ qua N trang đầu,
 * cỡ chữ, lề, màu, phạm vi trang. Font Nunito nhúng (vẽ được chữ "Trang"). Xử lý trong Web Worker.
 */
import { useMemo, useState } from 'preact/hooks';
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
import { loadFonts } from '@/lib/pdf-kit/fonts';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { PageRangeField, usePageRange } from '@/lib/pdf-kit/PageRangeField';
import { useStoredOpts, pick, num, hex } from '@/lib/pdf-kit/useStoredOpts';
import { ColorField, NumberField, PdfDrop, Seg, useJob } from '@/lib/pdf-kit/ui';
import type { PageNumberOpts } from '@/lib/pdf-kit/tasks';
import { formatPageNumber, numberPlan } from './logic';

const POSITIONS = ['tl', 'tc', 'tr', 'bl', 'bc', 'br'] as const;
const FORMATS = ['n', 'page-n', 'n-of', 'page-n-of'] as const;

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần đánh số trang vào đây',
    word: 'Trang',
    position: 'Vị trí số trang',
    positions: {
      tl: 'Trên, trái',
      tc: 'Trên, giữa',
      tr: 'Trên, phải',
      bl: 'Dưới, trái',
      bc: 'Dưới, giữa',
      br: 'Dưới, phải',
    },
    format: 'Kiểu hiển thị',
    start: 'Bắt đầu từ số',
    skip: 'Bỏ qua … trang đầu',
    skipHint: 'VD: 1 để không đánh số trang bìa.',
    example: 'Ví dụ: trang đầu tiên được đánh số sẽ ghi “{label}”.',
    willNumber: 'Sẽ đánh số {count} trang (từ {first} đến {last}).',
    none: 'Không có trang nào được đánh số với lựa chọn hiện tại.',
    run: 'Đánh số trang',
    running: 'Đang đánh số…',
    summary: 'Đã đánh số {count}/{pages} trang · {size}',
    suffix: '-danh-so',
  },
  en: {
    dropTitle: 'Drop the PDF to number here',
    word: 'Page',
    position: 'Position',
    positions: {
      tl: 'Top left',
      tc: 'Top center',
      tr: 'Top right',
      bl: 'Bottom left',
      bc: 'Bottom center',
      br: 'Bottom right',
    },
    format: 'Format',
    start: 'Start at number',
    skip: 'Skip first … pages',
    skipHint: 'e.g. 1 to leave the cover page unnumbered.',
    example: 'Example: the first numbered page will show “{label}”.',
    willNumber: '{count} pages will be numbered ({first} to {last}).',
    none: 'No pages will be numbered with the current settings.',
    run: 'Add page numbers',
    running: 'Numbering…',
    summary: '{count} of {pages} pages numbered · {size}',
    suffix: '-numbered',
  },
} as const;

type Opts = Omit<PageNumberOpts, 'word'> & { skip: number };
const KEY = 'page-numbers-pdf:opts';
const sanitize = (v: Partial<Opts>): Opts => ({
  position: pick(v.position, POSITIONS, 'bc'),
  format: pick(v.format, FORMATS, 'n'),
  start: num(v.start, 0, 100000, 1),
  skip: num(v.skip, 0, 10000, 0),
  fontSize: num(v.fontSize, 6, 48, 11),
  marginMm: num(v.marginMm, 2, 60, 10),
  color: hex(v.color, '#000000'),
});

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const K = KIT_T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<Opts>(KEY, sanitize);
  const range = usePageRange(pdf?.pages ?? 0, locale);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; count: number } | null>(null);

  const plan = useMemo(() => (range.indices ? numberPlan(range.indices, o.skip, o.start) : null), [range.indices, o.skip, o.start]);
  const count = plan?.map.size ?? 0;
  const example = formatPageNumber(o.format, L.word, Math.floor(o.start), plan?.last ?? o.start);

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const run = async () => {
    if (!pdf || !range.indices || !count) return;
    const pages = range.indices;
    const res = await job.run(async (onProgress) => {
      const { fonts, transfer } = await loadFonts({ regular: true });
      const buf = pdf.buffer.slice(0);
      const { skip, ...rest } = o;
      return runKitTask(
        { op: 'pageNumbers', file: buf, pages, skip, opts: { ...rest, start: Math.floor(o.start), word: L.word }, fonts },
        [buf, ...transfer],
        { onProgress },
      );
    }, pdf.file.name);
    if (res) setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), count: res.touched ?? count });
  };

  if (result && pdf) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { count: result.count, pages: pdf.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  if (!pdf) return <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />

      <fieldset class="space-y-2">
        <legend class="label">{L.position}</legend>
        <div class="grid max-w-md grid-cols-3 gap-2" role="radiogroup" aria-label={L.position}>
          {POSITIONS.map((p) => (
            <label
              key={p}
              class={`card flex min-h-11 cursor-pointer items-center justify-center p-2 text-center text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                o.position === p ? 'ring-primary bg-primary-soft ring-2' : ''
              }`}
            >
              <input type="radio" name="pn-pos" class="sr-only" checked={o.position === p} onChange={() => set({ position: p })} />
              {L.positions[p]}
            </label>
          ))}
        </div>
      </fieldset>

      <Seg
        label={L.format}
        value={o.format}
        options={FORMATS.map((f) => ({ value: f, label: formatPageNumber(f, L.word, 1, 10) }))}
        onChange={(format) => set({ format })}
      />

      <div class="grid gap-4 sm:grid-cols-3">
        <NumberField id="pn-start" label={L.start} value={o.start} min={0} max={100000} onChange={(start) => set({ start })} />
        <NumberField
          id="pn-skip"
          label={L.skip}
          value={o.skip}
          min={0}
          max={10000}
          onChange={(skip) => set({ skip: Math.floor(skip) })}
          hint={L.skipHint}
        />
        <NumberField id="pn-size" label={K.fontSize} value={o.fontSize} min={6} max={48} onChange={(fontSize) => set({ fontSize })} />
        <NumberField id="pn-margin" label={K.marginMm} value={o.marginMm} min={2} max={60} onChange={(marginMm) => set({ marginMm })} />
        <ColorField id="pn-color" label={K.color} value={o.color} onChange={(color) => set({ color })} />
      </div>

      <PageRangeField id="pn-range" locale={locale} state={range} total={pdf.pages} disabled={job.busy} />

      <div class="space-y-3" aria-live="polite">
        {count > 0 ? (
          <p class="alert-info">
            <Icon name="info" class="mt-0.5 shrink-0" />
            <span>
              {fmt(L.willNumber, { count, first: Math.floor(o.start), last: plan!.last })} {fmt(L.example, { label: example })}
            </span>
          </p>
        ) : (
          range.indices && <p class="alert-warning">{L.none}</p>
        )}
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || !count} onClick={run}>
          <Icon name="pd-page-numbers" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
