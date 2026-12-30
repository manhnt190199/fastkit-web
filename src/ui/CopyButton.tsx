import { useState } from 'preact/hooks';
import { copyText } from '@/lib/clipboard';
import { t } from '@/i18n';
import type { Locale } from '@/tools/registry';
import { Icon } from './Icon';

export function CopyButton({
  text,
  locale,
  class: cls = 'btn-secondary',
  label,
}: {
  text: string;
  locale: Locale;
  class?: string;
  label?: string;
}) {
  const ui = t(locale).ui;
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const onClick = async () => {
    const ok = await copyText(text);
    setState(ok ? 'ok' : 'fail');
    setTimeout(() => setState('idle'), 2000);
  };
  return (
    <>
      <button type="button" class={cls} onClick={onClick} disabled={!text}>
        <Icon name={state === 'ok' ? 'check' : 'copy'} />
        {state === 'ok' ? ui.copied : (label ?? ui.copy)}
      </button>
      <span class="sr-only" aria-live="polite">
        {state === 'ok' ? ui.copied : state === 'fail' ? ui.copyFailed : ''}
      </span>
      {state === 'fail' && <span class="text-error text-sm">{ui.copyFailed}</span>}
    </>
  );
}
