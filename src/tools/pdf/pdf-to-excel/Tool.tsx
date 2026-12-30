/**
 * PDF sang Excel: đọc lớp chữ bằng pdf.js (main thread, lần lượt từng trang, nhường UI), dựng bảng theo toạ độ
 * (./logic.ts) và ghi file .xlsx (src/lib/ooxml/xlsx.ts). Chữ chỉ được đọc MỘT lần; đổi tuỳ chọn
 * (mỗi trang một sheet / gộp, chuyển số) thì dựng lại ngay để xem trước. Không có OCR cho PDF scan.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withExtension } from '@/lib/security/filename';
import { formatBytes, formatNumber } from '@/lib/format';
import { fmt } from '@/i18n';
import { yieldToUI } from '@/lib/pdf/pdfjs';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { PdfDrop, Seg } from '@/lib/pdf-kit/ui';
import { useStoredOpts, bool, pick } from '@/lib/pdf-kit/useStoredOpts';
import { buildXlsx, colName, XLSX_MIME } from '@/lib/ooxml/xlsx';
import { buildSheets, parseNumber, toXPiece, type XPage, type XPiece } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF có bảng cần chuyển sang Excel vào đây',
    extracting: 'Đang đọc trang {n}/{total}…',
    mode: 'Cách xếp sheet',
    perPage: 'Mỗi trang một sheet',
    single: 'Gộp vào một sheet',
    numbers: 'Chuyển chữ số thành ô số (tính toán được trong Excel)',
    numbersHint:
      'Mã có số 0 đứng đầu (số điện thoại, CCCD) và dãy số dài từ 10 chữ số trở lên được giữ nguyên dạng chữ.',
    convention: 'Số được đọc theo kiểu {style}.',
    sheetPage: 'Trang {n}',
    sheetAll: 'Dữ liệu',
    preview: 'Xem trước',
    previewSheet: 'Sheet',
    previewMore: 'Hiển thị {rows}/{total} hàng đầu, {cols}/{totalCols} cột.',
    summary: '{sheets} sheet · {rows} hàng · {size}',
    download: 'Tải file .xlsx',
    scanned:
      'File này không có lớp chữ (thường là PDF scan hoặc ảnh chụp), nên không lấy được bảng. FastKit không có tính năng nhận dạng chữ (OCR).',
    partial: 'Không có chữ ở {count} trang: {pages}. Các trang này có thể là ảnh scan và được bỏ qua.',
    note: 'Bảng được dựng lại từ vị trí chữ: hợp với PDF xuất từ Excel, Word hoặc phần mềm (sao kê, báo cáo). Ô gộp, ô nhiều dòng và bảng không kẻ khung rõ có thể bị tách hoặc lệch cột — hãy rà lại trước khi dùng.',
    failed:
      'Không tạo được file Excel (có thể do thiếu bộ nhớ). Hãy thử chọn “Mỗi trang một sheet” hoặc tách nhỏ file PDF.',
  },
  en: {
    dropTitle: 'Drop the PDF with tables to convert to Excel here',
    extracting: 'Reading page {n} of {total}…',
    mode: 'Sheets',
    perPage: 'One sheet per page',
    single: 'All pages in one sheet',
    numbers: 'Convert numbers to numeric cells (usable in formulas)',
    numbersHint:
      'Codes with a leading zero (phone numbers, IDs) and digit strings of 10 or more digits are kept as text.',
    convention: 'Numbers were read in the {style} style.',
    sheetPage: 'Page {n}',
    sheetAll: 'Data',
    preview: 'Preview',
    previewSheet: 'Sheet',
    previewMore: 'Showing the first {rows} of {total} rows, {cols} of {totalCols} columns.',
    summary: '{sheets} sheets · {rows} rows · {size}',
    download: 'Download .xlsx',
    scanned:
      'This file has no text layer (it is usually a scan or a photo), so no table can be extracted. FastKit does not include OCR (text recognition).',
    partial: 'No text on {count} pages: {pages}. They may be scanned images and were skipped.',
    note: 'Tables are rebuilt from text positions: this works best for PDFs exported from Excel, Word or software (statements, reports). Merged cells, multi-line cells and tables without clear spacing may be split or shifted — please review before use.',
    failed:
      'Could not create the Excel file (possibly out of memory). Try “One sheet per page” or split the PDF.',
  },
} as const;

type Mode = 'per-page' | 'single';

interface Opts {
  mode: Mode;
  numbers: boolean;
}

const PREVIEW_ROWS = 20;
const PREVIEW_COLS = 12;
const cell = 'border-line border-b px-2 py-1.5 align-top';

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<Opts>('pdf-to-excel:opts', (v) => ({
    mode: pick(v.mode, ['per-page', 'single'] as const, 'per-page'),
    numbers: bool(v.numbers, true),
  }));
  const [pages, setPages] = useState<XPage[] | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState(0);

  // Đọc chữ mọi trang một lần khi mở file
  useEffect(() => {
    setPages(null);
    setError(null);
    setProgress(0);
    setView(0);
    if (!pdf) return;
    let alive = true;
    (async () => {
      const out: XPage[] = [];
      for (let i = 1; i <= pdf.pages && alive; i++) {
        const page = await pdf.doc.getPage(i);
        try {
          const vp = page.getViewport({ scale: 1 });
          const tc = await page.getTextContent();
          const pieces: XPiece[] = [];
          for (const it of tc.items) {
            if (!('str' in it)) continue;
            const p = toXPiece(it.str, it.transform as number[], it.width, it.height, vp.transform);
            if (p) pieces.push(p);
          }
          out.push({ pieces });
        } finally {
          page.cleanup();
        }
        setProgress(i / pdf.pages);
        if (i % 3 === 0) await yieldToUI();
      }
      if (alive) setPages(out);
    })().catch((e) => alive && setError(describePdfError(e, locale, pdf.file.name)));
    return () => {
      alive = false;
    };
  }, [pdf]);

  const built = useMemo(() => {
    if (!pages || !pdf) return null;
    try {
      const res = buildSheets(pages, {
        mode: o.mode,
        convertNumbers: o.numbers,
        fallback: locale === 'vi' ? 'dot' : 'comma',
        pageName: (n) => fmt(L.sheetPage, { n }),
        singleName: L.sheetAll,
      });
      if (!res.sheets.length) return { res, blob: null, failed: false };
      const bytes = buildXlsx({ sheets: res.sheets, title: pdf.file.name.replace(/\.pdf$/i, '') });
      return { res, blob: new Blob([bytes as BlobPart], { type: XLSX_MIME }), failed: false };
    } catch {
      return { res: null, blob: null, failed: true };
    }
  }, [pages, o.mode, o.numbers, locale]);

  const reset = () => {
    clear();
    setPages(null);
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

  const res = built?.res ?? null;
  const scanned = !!res && !res.sheets.length;
  const grids = res?.grids ?? [];
  const vi = Math.min(view, Math.max(0, grids.length - 1));
  const grid = grids[vi] ?? [];
  const totalCols = Math.max(0, ...grid.map((r) => r.length));
  const shownCols = Math.min(PREVIEW_COLS, totalCols);
  const totalRows = res ? res.sheets.reduce((s, sh) => s + sh.rows.length, 0) : 0;
  const conv = res?.convention === 'dot' ? '1.234.567,89' : '1,234,567.89';

  const body = (
    <>
      {res && res.emptyPages.length > 0 && !scanned && (
        <p class="alert-warning">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>
            {fmt(L.partial, {
              count: res.emptyPages.length,
              pages: res.emptyPages.slice(0, 30).join(', ') + (res.emptyPages.length > 30 ? ', …' : ''),
            })}
          </span>
        </p>
      )}
      <div class="grid gap-4 sm:grid-cols-2">
        <Seg
          label={L.mode}
          value={o.mode}
          options={[
            { value: 'per-page', label: L.perPage },
            { value: 'single', label: L.single },
          ]}
          onChange={(mode) => {
            set({ mode });
            setView(0);
          }}
        />
        <div class="space-y-1">
          <label class="check">
            <input
              type="checkbox"
              checked={o.numbers}
              onChange={(e) => set({ numbers: e.currentTarget.checked })}
            />
            <span>{L.numbers}</span>
          </label>
          <p class="hint">{L.numbersHint}</p>
          {o.numbers && <p class="hint">{fmt(L.convention, { style: conv })}</p>}
        </div>
      </div>

      {grid.length > 0 && (
        <div class="space-y-2">
          <div class="flex flex-wrap items-end justify-between gap-2">
            <h3 class="font-semibold">{L.preview}</h3>
            {grids.length > 1 && (
              <select
                class="field w-auto"
                aria-label={L.previewSheet}
                value={vi}
                onChange={(e) => setView(Number(e.currentTarget.value))}
              >
                {res!.sheets.map((s, i) => (
                  <option key={i} value={i}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div class="border-line overflow-x-auto rounded-lg border">
            <table class="w-full border-collapse text-sm">
              <thead>
                <tr class="bg-surface-2">
                  <th scope="col" class={`${cell} text-muted w-10 text-right`}></th>
                  {Array.from({ length: shownCols }, (_, c) => (
                    <th key={c} scope="col" class={`${cell} text-muted text-center font-semibold`}>
                      {colName(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.slice(0, PREVIEW_ROWS).map((row, r) => (
                  <tr key={r}>
                    <th scope="row" class={`${cell} bg-surface-2 text-muted text-right font-normal`}>
                      {r + 1}
                    </th>
                    {Array.from({ length: shownCols }, (_, c) => {
                      const v = row[c] ?? '';
                      const num = o.numbers && v && res && parseNumber(v, res.convention);
                      return (
                        <td
                          key={c}
                          class={`${cell} max-w-64 truncate ${num ? 'text-right tabular-nums' : ''}`}
                          title={v}
                        >
                          {v}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(grid.length > PREVIEW_ROWS || totalCols > shownCols) && (
            <p class="hint">
              {fmt(L.previewMore, {
                rows: Math.min(PREVIEW_ROWS, grid.length),
                total: formatNumber(grid.length, locale),
                cols: shownCols,
                totalCols,
              })}
            </p>
          )}
        </div>
      )}
      <p class="hint">{L.note}</p>
    </>
  );

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} />
      {!pages && !error && (
        <ProgressBar
          value={progress}
          label={fmt(L.extracting, { n: Math.max(1, Math.round(progress * pdf.pages)), total: pdf.pages })}
        />
      )}
      <ErrorMessage messages={error ?? (built?.failed ? L.failed : null)} />

      {scanned && (
        <div class="alert-warning">
          <Icon name="alert" class="mt-0.5 shrink-0" />
          <p>{L.scanned}</p>
        </div>
      )}

      {res && !scanned && built?.blob && (
        <ResultCard
          locale={locale}
          blob={built.blob}
          filename={withExtension(pdf.file.name, 'xlsx')}
          summary={fmt(L.summary, {
            sheets: res.sheets.length,
            rows: formatNumber(totalRows, locale),
            size: formatBytes(built.blob.size, locale),
          })}
          onReset={reset}
          downloadLabel={L.download}
        >
          {body}
        </ResultCard>
      )}
      <p class="hint">{P.privacy}</p>
    </div>
  );
}
