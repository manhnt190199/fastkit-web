/**
 * Khung dùng chung cho Word/PowerPoint sang PDF: chọn file → chế độ nhanh chạy tự động (file OOXML) →
 * ResultCard (tải về, số trang) → bên dưới là đề nghị chế độ chất lượng cao (LibreOffice).
 * File định dạng cũ (.doc/.ppt) không chạy chế độ nhanh mà đưa thẳng sang chế độ chất lượng cao.
 * Excel có thêm bước tuỳ chọn nên dùng các mảnh ghép riêng (OfficeFileBar, HqMode).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { FileKind, Locale } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { PDF_T } from '@/lib/pdf/strings';
import { withExtension } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { HqMode } from './HqMode';
import { describeOfficeError, isLegacy, OFFICE_T } from './strings';

/** Giới hạn dung lượng file Office (dựng trong trình duyệt tốn RAM gấp nhiều lần dung lượng file). */
export const OFFICE_MAX_BYTES = 50 * 1024 * 1024;

export interface LightResult {
  bytes: Uint8Array;
  pages: number;
}

/**
 * Kết quả trung gian (PDF) giao cho `renderResult` khi công cụ không xuất PDF mà xuất định dạng khác
 * (VD Word/PowerPoint sang ảnh). `mode`: chế độ nhanh hay chất lượng cao (LibreOffice).
 */
export interface OfficePdfResult {
  blob: Blob;
  pages: number | null;
  mode: 'light' | 'hq';
  file: File;
  onReset: () => void;
}

export type RenderOfficeResult = (r: OfficePdfResult) => ComponentChildren;

/** Hàm chuyển đổi chế độ nhanh: báo tiến độ (0..1 hoặc undefined) kèm nhãn. */
export type LightConverter = (
  file: File,
  report: (value: number | undefined, label: string) => void,
) => Promise<LightResult>;

export function OfficeFileBar({
  locale,
  file,
  onChange,
  disabled,
}: {
  locale: Locale;
  file: File;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <div class="card flex items-center gap-3 p-3">
      <span class="tone-pdf flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
        <Icon name="file" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold" title={file.name}>
          {file.name}
        </p>
        <p class="text-muted text-sm">{formatBytes(file.size, locale)}</p>
      </div>
      <button type="button" class="btn-ghost btn-sm shrink-0" onClick={onChange} disabled={disabled}>
        {PDF_T[locale].changeFile}
      </button>
    </div>
  );
}

interface Props {
  toolId: string;
  locale: Locale;
  accept: FileKind[];
  dropTitle: string;
  convert: LightConverter;
  /** Ghi chú về chế độ nhanh (hiện dưới kết quả). */
  note: ComponentChildren;
  /** Thay khối kết quả PDF mặc định (cả chế độ nhanh lẫn chất lượng cao), VD để xuất ảnh từ PDF trung gian. */
  renderResult?: RenderOfficeResult;
  /** Ghi chú thêm dưới khung thả file. */
  dropHint?: ComponentChildren;
}

export function OfficeTool({ toolId, locale, accept, dropTitle, convert, note, renderResult, dropHint }: Props) {
  const L = OFFICE_T[locale];
  const [file, setFile] = useState<CheckedFile | null>(null);
  const [progress, setProgress] = useState<{ value: number | undefined; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; pages: number } | null>(null);
  const job = useRef(0);
  useEffect(
    () => () => {
      job.current++;
    },
    [],
  );

  const start = async (f: CheckedFile) => {
    const id = ++job.current;
    setFile(f);
    setResult(null);
    setError(null);
    setProgress(null);
    if (isLegacy(f.kind)) return;
    setProgress({ value: 0, label: L.converting });
    try {
      const res = await convert(f.file, (value, label) => {
        if (job.current === id) setProgress({ value, label });
      });
      if (job.current !== id) return;
      setResult({ blob: new Blob([res.bytes as BlobPart], { type: 'application/pdf' }), pages: res.pages });
    } catch (e) {
      if (job.current === id) setError(describeOfficeError(e, locale, f.file.name));
    } finally {
      if (job.current === id) setProgress(null);
    }
  };

  const reset = () => {
    job.current++;
    setFile(null);
    setResult(null);
    setError(null);
    setProgress(null);
  };

  if (!file)
    return (
      <div class="space-y-4">
        <Dropzone
          locale={locale}
          accept={accept}
          toolId={toolId}
          onFiles={(fs) => fs[0] && void start(fs[0])}
          title={dropTitle}
          maxFileBytes={OFFICE_MAX_BYTES}
        />
        {dropHint}
        <p class="hint">{L.privacy}</p>
      </div>
    );

  const legacy = isLegacy(file.kind);
  return (
    <div class="space-y-5">
      <OfficeFileBar locale={locale} file={file.file} onChange={reset} disabled={!!progress} />
      {progress && <ProgressBar value={progress.value} label={progress.label} />}
      <ErrorMessage messages={error} />
      {result && renderResult && (
        <>
          {renderResult({ blob: result.blob, pages: result.pages, mode: 'light', file: file.file, onReset: reset })}
          <p class="hint">{note}</p>
        </>
      )}
      {result && !renderResult && (
        <ResultCard
          locale={locale}
          blob={result.blob}
          filename={withExtension(file.file.name, 'pdf')}
          summary={fmt(L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
          onReset={reset}
        >
          <p class="hint">{note}</p>
        </ResultCard>
      )}
      {(legacy || result || error) && (
        <HqMode
          locale={locale}
          file={file.file}
          kind={file.kind}
          legacy={legacy}
          onReset={reset}
          renderResult={renderResult}
        />
      )}
      <p class="hint">{L.privacy}</p>
    </div>
  );
}
