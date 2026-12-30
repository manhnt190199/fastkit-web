/**
 * Thêm chữ vào PDF: bấm lên trang để thêm khối chữ (tiếng Việt, font Nunito nhúng), chỉnh cỡ/màu/đậm,
 * kéo để di chuyển; tuỳ chọn tiêu đề/chân trang cho mọi trang với {date}, {page}, {total}.
 * Lưu bằng pdf-lib trong Web Worker; chữ được vẽ vào nội dung trang (chọn/tìm kiếm được).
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
import { PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { loadFonts } from '@/lib/pdf-kit/fonts';
import { PagePlacer } from '@/lib/pdf-kit/PagePlacer';
import { PageRangeField, usePageRange } from '@/lib/pdf-kit/PageRangeField';
import { TextItemPanel, TextItemView, toStampText, type TextItem } from '@/lib/pdf-kit/TextItems';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { useStoredOpts, pick, num, bool, hex } from '@/lib/pdf-kit/useStoredOpts';
import { ColorField, NumberField, PdfDrop, Seg, useJob } from '@/lib/pdf-kit/ui';
import { fillPlaceholders, formatToday, TEXT_MAX_CHARS } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần thêm chữ vào đây',
    boxes: 'Khối chữ trên trang',
    placeHint: 'Bấm vào chỗ cần ghi chữ trên trang. Kéo khối chữ để di chuyển.',
    newText: 'Nhập chữ',
    selectHint: 'Chọn một khối chữ trên trang để sửa nội dung, cỡ chữ, màu.',
    defaults: 'Kiểu chữ cho khối mới',
    hf: 'Tiêu đề và chân trang (mọi trang)',
    hfOn: 'Thêm tiêu đề/chân trang',
    header: 'Tiêu đề (đầu trang)',
    footer: 'Chân trang',
    headerPh: 'VD: Công ty ABC — Tài liệu nội bộ',
    footerPh: 'VD: Trang {page}/{total} — {date}',
    placeholders: 'Mã thay thế: {date} = ngày hôm nay ({today}), {page} = số trang, {total} = tổng số trang.',
    align: 'Căn lề',
    aligns: { left: 'Trái', center: 'Giữa', right: 'Phải' },
    example: 'Trang 1 sẽ ghi: “{text}”',
    status: '{count} khối chữ trên {pages} trang.',
    nothing: 'Chưa có chữ nào được thêm.',
    run: 'Lưu PDF',
    running: 'Đang lưu…',
    summary: 'Đã thêm chữ · {pages} trang · {size}',
    suffix: '-them-chu',
  },
  en: {
    dropTitle: 'Drop the PDF to add text to here',
    boxes: 'Text on pages',
    placeHint: 'Click where you want to write on the page. Drag a text box to move it.',
    newText: 'Your text',
    selectHint: 'Select a text box on the page to edit its text, size and color.',
    defaults: 'Style for new text boxes',
    hf: 'Header and footer (all pages)',
    hfOn: 'Add header/footer',
    header: 'Header',
    footer: 'Footer',
    headerPh: 'e.g. ACME Ltd — Internal document',
    footerPh: 'e.g. Page {page}/{total} — {date}',
    placeholders: 'Placeholders: {date} = today ({today}), {page} = page number, {total} = page count.',
    align: 'Alignment',
    aligns: { left: 'Left', center: 'Center', right: 'Right' },
    example: 'Page 1 will show: “{text}”',
    status: '{count} text boxes on {pages} pages.',
    nothing: 'No text added yet.',
    run: 'Save PDF',
    running: 'Saving…',
    summary: 'Text added · {pages} pages · {size}',
    suffix: '-text',
  },
} as const;

interface Opts {
  size: number;
  color: string;
  bold: boolean;
  hfOn: boolean;
  header: string;
  footer: string;
  align: 'left' | 'center' | 'right';
  hfSize: number;
  hfColor: string;
  hfMargin: number;
}

const str = (v: unknown) => (typeof v === 'string' ? v.slice(0, 300) : '');
const sanitize = (v: Partial<Opts>): Opts => ({
  size: num(v.size, 4, 200, 14),
  color: hex(v.color, '#111827'),
  bold: bool(v.bold, false),
  hfOn: bool(v.hfOn, false),
  header: str(v.header),
  footer: str(v.footer),
  align: pick(v.align, ['left', 'center', 'right'] as const, 'center'),
  hfSize: num(v.hfSize, 6, 36, 9),
  hfColor: hex(v.hfColor, '#374151'),
  hfMargin: num(v.hfMargin, 3, 50, 10),
});

let nextId = 1;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const K = KIT_T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<Opts>('add-text-pdf:opts', sanitize);
  const [items, setItems] = useState<TextItem[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const hfRange = usePageRange(pdf?.pages ?? 0, locale);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null);
  const today = formatToday(locale);

  useEffect(() => {
    setItems([]);
    setPage(0);
  }, [pdf]);

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const sel = items.find((i) => i.id === selected);
  const texts = items.filter((i) => i.text.trim());
  const hfActive = o.hfOn && !!(o.header.trim() || o.footer.trim()) && !!hfRange.indices?.length;
  const canSave = texts.length > 0 || hfActive;

  const run = async () => {
    if (!pdf || !canSave) return;
    const res = await job.run(async (onProgress) => {
      const { fonts, transfer } = await loadFonts({ regular: true, bold: texts.some((t) => t.bold) });
      const buf = pdf.buffer.slice(0);
      return runKitTask(
        {
          op: 'stamp',
          file: buf,
          fonts,
          images: [],
          imgs: [],
          texts: texts.map(toStampText),
          hf: hfActive
            ? { header: o.header, footer: o.footer, align: o.align, size: o.hfSize, color: o.hfColor, marginMm: o.hfMargin, date: today }
            : undefined,
          hfPages: hfActive ? hfRange.indices! : undefined,
        },
        [buf, ...transfer],
        { onProgress },
      );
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

  const vars = { date: today, page: 1, total: pdf.pages };
  const example = [o.header, o.footer]
    .map((s) => fillPlaceholders(s, vars).trim())
    .filter(Boolean)
    .join(' · ');

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />

      <section class="space-y-3">
        <h2 class="text-lg font-bold">{L.boxes}</h2>
        <div class="grid gap-4 lg:grid-cols-[1fr_18rem]">
          <PagePlacer<TextItem>
            locale={locale}
            doc={pdf.doc}
            pageCount={pdf.pages}
            page={page}
            onPage={(n) => setPage(Math.max(0, Math.min(pdf.pages - 1, n)))}
            items={items}
            onItems={setItems}
            selected={selected}
            onSelect={setSelected}
            hint={L.placeHint}
            disabled={job.busy}
            itemLabel={(it) => it.text || L.newText}
            renderItem={(it, k) => <TextItemView item={it} ptToPx={k} />}
            autoSize={() => true}
            onPlace={(fx, fy) => {
              const id = nextId++;
              setItems((l) => [
                ...l,
                { id, kind: 'text', page, x: Math.min(0.9, fx), y: Math.min(0.95, fy), w: 0, h: 0, text: L.newText, size: o.size, color: o.color, bold: o.bold },
              ]);
              setSelected(id);
            }}
          />
          <div class="space-y-3">
            {sel ? (
              <TextItemPanel
                locale={locale}
                item={sel}
                onChange={(p) => {
                  setItems((l) => l.map((it) => (it.id === sel.id ? { ...it, ...p, text: (p.text ?? it.text).slice(0, TEXT_MAX_CHARS) } : it)));
                  if (p.size != null) set({ size: p.size });
                  if (p.color != null) set({ color: p.color });
                  if (p.bold != null) set({ bold: p.bold });
                }}
                onRemove={() => {
                  setItems((l) => l.filter((i) => i.id !== sel.id));
                  setSelected(null);
                }}
              />
            ) : (
              <p class="hint">{L.selectHint}</p>
            )}
          </div>
        </div>
      </section>

      <section class="card space-y-4 p-4">
        <h2 class="text-lg font-bold">{L.hf}</h2>
        <label class="check">
          <input type="checkbox" checked={o.hfOn} onChange={(e) => set({ hfOn: e.currentTarget.checked })} />
          <span>{L.hfOn}</span>
        </label>
        {o.hfOn && (
          <div class="space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="at-header">
                  {L.header}
                </label>
                <input
                  id="at-header"
                  class="field"
                  type="text"
                  maxLength={300}
                  placeholder={L.headerPh}
                  value={o.header}
                  onInput={(e) => set({ header: e.currentTarget.value })}
                />
              </div>
              <div>
                <label class="label" for="at-footer">
                  {L.footer}
                </label>
                <input
                  id="at-footer"
                  class="field"
                  type="text"
                  maxLength={300}
                  placeholder={L.footerPh}
                  value={o.footer}
                  onInput={(e) => set({ footer: e.currentTarget.value })}
                />
              </div>
            </div>
            <p class="hint">{fmt(L.placeholders, { today })}</p>
            <Seg
              label={L.align}
              value={o.align}
              options={(['left', 'center', 'right'] as const).map((a) => ({ value: a, label: L.aligns[a] }))}
              onChange={(align) => set({ align })}
            />
            <div class="grid gap-4 sm:grid-cols-3">
              <NumberField id="at-hfsize" label={K.fontSize} value={o.hfSize} min={6} max={36} onChange={(hfSize) => set({ hfSize })} />
              <NumberField id="at-hfmargin" label={K.marginMm} value={o.hfMargin} min={3} max={50} onChange={(hfMargin) => set({ hfMargin })} />
              <ColorField id="at-hfcolor" label={K.color} value={o.hfColor} onChange={(hfColor) => set({ hfColor })} />
            </div>
            <PageRangeField id="at-range" locale={locale} state={hfRange} total={pdf.pages} />
            {example && <p class="text-sm">{fmt(L.example, { text: example })}</p>}
          </div>
        )}
      </section>

      <div class="space-y-3" aria-live="polite">
        <p class="text-sm">
          {texts.length ? fmt(L.status, { count: texts.length, pages: new Set(texts.map((t) => t.page)).size }) : L.nothing}
        </p>
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || !canSave} onClick={run}>
          <Icon name="download" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
