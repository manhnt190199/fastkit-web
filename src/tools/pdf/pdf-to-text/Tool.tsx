/**
 * PDF sang văn bản: lấy lớp chữ bằng pdf.js (main thread, lần lượt từng trang, nhường UI), ghép dòng theo
 * toạ độ y (./logic.ts). Xem tất cả hoặc từng trang, sao chép, tải .txt. Nhận biết PDF scan (không có lớp chữ)
 * và giải thích rằng công cụ không có OCR.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { withExtension } from '@/lib/security/filename';
import { downloadText } from '@/lib/download';
import { formatNumber } from '@/lib/format';
import { fmt } from '@/i18n';
import { yieldToUI } from '@/lib/pdf/pdfjs';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { PdfDrop } from '@/lib/pdf-kit/ui';
import { useStoredOpts, bool } from '@/lib/pdf-kit/useStoredOpts';
import { joinPages, piecesToText, visibleChars, type TextPiece } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần lấy chữ vào đây',
    extracting: 'Đang lấy chữ trang {n}/{total}…',
    view: 'Hiển thị',
    all: 'Tất cả trang',
    pageN: 'Trang {n}',
    separators: 'Thêm dòng “--- Trang n ---” giữa các trang',
    sep: '--- Trang {n} ---',
    result: 'Văn bản',
    stats: '{chars} ký tự · {lines} dòng',
    download: 'Tải file .txt',
    scanned:
      'File này không có lớp chữ (thường là PDF scan hoặc chụp ảnh), nên không lấy được chữ. FastKit không có tính năng nhận dạng chữ (OCR) — bạn cần một phần mềm OCR để chuyển ảnh thành chữ.',
    partial: 'Không tìm thấy chữ ở {count} trang: {pages}. Các trang này có thể là ảnh scan (công cụ không có OCR).',
    emptyPage: '(Trang này không có chữ)',
    note: 'Chữ được lấy theo thứ tự lưu trong file; bảng biểu và văn bản nhiều cột có thể bị xếp lại khác bản gốc.',
  },
  en: {
    dropTitle: 'Drop the PDF to extract text from here',
    extracting: 'Extracting text from page {n} of {total}…',
    view: 'Show',
    all: 'All pages',
    pageN: 'Page {n}',
    separators: 'Add “--- Page n ---” lines between pages',
    sep: '--- Page {n} ---',
    result: 'Text',
    stats: '{chars} characters · {lines} lines',
    download: 'Download .txt',
    scanned:
      'This file has no text layer (it is usually a scan or a photo), so there is no text to extract. FastKit does not include OCR (text recognition) — you need OCR software to turn images into text.',
    partial: 'No text found on {count} pages: {pages}. They may be scanned images (OCR is not included).',
    emptyPage: '(No text on this page)',
    note: 'Text follows the order stored in the file; tables and multi-column layouts may come out in a different order.',
  },
} as const;

interface Opts {
  separators: boolean;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<Opts>('pdf-to-text:opts', (v) => ({ separators: bool(v.separators, true) }));
  const [pages, setPages] = useState<string[] | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState(-1);

  useEffect(() => {
    setPages(null);
    setView(-1);
    setError(null);
    if (!pdf) return;
    let alive = true;
    (async () => {
      const out: string[] = [];
      for (let i = 1; i <= pdf.pages && alive; i++) {
        const page = await pdf.doc.getPage(i);
        try {
          const tc = await page.getTextContent();
          const pieces: TextPiece[] = [];
          for (const it of tc.items) {
            if (!('str' in it)) continue;
            const tr = it.transform as number[];
            pieces.push({ str: it.str, x: tr[4]!, y: tr[5]!, w: it.width, h: it.height || Math.hypot(tr[2]!, tr[3]!), eol: it.hasEOL });
          }
          out.push(piecesToText(pieces));
        } finally {
          page.cleanup();
        }
        setProgress(i / pdf.pages);
        if (i % 5 === 0) await yieldToUI();
      }
      if (alive) setPages(out);
    })().catch((e) => alive && setError(describePdfError(e, locale, pdf.file.name)));
    return () => {
      alive = false;
    };
  }, [pdf]);

  const empty = useMemo(() => (pages ? pages.map((p, i) => (visibleChars(p) === 0 ? i + 1 : 0)).filter(Boolean) : []), [pages]);
  const text = useMemo(() => {
    if (!pages) return '';
    if (view >= 0) return pages[view] ?? '';
    return joinPages(pages, o.separators ? (n) => fmt(L.sep, { n }) : null);
  }, [pages, view, o.separators, locale]);

  const reset = () => {
    clear();
    setPages(null);
  };

  if (!pdf) return <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />;

  const scanned = pages && empty.length === pages.length;
  const lines = text ? text.split('\n').length : 0;
  const shownEmpty = empty.slice(0, 20).join(', ') + (empty.length > 20 ? '…' : '');

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} />
      {!pages && !error && <ProgressBar value={progress} label={fmt(L.extracting, { n: Math.max(1, Math.round(progress * pdf.pages)), total: pdf.pages })} />}
      <ErrorMessage messages={error} />

      {scanned && (
        <div class="alert-warning">
          <Icon name="alert" class="mt-0.5 shrink-0" />
          <p>{L.scanned}</p>
        </div>
      )}

      {pages && !scanned && (
        <>
          {empty.length > 0 && (
            <p class="alert-warning">
              <Icon name="info" class="mt-0.5 shrink-0" />
              <span>{fmt(L.partial, { count: empty.length, pages: shownEmpty })}</span>
            </p>
          )}
          <div class="flex flex-wrap items-end gap-4">
            <div>
              <label class="label" for="pt-view">
                {L.view}
              </label>
              <select id="pt-view" class="field w-auto" value={view} onChange={(e) => setView(Number(e.currentTarget.value))}>
                <option value={-1}>{L.all}</option>
                {pages.map((_, i) => (
                  <option key={i} value={i}>
                    {fmt(L.pageN, { n: i + 1 })}
                  </option>
                ))}
              </select>
            </div>
            {view < 0 && (
              <label class="check">
                <input type="checkbox" checked={o.separators} onChange={(e) => set({ separators: e.currentTarget.checked })} />
                <span>{L.separators}</span>
              </label>
            )}
          </div>
          <div class="space-y-2">
            <label class="label" for="pt-out">
              {L.result}
            </label>
            <textarea id="pt-out" class="field min-h-80" readOnly value={text || (view >= 0 ? L.emptyPage : '')} spellcheck={false} />
            <p class="hint">
              {fmt(L.stats, { chars: formatNumber(text.length, locale), lines: formatNumber(lines, locale) })}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <CopyButton text={text} locale={locale} class="btn-primary" />
            <button
              type="button"
              class="btn-secondary"
              disabled={!text}
              onClick={() =>
                downloadText(text, withExtension(view >= 0 ? `${pdf.file.name.replace(/\.pdf$/i, '')}-${view + 1}.pdf` : pdf.file.name, 'txt'))
              }
            >
              <Icon name="download" />
              {L.download}
            </button>
          </div>
          <p class="hint">{L.note}</p>
        </>
      )}
      <p class="hint">{P.privacy}</p>
    </div>
  );
}
