/**
 * Excel sang PDF. Chế độ nhanh (mặc định, mọi thiết bị): tự đọc .xlsx (./xlsx.ts), định dạng số/ngày (./numfmt.ts),
 * dàn trang (./logic.ts) rồi vẽ PDF có CHỮ THẬT bằng pdf-lib + font tiếng Việt (./pdf.ts). Có tuỳ chọn khổ giấy,
 * hướng, vừa chiều ngang / chia cột, đường lưới, lặp dòng tiêu đề, chọn trang tính; xem trước vài dòng đầu.
 * File .xls (97–2003) hoặc khi muốn giống hệt Excel: chế độ chất lượng cao bằng LibreOffice (src/lib/office/HqMode.tsx).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { withExtension } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { yieldToUI } from '@/lib/pdf/pdfjs';
import { loadFonts } from '@/lib/pdf-kit/fonts';
import { Seg } from '@/lib/pdf-kit/ui';
import { useStoredOpts, pick, bool } from '@/lib/pdf-kit/useStoredOpts';
import { HqMode } from '@/lib/office/HqMode';
import { OfficeFileBar, OFFICE_MAX_BYTES } from '@/lib/office/OfficeTool';
import { describeOfficeError, isLegacy, OFFICE_T } from '@/lib/office/strings';
import { readXlsx, type Workbook } from './xlsx';
import { cellDisplay, usedRange } from './logic';
import type { FormatOptions } from './numfmt';
import { xlsxToPdf } from './pdf';

const PAPER = { a4: [595.28, 841.89], letter: [612, 792] } as const;
const PREVIEW_ROWS = 30;
const PREVIEW_COLS = 12;

const T = {
  vi: {
    dropTitle: 'Kéo thả file Excel (XLSX, XLS) cần chuyển sang PDF vào đây',
    reading: 'Đang đọc bảng tính…',
    sheets: 'Trang tính',
    allSheets: 'Tất cả',
    pickSheets: 'Chọn trang tính',
    hiddenSkipped: 'Bỏ qua {count} trang tính đang ẩn.',
    noneSelected: 'Hãy chọn ít nhất một trang tính.',
    paper: 'Khổ giấy',
    orientation: 'Hướng giấy',
    orientations: { auto: 'Tự động', portrait: 'Dọc', landscape: 'Ngang' },
    columns: 'Cột rộng hơn trang giấy',
    fitWidth: 'Thu nhỏ cho vừa',
    split: 'Chia sang trang sau',
    gridlines: 'In đường lưới giữa các ô',
    repeatHeader: 'Lặp lại dòng đầu tiên trên mỗi trang',
    numStyle: 'Kiểu số',
    preview: 'Xem trước',
    previewOf: 'Trang tính xem trước',
    previewNote: 'Hiển thị tối đa {rows} dòng × {cols} cột đầu tiên của vùng có dữ liệu.',
    emptySheet: 'Trang tính này trống.',
    convert: 'Tạo PDF',
    building: 'Đang tạo PDF…',
    note: 'Chế độ nhanh tự dàn trang bảng tính với chữ thật (chọn và tìm được). Công thức dùng giá trị Excel đã lưu trong file; biểu đồ, hình ảnh, hộp chữ, định dạng có điều kiện và đầu/chân trang chưa được in.',
  },
  en: {
    dropTitle: 'Drop the Excel file (XLSX, XLS) to convert to PDF here',
    reading: 'Reading the workbook…',
    sheets: 'Sheets',
    allSheets: 'All',
    pickSheets: 'Choose sheets',
    hiddenSkipped: '{count} hidden sheets are skipped.',
    noneSelected: 'Select at least one sheet.',
    paper: 'Paper size',
    orientation: 'Orientation',
    orientations: { auto: 'Auto', portrait: 'Portrait', landscape: 'Landscape' },
    columns: 'Columns wider than the page',
    fitWidth: 'Shrink to fit',
    split: 'Continue on next page',
    gridlines: 'Print gridlines between cells',
    repeatHeader: 'Repeat the first row on every page',
    numStyle: 'Number style',
    preview: 'Preview',
    previewOf: 'Sheet to preview',
    previewNote: 'Shows up to the first {rows} rows × {cols} columns of the data area.',
    emptySheet: 'This sheet is empty.',
    convert: 'Create PDF',
    building: 'Building PDF…',
    note: 'Fast mode lays out the spreadsheet with real text (selectable and searchable). Formulas use the values Excel saved in the file; charts, images, text boxes, conditional formatting and headers/footers are not printed yet.',
  },
} as const;

interface Opts {
  paper: 'a4' | 'letter';
  orientation: 'auto' | 'portrait' | 'landscape';
  fit: 'width' | 'split';
  gridlines: boolean;
  repeatHeader: boolean;
  numStyle: 'vi' | 'en';
}

function Preview({
  wb,
  index,
  fmtOpts,
  locale,
}: {
  wb: Workbook;
  index: number;
  fmtOpts: FormatOptions;
  locale: 'vi' | 'en';
}) {
  const L = T[locale];
  const sheet = wb.sheets[index];
  const data = useMemo(() => {
    if (!sheet) return null;
    const rg = usedRange(wb, sheet, fmtOpts);
    if (!rg) return null;
    const cols: number[] = [];
    for (let c = rg.c1; c <= rg.c2 && cols.length < PREVIEW_COLS; c++)
      if (!sheet.hiddenCols.has(c)) cols.push(c);
    const rows: number[] = [];
    for (let r = rg.r1; r <= rg.r2 && rows.length < PREVIEW_ROWS; r++)
      if (!sheet.hiddenRows.has(r)) rows.push(r);
    return { cols, rows };
  }, [wb, index, fmtOpts]);
  if (!sheet) return null;
  if (!data) return <p class="hint">{L.emptySheet}</p>;
  return (
    <div class="space-y-1">
      <div class="border-line max-h-96 overflow-auto rounded-lg border bg-white text-black">
        <table class="w-max min-w-full border-collapse text-xs">
          <tbody>
            {data.rows.map((r) => (
              <tr key={r}>
                <th class="border-line bg-surface-2 text-muted sticky left-0 border px-1.5 py-1 text-right font-normal">
                  {r + 1}
                </th>
                {data.cols.map((c) => {
                  const d = cellDisplay(wb, sheet, r, c, fmtOpts);
                  const right = d.style.hAlign === 'right' || (d.style.hAlign === 'general' && d.numeric);
                  const center = d.style.hAlign === 'center' || d.style.hAlign === 'centerContinuous';
                  return (
                    <td
                      key={c}
                      class={`max-w-60 truncate border border-neutral-200 px-1.5 py-1 ${d.style.bold ? 'font-bold' : ''} ${right ? 'text-right' : center ? 'text-center' : ''}`}
                      title={d.text.length > 30 ? d.text : undefined}
                    >
                      {d.text}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="hint">{fmt(L.previewNote, { rows: PREVIEW_ROWS, cols: PREVIEW_COLS })}</p>
    </div>
  );
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const O = OFFICE_T[locale];
  const [o, set] = useStoredOpts<Opts>('excel-to-pdf:opts', (v) => ({
    paper: pick(v.paper, ['a4', 'letter'] as const, 'a4'),
    orientation: pick(v.orientation, ['auto', 'portrait', 'landscape'] as const, 'auto'),
    fit: pick(v.fit, ['width', 'split'] as const, 'width'),
    gridlines: bool(v.gridlines, true),
    repeatHeader: bool(v.repeatHeader, false),
    numStyle: pick(v.numStyle, ['vi', 'en'] as const, locale),
  }));
  const [file, setFile] = useState<CheckedFile | null>(null);
  const [wb, setWb] = useState<Workbook | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sheetMode, setSheetMode] = useState<'all' | 'pick'>('all');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [previewIdx, setPreviewIdx] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; pages: number } | null>(null);
  const job = useRef(0);
  useEffect(
    () => () => {
      job.current++;
    },
    [],
  );

  const visible = useMemo(
    () => (wb ? wb.sheets.map((s, i) => (s.hidden ? -1 : i)).filter((i) => i >= 0) : []),
    [wb],
  );
  const hiddenCount = wb ? wb.sheets.length - visible.length : 0;
  const fmtOpts = useMemo<FormatOptions>(
    () => ({
      decimal: o.numStyle === 'vi' ? ',' : '.',
      group: o.numStyle === 'vi' ? '.' : ',',
      date1904: wb?.date1904 ?? false,
      lang: locale,
    }),
    [o.numStyle, wb, locale],
  );
  const chosen = sheetMode === 'all' ? visible : visible.filter((i) => picked.has(i));

  // Đổi tuỳ chọn → kết quả cũ không còn đúng
  useEffect(() => setResult(null), [o, sheetMode, picked]);

  const open = async (f: CheckedFile) => {
    const id = ++job.current;
    setFile(f);
    setWb(null);
    setResult(null);
    setError(null);
    if (isLegacy(f.kind)) return;
    setReading(true);
    try {
      const bytes = new Uint8Array(await f.file.arrayBuffer());
      await yieldToUI();
      const w = readXlsx(bytes);
      if (job.current !== id) return;
      const vis = w.sheets.map((s, i) => (s.hidden ? -1 : i)).filter((i) => i >= 0);
      setWb(w);
      setPicked(new Set(vis));
      setPreviewIdx(vis[0] ?? 0);
      setSheetMode('all');
    } catch (e) {
      if (job.current === id) setError(describeOfficeError(e, locale, f.file.name));
    } finally {
      if (job.current === id) setReading(false);
    }
  };

  const reset = () => {
    job.current++;
    setFile(null);
    setWb(null);
    setResult(null);
    setError(null);
    setBusy(false);
  };

  const convert = async () => {
    if (!wb || !file || !chosen.length) return;
    const id = ++job.current;
    setBusy(true);
    setError(null);
    setResult(null);
    setProgress(0);
    try {
      const { fonts } = await loadFonts({ regular: true, bold: true });
      const [pw, ph] = PAPER[o.paper];
      const res = await xlsxToPdf({
        wb,
        sheets: chosen,
        opts: {
          paperW: pw,
          paperH: ph,
          orientation: o.orientation,
          fit: o.fit,
          gridlines: o.gridlines,
          repeatHeader: o.repeatHeader,
          margin: 30,
          fmt: fmtOpts,
        },
        fonts: { regular: fonts.regular!, bold: fonts.bold! },
        title: file.file.name.replace(/\.[^.]+$/, ''),
        onProgress: (v) => job.current === id && setProgress(v),
        yieldFn: yieldToUI,
      });
      if (job.current !== id) return;
      setResult({ blob: new Blob([res.bytes as BlobPart], { type: 'application/pdf' }), pages: res.pages });
    } catch (e) {
      if (job.current === id) setError(describeOfficeError(e, locale, file.file.name));
    } finally {
      if (job.current === id) setBusy(false);
    }
  };

  if (!file)
    return (
      <div class="space-y-4">
        <Dropzone
          locale={locale}
          accept={['xlsx', 'xls']}
          toolId={toolId}
          onFiles={(fs) => fs[0] && void open(fs[0])}
          title={L.dropTitle}
          maxFileBytes={OFFICE_MAX_BYTES}
        />
        <p class="hint">{O.privacy}</p>
      </div>
    );

  const legacy = isLegacy(file.kind);
  const toggle = (i: number, on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(i);
      else next.delete(i);
      return next;
    });

  return (
    <div class="space-y-5">
      <OfficeFileBar locale={locale} file={file.file} onChange={reset} disabled={busy} />
      {reading && <ProgressBar label={L.reading} />}

      {wb && (
        <>
          <div class="card space-y-4 p-4 sm:p-5">
            {visible.length > 1 && (
              <div class="space-y-2">
                <Seg
                  label={L.sheets}
                  value={sheetMode}
                  options={[
                    { value: 'all', label: `${L.allSheets} (${visible.length})` },
                    { value: 'pick', label: L.pickSheets },
                  ]}
                  onChange={setSheetMode}
                  disabled={busy}
                />
                {sheetMode === 'pick' && (
                  <div class="flex flex-wrap gap-x-5 gap-y-1">
                    {visible.map((i) => (
                      <label key={i} class="check">
                        <input
                          type="checkbox"
                          checked={picked.has(i)}
                          disabled={busy}
                          onChange={(e) => toggle(i, e.currentTarget.checked)}
                        />
                        <span>{wb.sheets[i]!.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
            {hiddenCount > 0 && <p class="hint">{fmt(L.hiddenSkipped, { count: hiddenCount })}</p>}
            <div class="grid gap-4 sm:grid-cols-2">
              <Seg
                label={L.paper}
                value={o.paper}
                options={[
                  { value: 'a4', label: 'A4' },
                  { value: 'letter', label: 'Letter' },
                ]}
                onChange={(paper) => set({ paper })}
                disabled={busy}
              />
              <Seg
                label={L.orientation}
                value={o.orientation}
                options={(['auto', 'portrait', 'landscape'] as const).map((v) => ({
                  value: v,
                  label: L.orientations[v],
                }))}
                onChange={(orientation) => set({ orientation })}
                disabled={busy}
              />
              <Seg
                label={L.columns}
                value={o.fit}
                options={[
                  { value: 'width', label: L.fitWidth },
                  { value: 'split', label: L.split },
                ]}
                onChange={(fit) => set({ fit })}
                disabled={busy}
              />
              <Seg
                label={L.numStyle}
                value={o.numStyle}
                options={[
                  { value: 'vi', label: '1.234,5' },
                  { value: 'en', label: '1,234.5' },
                ]}
                onChange={(numStyle) => set({ numStyle })}
                disabled={busy}
              />
            </div>
            <div class="flex flex-col gap-1">
              <label class="check">
                <input
                  type="checkbox"
                  checked={o.gridlines}
                  disabled={busy}
                  onChange={(e) => set({ gridlines: e.currentTarget.checked })}
                />
                <span>{L.gridlines}</span>
              </label>
              <label class="check">
                <input
                  type="checkbox"
                  checked={o.repeatHeader}
                  disabled={busy}
                  onChange={(e) => set({ repeatHeader: e.currentTarget.checked })}
                />
                <span>{L.repeatHeader}</span>
              </label>
            </div>
            {sheetMode === 'pick' && !chosen.length && <p class="hint">{L.noneSelected}</p>}
            <button
              type="button"
              class="btn-primary"
              disabled={busy || !chosen.length}
              onClick={() => void convert()}
            >
              <Icon name="pdf" />
              {L.convert}
            </button>
          </div>

          {busy && <ProgressBar value={progress} label={L.building} />}
        </>
      )}

      <ErrorMessage messages={error} />

      {result && (
        <ResultCard
          locale={locale}
          blob={result.blob}
          filename={withExtension(file.file.name, 'pdf')}
          summary={fmt(O.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
          onReset={reset}
        >
          <p class="hint">{L.note}</p>
        </ResultCard>
      )}

      {(legacy || result || (error && !reading)) && (
        <HqMode locale={locale} file={file.file} kind={file.kind} legacy={legacy} onReset={reset} />
      )}

      {wb && (
        <div class="space-y-2">
          <h2 class="text-lg font-semibold">{L.preview}</h2>
          {visible.length > 1 && (
            <div>
              <label class="label" for="x2p-prev">
                {L.previewOf}
              </label>
              <select
                id="x2p-prev"
                class="field w-auto"
                value={previewIdx}
                onChange={(e) => setPreviewIdx(Number(e.currentTarget.value))}
              >
                {visible.map((i) => (
                  <option key={i} value={i}>
                    {wb.sheets[i]!.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Preview wb={wb} index={previewIdx} fmtOpts={fmtOpts} locale={locale} />
        </div>
      )}
      <p class="hint">{O.privacy}</p>
    </div>
  );
}
