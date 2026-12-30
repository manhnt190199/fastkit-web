import { downloadBlob } from '@/lib/download';
import { t } from '@/i18n';
import type { Locale } from '@/tools/registry';
import { Icon } from './Icon';

interface Props {
  blob: Blob | null | undefined;
  filename: string;
  locale: Locale;
  label?: string;
  variant?: 'primary' | 'secondary';
  class?: string;
}

export function DownloadButton({ blob, filename, locale, label, variant = 'primary', class: cls = '' }: Props) {
  return (
    <button
      type="button"
      class={`${variant === 'primary' ? 'btn-primary' : 'btn-secondary'} ${cls}`}
      disabled={!blob}
      onClick={() => blob && downloadBlob(blob, filename)}
    >
      <Icon name="download" />
      {label ?? t(locale).ui.download}
    </button>
  );
}
