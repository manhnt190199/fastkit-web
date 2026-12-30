/**
 * Danh sách nhiều file kết quả: tải từng file hoặc tải tất cả dạng .zip (zip được tạo khi bấm,
 * không giữ thêm một bản sao trong bộ nhớ trước khi cần).
 */
import { useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import { formatBytes } from '@/lib/format';
import { downloadBlob } from '@/lib/download';
import { makeZip } from '@/lib/zip';
import { t } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { describePdfError } from './strings';

export interface OutFile {
  name: string;
  blob: Blob;
  /** Object URL ảnh xem trước (nếu là ảnh); component cha chịu trách nhiệm revoke. */
  preview?: string;
}

interface Props {
  locale: Locale;
  files: OutFile[];
  zipName: string;
  /** Số file hiển thị tối đa trong danh sách (vẫn tải được tất cả qua zip). */
  maxShown?: number;
  moreLabel?: (hidden: number) => string;
}

export function ZipButton({ locale, files, zipName }: { locale: Locale; files: OutFile[]; zipName: string }) {
  const ui = t(locale).ui;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        class="btn-primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            downloadBlob(await makeZip(files), zipName);
          } catch (e) {
            setError(describePdfError(e, locale));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Icon name="download" />
        {busy ? ui.processing : ui.downloadAll}
      </button>
      <ErrorMessage messages={error} />
    </>
  );
}

export function ResultFiles({ locale, files, maxShown = 30, moreLabel }: Omit<Props, 'zipName'>) {
  const ui = t(locale).ui;
  const shown = files.slice(0, maxShown);
  const hidden = files.length - shown.length;
  return (
    <div class="space-y-2">
      <ul class={shown.some((f) => f.preview) ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4' : 'space-y-2'}>
        {shown.map((f) =>
          f.preview ? (
            <li key={f.name} class="card flex flex-col gap-2 p-2">
              <div class="bg-surface-2 flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg">
                <img src={f.preview} alt={f.name} loading="lazy" decoding="async" class="max-h-full max-w-full object-contain" />
              </div>
              <p class="truncate text-sm font-semibold" title={f.name}>
                {f.name}
              </p>
              <p class="text-muted text-xs">{formatBytes(f.blob.size, locale)}</p>
              <button type="button" class="btn-secondary btn-sm w-full" onClick={() => downloadBlob(f.blob, f.name)}>
                <Icon name="download" size={16} />
                {ui.download}
              </button>
            </li>
          ) : (
            <li key={f.name} class="card flex items-center gap-3 p-2 pl-3">
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold" title={f.name}>
                  {f.name}
                </p>
                <p class="text-muted text-xs">{formatBytes(f.blob.size, locale)}</p>
              </div>
              <button
                type="button"
                class="btn-icon"
                onClick={() => downloadBlob(f.blob, f.name)}
                aria-label={`${ui.download}: ${f.name}`}
              >
                <Icon name="download" />
              </button>
            </li>
          ),
        )}
      </ul>
      {hidden > 0 && moreLabel && <p class="hint">{moreLabel(hidden)}</p>}
    </div>
  );
}
