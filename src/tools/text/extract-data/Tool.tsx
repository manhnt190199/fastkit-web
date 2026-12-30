import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { downloadText } from '@/lib/download';
import { formatNumber } from '@/lib/format';
import { useLive } from '@/lib/text/live';
import { ManualBar, TextInput } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { extractAll, KINDS, type Kind } from './logic';

const T = {
  vi: {
    input: 'Văn bản cần lọc',
    placeholder: 'Dán nội dung có email, số điện thoại, đường link… vào đây',
    dedupe: 'Bỏ kết quả trùng',
    normalizePhones: 'Chuẩn hoá số điện thoại về dạng 09xxxxxxxx',
    show: 'Hiện các mục',
    names: {
      emails: 'Email',
      phones: 'Số điện thoại di động',
      urls: 'Đường link (URL)',
      numbers: 'Con số',
      hashtags: 'Hashtag',
      mentions: '@mention',
    },
    empty: 'Không tìm thấy.',
    download: 'Tải .txt',
    files: {
      emails: 'email.txt',
      phones: 'so-dien-thoai.txt',
      urls: 'duong-link.txt',
      numbers: 'con-so.txt',
      hashtags: 'hashtag.txt',
      mentions: 'mention.txt',
    },
  },
  en: {
    input: 'Text to scan',
    placeholder: 'Paste text containing emails, phone numbers, links…',
    dedupe: 'Remove duplicates',
    normalizePhones: 'Normalize phone numbers to 09xxxxxxxx',
    show: 'Show',
    names: {
      emails: 'Emails',
      phones: 'Vietnamese mobile numbers',
      urls: 'Links (URLs)',
      numbers: 'Numbers',
      hashtags: 'Hashtags',
      mentions: '@mentions',
    },
    empty: 'Nothing found.',
    download: 'Download .txt',
    files: {
      emails: 'emails.txt',
      phones: 'phone-numbers.txt',
      urls: 'links.txt',
      numbers: 'numbers.txt',
      hashtags: 'hashtags.txt',
      mentions: 'mentions.txt',
    },
  },
} as const;

interface Opts {
  dedupe: boolean;
  normalizePhones: boolean;
  emails: boolean;
  phones: boolean;
  urls: boolean;
  numbers: boolean;
  hashtags: boolean;
  mentions: boolean;
}
const DEFAULTS: Opts = {
  dedupe: true,
  normalizePhones: false,
  emails: true,
  phones: true,
  urls: true,
  numbers: false,
  hashtags: true,
  mentions: true,
};

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [o, set] = usePersisted<Opts>('extract-data:opts', DEFAULTS);
  const live = useLive(
    () => (text ? extractAll(text, { dedupe: o.dedupe, normalizePhones: o.normalizePhones }) : null),
    [text, o.dedupe, o.normalizePhones],
    text.length,
  );
  const r = live.value;
  const shown = KINDS.filter((k) => o[k]);

  return (
    <div class="space-y-5">
      <TextInput
        id="ex-input"
        label={L.input}
        value={text}
        onChange={setText}
        locale={locale}
        rows={8}
        placeholder={L.placeholder}
      />
      <div class="space-y-2">
        <div class="flex flex-wrap gap-x-5">
          <label class="check">
            <input type="checkbox" checked={o.dedupe} onChange={(e) => set('dedupe', e.currentTarget.checked)} />
            {L.dedupe}
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={o.normalizePhones}
              onChange={(e) => set('normalizePhones', e.currentTarget.checked)}
            />
            {L.normalizePhones}
          </label>
        </div>
        <fieldset class="flex flex-wrap items-center gap-x-4">
          <legend class="label">{L.show}</legend>
          {KINDS.map((k) => (
            <label key={k} class="check">
              <input type="checkbox" checked={o[k]} onChange={(e) => set(k, e.currentTarget.checked)} />
              {L.names[k]}
            </label>
          ))}
        </fieldset>
      </div>
      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      {r && (
        <div class="grid gap-4 md:grid-cols-2" aria-live="polite">
          {shown.map((k) => (
            <ResultList key={k} kind={k} list={r[k]} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}

function ResultList({ kind, list, locale }: { kind: Kind; list: string[]; locale: ToolProps['locale'] }) {
  const L = T[locale];
  const value = list.join('\n');
  const id = `ex-${kind}`;
  return (
    <section class="card space-y-2 p-4">
      <h2 class="flex items-baseline justify-between gap-2 font-semibold">
        <label for={id}>{L.names[kind]}</label>
        <span class="hint">{formatNumber(list.length, locale)}</span>
      </h2>
      {list.length ? (
        <>
          <textarea id={id} class="field" rows={Math.min(8, Math.max(3, list.length))} value={value} readOnly spellcheck={false} />
          <div class="flex flex-wrap gap-2">
            <CopyButton text={value} locale={locale} class="btn-secondary btn-sm" />
            <button type="button" class="btn-ghost btn-sm" onClick={() => downloadText(value, L.files[kind])}>
              <Icon name="download" size={16} />
              {L.download}
            </button>
          </div>
        </>
      ) : (
        <p id={id} class="hint">
          {L.empty}
        </p>
      )}
    </section>
  );
}
