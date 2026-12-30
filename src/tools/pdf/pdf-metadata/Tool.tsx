/**
 * Xem và sửa thông tin tài liệu PDF (Info dictionary): tiêu đề, tác giả, chủ đề, từ khoá, phần mềm tạo,
 * phần mềm xuất PDF, ngày tạo, ngày sửa; hoặc xoá sạch toàn bộ (kể cả XMP). Đọc/ghi bằng pdf-lib trong Web Worker.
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
import { PdfDrop, useJob } from '@/lib/pdf-kit/ui';
import type { PdfMeta } from '@/lib/pdf-kit/tasks';
import { isoToLocalInput, localInputToIso, normalizeKeywords } from './logic';
import { DateField } from '@/ui/DateField';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần xem/sửa thông tin vào đây',
    reading: 'Đang đọc thông tin…',
    fields: {
      title: 'Tiêu đề',
      author: 'Tác giả',
      subject: 'Chủ đề',
      keywords: 'Từ khoá (cách nhau bằng dấu phẩy)',
      creator: 'Phần mềm tạo tài liệu',
      producer: 'Phần mềm xuất PDF',
      created: 'Ngày tạo',
      modified: 'Ngày sửa đổi',
    },
    empty: '(trống)',
    clearField: 'Xoá trường {name}',
    now: 'Đặt ngày sửa đổi là bây giờ',
    mode: 'Bạn muốn',
    modes: { edit: 'Sửa thông tin', strip: 'Xoá toàn bộ thông tin' },
    stripText:
      'Xoá tiêu đề, tác giả, chủ đề, từ khoá, tên phần mềm, ngày tạo/sửa và khối XMP metadata. Nội dung các trang giữ nguyên.',
    xmp: 'File có khối XMP metadata. Khi lưu, khối này được gỡ để các phần mềm đọc PDF hiển thị đúng thông tin mới.',
    unchanged: 'Chưa có thay đổi nào.',
    run: 'Lưu thông tin',
    runStrip: 'Xoá thông tin và lưu',
    running: 'Đang lưu…',
    summary: 'Đã lưu · {pages} trang · {size}',
    summaryStrip: 'Đã xoá thông tin tài liệu · {pages} trang · {size}',
    suffix: '-thong-tin',
    suffixStrip: '-da-xoa-thong-tin',
    note: 'Lưu ý: nội dung trang (chữ, ảnh) có thể vẫn chứa thông tin cá nhân; công cụ chỉ thay đổi phần thông tin tài liệu.',
  },
  en: {
    dropTitle: 'Drop the PDF to view or edit its properties here',
    reading: 'Reading properties…',
    fields: {
      title: 'Title',
      author: 'Author',
      subject: 'Subject',
      keywords: 'Keywords (comma separated)',
      creator: 'Creator application',
      producer: 'PDF producer',
      created: 'Created',
      modified: 'Modified',
    },
    empty: '(empty)',
    clearField: 'Clear {name}',
    now: 'Set modified date to now',
    mode: 'You want to',
    modes: { edit: 'Edit properties', strip: 'Remove all metadata' },
    stripText:
      'Removes title, author, subject, keywords, application names, created/modified dates and the XMP metadata block. Page content is unchanged.',
    xmp: 'This file has an XMP metadata block. It is removed when saving so PDF readers show the new values.',
    unchanged: 'Nothing has changed yet.',
    run: 'Save properties',
    runStrip: 'Remove metadata and save',
    running: 'Saving…',
    summary: 'Saved · {pages} pages · {size}',
    summaryStrip: 'Metadata removed · {pages} pages · {size}',
    suffix: '-properties',
    suffixStrip: '-no-metadata',
    note: 'Note: the page content itself (text, images) may still contain personal information; this tool only changes document properties.',
  },
} as const;

const TEXT_FIELDS = ['title', 'author', 'subject', 'keywords', 'creator', 'producer'] as const;
const EMPTY: PdfMeta = {
  title: '',
  author: '',
  subject: '',
  keywords: '',
  creator: '',
  producer: '',
  created: '',
  modified: '',
};

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [orig, setOrig] = useState<(PdfMeta & { xmp: boolean }) | null>(null);
  const [meta, setMeta] = useState<PdfMeta>(EMPTY);
  // Ngày giữ ở dạng ô nhập (giờ địa phương) để người dùng sửa thoải mái
  const [dates, setDates] = useState({ created: '', modified: '' });
  const [strip, setStrip] = useState(false);
  const reader = useJob(locale);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number; strip: boolean } | null>(
    null,
  );

  useEffect(() => {
    setOrig(null);
    setStrip(false);
    if (!pdf) return;
    void reader
      .run(() => {
        const buf = pdf.buffer.slice(0);
        return runKitTask({ op: 'metaRead', file: buf }, [buf]);
      }, pdf.file.name)
      .then((r) => {
        if (!r?.meta) return;
        setOrig(r.meta);
        const { xmp: _x, ...m } = r.meta;
        setMeta(m);
        setDates({ created: isoToLocalInput(m.created), modified: isoToLocalInput(m.modified) });
      });
  }, [pdf]);

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const next: PdfMeta = {
    ...meta,
    keywords: normalizeKeywords(meta.keywords),
    created: dates.created ? localInputToIso(dates.created) || meta.created : '',
    modified: dates.modified ? localInputToIso(dates.modified) || meta.modified : '',
  };
  const changed =
    !!orig &&
    (TEXT_FIELDS.some(
      (k) => next[k].trim() !== (k === 'keywords' ? normalizeKeywords(orig[k]) : orig[k].trim()),
    ) ||
      isoToLocalInput(next.created) !== isoToLocalInput(orig.created) ||
      isoToLocalInput(next.modified) !== isoToLocalInput(orig.modified));

  const run = async () => {
    if (!pdf || (!strip && !changed)) return;
    const res = await job.run(async (onProgress) => {
      const buf = pdf.buffer.slice(0);
      return runKitTask({ op: 'metaWrite', file: buf, meta: next, strip }, [buf], { onProgress });
    }, pdf.file.name);
    if (res)
      setResult({
        blob: pdfBlob(res.pdfs[0]!),
        name: withSuffix(pdf.file.name, strip ? L.suffixStrip : L.suffix, 'pdf'),
        pages: res.pages,
        strip,
      });
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(result.strip ? L.summaryStrip : L.summary, {
          pages: result.pages,
          size: formatBytes(result.blob.size, locale),
        })}
        onReset={reset}
      />
    );
  }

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

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />
      {reader.busy && <ProgressBar label={L.reading} />}
      <ErrorMessage messages={reader.error} />

      {orig && (
        <>
          <div class="seg" role="group" aria-label={L.mode}>
            {(['edit', 'strip'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={strip === (m === 'strip')}
                onClick={() => setStrip(m === 'strip')}
              >
                {L.modes[m]}
              </button>
            ))}
          </div>

          {strip ? (
            <p class="alert-warning">
              <Icon name="alert" class="mt-0.5 shrink-0" />
              <span>{L.stripText}</span>
            </p>
          ) : (
            <div class="grid gap-4 sm:grid-cols-2">
              {TEXT_FIELDS.map((k) => (
                <div key={k} class={k === 'title' || k === 'keywords' ? 'sm:col-span-2' : ''}>
                  <label class="label" for={`pm-${k}`}>
                    {L.fields[k]}
                  </label>
                  <div class="flex gap-1">
                    <input
                      id={`pm-${k}`}
                      class="field"
                      type="text"
                      maxLength={1000}
                      placeholder={L.empty}
                      value={meta[k]}
                      onInput={(e) => setMeta({ ...meta, [k]: e.currentTarget.value })}
                    />
                    <button
                      type="button"
                      class="btn-icon"
                      aria-label={fmt(L.clearField, { name: L.fields[k] })}
                      onClick={() => setMeta({ ...meta, [k]: '' })}
                      disabled={!meta[k]}
                    >
                      <Icon name="x" />
                    </button>
                  </div>
                </div>
              ))}
              {(['created', 'modified'] as const).map((k) => (
                <div key={k}>
                  <label class="label" for={`pm-${k}`}>
                    {L.fields[k]}
                  </label>
                  <div class="flex gap-1">
                    <DateField
                      id={`pm-${k}`}
                      time="minute"
                      locale={locale}
                      value={dates[k]}
                      onValue={(v) => setDates({ ...dates, [k]: v })}
                    />
                    <button
                      type="button"
                      class="btn-icon"
                      aria-label={fmt(L.clearField, { name: L.fields[k] })}
                      onClick={() => setDates({ ...dates, [k]: '' })}
                      disabled={!dates[k]}
                    >
                      <Icon name="x" />
                    </button>
                  </div>
                  {k === 'modified' && (
                    <button
                      type="button"
                      class="btn-ghost btn-sm mt-1"
                      onClick={() =>
                        setDates({ ...dates, modified: isoToLocalInput(new Date().toISOString()) })
                      }
                    >
                      <Icon name="clock" size={16} />
                      {L.now}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {!strip && orig.xmp && <p class="hint">{L.xmp}</p>}

          <div class="space-y-3" aria-live="polite">
            {!strip && !changed && <p class="hint">{L.unchanged}</p>}
            <button
              type="button"
              class="btn-primary w-full sm:w-auto"
              disabled={job.busy || (!strip && !changed)}
              onClick={run}
            >
              <Icon name={strip ? 'trash' : 'download'} />
              {job.busy ? L.running : strip ? L.runStrip : L.run}
            </button>
            {job.busy && <ProgressBar value={job.progress} label={L.running} />}
            <ErrorMessage messages={job.error} />
            <p class="hint">{L.note}</p>
            <p class="hint">{P.privacy}</p>
          </div>
        </>
      )}
    </div>
  );
}
