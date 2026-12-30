/** Khối kết quả dùng chung: thông báo thành công, thông tin file, nút Tải về và Làm lại. */
import type { ComponentChildren } from 'preact';
import type { Locale } from '@/tools/registry';
import { DownloadButton } from '@/ui/DownloadButton';
import { Icon } from '@/ui/Icon';
import { t } from '@/i18n';

interface Props {
  locale: Locale;
  blob: Blob | null;
  filename: string;
  /** Dòng mô tả kết quả (số trang, dung lượng…). */
  summary: ComponentChildren;
  onReset: () => void;
  downloadLabel?: string;
  children?: ComponentChildren;
}

export function ResultCard({ locale, blob, filename, summary, onReset, downloadLabel, children }: Props) {
  const ui = t(locale).ui;
  return (
    <div class="card space-y-4 p-4 sm:p-5" aria-live="polite">
      <div class="alert-success">
        <Icon name="check" class="mt-0.5 shrink-0" />
        <div class="min-w-0">
          <p class="font-semibold">{ui.done}</p>
          <p class="break-words">{summary}</p>
        </div>
      </div>
      {children}
      <div class="flex flex-wrap gap-2">
        {blob && <DownloadButton blob={blob} filename={filename} locale={locale} label={downloadLabel} />}
        <button type="button" class="btn-secondary" onClick={onReset}>
          <Icon name="refresh" />
          {ui.reset}
        </button>
      </div>
    </div>
  );
}
