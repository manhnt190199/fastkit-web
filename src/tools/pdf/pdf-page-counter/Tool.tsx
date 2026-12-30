/**
 * Đếm số trang nhiều file PDF cùng lúc: số trang từng file, tổng, khổ giấy (nhận diện A4/A3/Letter… có dung sai).
 * Sao chép bảng (dán vào Excel) hoặc tải CSV. Đọc bằng pdf.js (luồng riêng của pdf.js), không sửa file.
 */
import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ProgressBar } from '@/ui/ProgressBar';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { downloadText } from '@/lib/download';
import { formatBytes, formatNumber } from '@/lib/format';
import { fmt } from '@/i18n';
import { closePdf, openPdfjs, yieldToUI } from '@/lib/pdf/pdfjs';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { formatTally, mergeTallies, pageSizeLabel, tally, toCsv, toTsv } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả một hoặc nhiều file PDF cần đếm trang',
    more: 'Thêm file',
    clear: 'Xoá danh sách',
    counting: 'Đang đếm “{name}”…',
    landscape: 'ngang',
    file: 'Tên file',
    size: 'Dung lượng',
    pages: 'Số trang',
    paper: 'Khổ giấy',
    total: 'Tổng cộng',
    summary: '{files} file · {pages} trang',
    byPaper: 'Theo khổ giấy: {list}',
    copy: 'Sao chép bảng',
    csv: 'Tải CSV',
    csvName: 'dem-so-trang.csv',
    copyHint: 'Bảng sao chép dán thẳng vào Excel hoặc Google Sheets được.',
    error: 'Lỗi',
    sizeNote: 'Khổ giấy được nhận diện theo kích thước trang (sai lệch tối đa 3 mm); trang có kích thước lạ hiển thị theo mm.',
  },
  en: {
    dropTitle: 'Drop one or more PDFs to count pages',
    more: 'Add files',
    clear: 'Clear list',
    counting: 'Counting “{name}”…',
    landscape: 'landscape',
    file: 'File name',
    size: 'File size',
    pages: 'Pages',
    paper: 'Paper sizes',
    total: 'Total',
    summary: '{files} files · {pages} pages',
    byPaper: 'By paper size: {list}',
    copy: 'Copy table',
    csv: 'Download CSV',
    csvName: 'pdf-page-count.csv',
    copyHint: 'The copied table pastes straight into Excel or Google Sheets.',
    error: 'Error',
    sizeNote: 'Paper sizes are detected from page dimensions (within 3 mm); unusual sizes are shown in mm.',
  },
} as const;

interface Row {
  id: number;
  name: string;
  bytes: number;
  pages: number;
  sizes: [string, number][];
  error?: string;
}

let nextId = 1;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const add = async (files: CheckedFile[]) => {
    for (const f of files) {
      setBusy(f.file.name);
      setProgress(0);
      const row: Row = { id: nextId++, name: f.file.name, bytes: f.file.size, pages: 0, sizes: [] };
      try {
        const doc = await openPdfjs(await f.file.arrayBuffer(), 100_000);
        try {
          const labels: string[] = [];
          for (let i = 1; i <= doc.numPages; i++) {
            const page = await doc.getPage(i);
            const vp = page.getViewport({ scale: 1 });
            labels.push(pageSizeLabel(vp.width, vp.height, L.landscape));
            page.cleanup();
            if (i % 25 === 0) {
              setProgress(i / doc.numPages);
              await yieldToUI();
            }
          }
          row.pages = doc.numPages;
          row.sizes = tally(labels);
        } finally {
          void closePdf(doc);
        }
      } catch (e) {
        row.error = describePdfError(e, locale, f.file.name);
      }
      setRows((r) => [...r, row]);
    }
    setBusy(null);
  };

  const ok = rows.filter((r) => !r.error);
  const totalPages = ok.reduce((s, r) => s + r.pages, 0);
  const totalSizes = mergeTallies(ok.map((r) => r.sizes));
  const table: (string | number)[][] = [
    [L.file, L.pages, L.paper, L.size],
    ...rows.map((r) => [r.name, r.error ? L.error : r.pages, r.error ?? formatTally(r.sizes), formatBytes(r.bytes, locale)]),
    [L.total, totalPages, formatTally(totalSizes), ''],
  ];

  if (!rows.length && !busy) {
    return (
      <div class="space-y-4">
        <Dropzone locale={locale} accept={['pdf']} toolId={toolId} multiple onFiles={add} title={L.dropTitle} />
        <p class="hint">{P.privacy}</p>
      </div>
    );
  }

  return (
    <div class="space-y-5">
      {rows.length > 0 && (
        <div class="card p-4" aria-live="polite">
          <p class="text-2xl font-extrabold">{fmt(L.summary, { files: rows.length, pages: formatNumber(totalPages, locale) })}</p>
          {totalSizes.length > 0 && <p class="text-muted mt-1 text-sm">{fmt(L.byPaper, { list: formatTally(totalSizes) })}</p>}
        </div>
      )}

      {rows.length > 0 && (
        <div class="overflow-x-auto">
          <table class="w-full min-w-[32rem] border-collapse text-sm">
            <thead>
              <tr class="border-line border-b text-left">
                <th class="px-2 py-2">{L.file}</th>
                <th class="px-2 py-2 text-right">{L.pages}</th>
                <th class="px-2 py-2">{L.paper}</th>
                <th class="px-2 py-2 text-right">{L.size}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} class="border-line border-b align-top">
                  <td class="max-w-[16rem] px-2 py-2 break-all">{r.name}</td>
                  <td class="px-2 py-2 text-right font-semibold">{r.error ? '—' : formatNumber(r.pages, locale)}</td>
                  <td class={`px-2 py-2 ${r.error ? 'text-error' : ''}`}>{r.error ?? formatTally(r.sizes)}</td>
                  <td class="text-muted px-2 py-2 text-right whitespace-nowrap">{formatBytes(r.bytes, locale)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr class="font-bold">
                <td class="px-2 py-2">{L.total}</td>
                <td class="px-2 py-2 text-right">{formatNumber(totalPages, locale)}</td>
                <td class="px-2 py-2">{formatTally(totalSizes)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {busy && <ProgressBar value={progress} label={fmt(L.counting, { name: busy })} />}

      <div class="flex flex-wrap gap-2">
        <CopyButton text={toTsv(table)} locale={locale} class="btn-primary" label={L.copy} />
        <button
          type="button"
          class="btn-secondary"
          disabled={!rows.length}
          onClick={() => downloadText(`\uFEFF${toCsv(table)}`, L.csvName, 'text/csv;charset=utf-8')}
        >
          <Icon name="download" />
          {L.csv}
        </button>
        <button type="button" class="btn-ghost" onClick={() => setRows([])} disabled={!!busy}>
          <Icon name="trash" />
          {L.clear}
        </button>
      </div>
      <p class="hint">{L.copyHint}</p>
      <Dropzone locale={locale} accept={['pdf']} toolId={toolId} multiple onFiles={add} compact title={L.more} disabled={!!busy} />
      <p class="hint">{L.sizeNote}</p>
      <p class="hint">{P.privacy}</p>
    </div>
  );
}
