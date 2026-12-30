import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { textStrings } from '@/lib/text/strings';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { cleanText, DEFAULT_CLEAN, type CleanOptions } from './logic';

const T = {
  vi: {
    options: 'Tuỳ chọn làm sạch',
    labels: {
      extraSpaces: 'Gộp nhiều khoảng trắng thành một',
      trimLines: 'Xoá khoảng trắng đầu và cuối dòng',
      collapseEmpty: 'Gộp nhiều dòng trống liên tiếp thành một',
      removeEmpty: 'Xoá mọi dòng trống',
      punctuation: 'Xoá khoảng trắng trước dấu câu (, . ; : ! ?)',
      quotes: 'Đổi nháy cong “ ” ‘ ’ thành nháy thẳng " \'',
      dashes: 'Đổi gạch dài – — thành gạch ngang -',
      zeroWidth: 'Xoá ký tự ẩn (độ rộng 0, BOM, soft hyphen)',
      nfc: 'Chuẩn hoá Unicode NFC (sửa chữ có dấu bị tách)',
    },
    all: 'Bật tất cả',
    reset: 'Mặc định',
    stats: 'Bớt {chars} ký tự · xoá {zw} ký tự ẩn · bớt {lines} dòng trống',
    useResult: 'Dùng kết quả làm văn bản gốc',
    file: 'van-ban-da-lam-sach.txt',
  },
  en: {
    options: 'Clean-up options',
    labels: {
      extraSpaces: 'Collapse multiple spaces into one',
      trimLines: 'Trim spaces at the start and end of lines',
      collapseEmpty: 'Collapse consecutive blank lines into one',
      removeEmpty: 'Remove all blank lines',
      punctuation: 'Remove spaces before punctuation (, . ; : ! ?)',
      quotes: 'Turn curly quotes “ ” ‘ ’ into straight " \'',
      dashes: 'Turn en/em dashes – — into hyphens -',
      zeroWidth: 'Remove hidden characters (zero-width, BOM, soft hyphen)',
      nfc: 'Unicode NFC normalization (fix decomposed accents)',
    },
    all: 'Select all',
    reset: 'Defaults',
    stats: '{chars} fewer characters · {zw} hidden characters removed · {lines} fewer blank lines',
    useResult: 'Use result as input',
    file: 'cleaned-text.txt',
  },
} as const;

const KEYS: (keyof CleanOptions)[] = [
  'extraSpaces',
  'trimLines',
  'collapseEmpty',
  'removeEmpty',
  'punctuation',
  'quotes',
  'dashes',
  'zeroWidth',
  'nfc',
];

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const S = textStrings(locale);
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [opts, set] = usePersisted<CleanOptions>('text-cleaner:opts', DEFAULT_CLEAN);
  const live = useLive(() => (text ? cleanText(text, opts) : null), [text, opts], text.length);
  const r = live.value;
  const out = r?.text ?? '';
  const setAll = (o: CleanOptions) => KEYS.forEach((k) => set(k, o[k]));

  return (
    <div class="space-y-5">
      <TextInput id="tc-input" label={S.input} value={text} onChange={setText} locale={locale} rows={10} />
      <fieldset class="card space-y-1 p-4">
        <legend class="label px-1">{L.options}</legend>
        <div class="grid gap-x-6 sm:grid-cols-2">
          {KEYS.map((k) => (
            <label key={k} class="check">
              <input
                type="checkbox"
                checked={opts[k]}
                disabled={k === 'collapseEmpty' && opts.removeEmpty}
                onChange={(e) => set(k, e.currentTarget.checked)}
              />
              {L.labels[k]}
            </label>
          ))}
        </div>
        <div class="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            class="btn-ghost btn-sm"
            onClick={() => setAll(Object.fromEntries(KEYS.map((k) => [k, true])) as unknown as CleanOptions)}
          >
            {L.all}
          </button>
          <button type="button" class="btn-ghost btn-sm" onClick={() => setAll(DEFAULT_CLEAN)}>
            {L.reset}
          </button>
        </div>
      </fieldset>
      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <p class="hint" aria-live="polite">
        {r
          ? fmt(L.stats, {
              chars: formatNumber(Math.max(0, text.length - out.length), locale),
              zw: formatNumber(r.zeroWidth, locale),
              lines: formatNumber(Math.max(0, r.emptyLinesRemoved), locale),
            })
          : ''}
      </p>
      <OutputBox
        id="tc-output"
        label={S.output}
        value={out}
        locale={locale}
        filename={L.file}
        rows={10}
        extra={
          <button type="button" class="btn-ghost" disabled={!out || out === text} onClick={() => setText(out)}>
            {L.useResult}
          </button>
        }
      />
    </div>
  );
}
