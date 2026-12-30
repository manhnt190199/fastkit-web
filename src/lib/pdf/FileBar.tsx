/** Thanh thông tin file PDF đang mở: tên, dung lượng, số trang + nút chọn file khác. */
import type { Locale } from '@/tools/registry';
import { formatBytes } from '@/lib/format';
import { t, fmt } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { PDF_T } from './strings';

interface Props {
  locale: Locale;
  file: File;
  pages: number;
  onChange: () => void;
  disabled?: boolean;
}

export function FileBar({ locale, file, pages, onChange, disabled }: Props) {
  return (
    <div class="card flex items-center gap-3 p-3">
      <span class="tone-pdf flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
        <Icon name="file" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold" title={file.name}>
          {file.name}
        </p>
        <p class="text-muted text-sm">
          {formatBytes(file.size, locale)} · {fmt(t(locale).ui.pages, { count: pages })}
        </p>
      </div>
      <button type="button" class="btn-ghost btn-sm shrink-0" onClick={onChange} disabled={disabled}>
        {PDF_T[locale].changeFile}
      </button>
    </div>
  );
}
