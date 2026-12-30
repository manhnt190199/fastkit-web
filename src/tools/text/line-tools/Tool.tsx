import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { textStrings } from '@/lib/text/strings';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { addAffix, joinLines, QUOTES, splitToLines, type Quote } from './logic';

const T = {
  vi: {
    mode: 'Thao tác',
    modes: { affix: 'Thêm tiền tố / hậu tố', join: 'Nối các dòng', split: 'Tách thành dòng' },
    prefix: 'Tiền tố (thêm vào đầu dòng)',
    suffix: 'Hậu tố (thêm vào cuối dòng)',
    skipEmpty: 'Bỏ qua dòng trống',
    number: 'Đánh số dòng',
    numberFormat: 'Mẫu số thứ tự ({n} là số)',
    start: 'Bắt đầu từ',
    pad: 'Thêm số 0 phía trước (01, 02…)',
    separator: 'Ký tự phân cách',
    sepHint: 'Gõ \\n cho xuống dòng, \\t cho tab.',
    quote: 'Bao mỗi mục bằng',
    quotes: { none: 'Không', single: "Nháy đơn ' '", double: 'Nháy kép " "', backtick: 'Backtick ` `' },
    escapeQuotes: 'Nhân đôi dấu nháy bên trong (chuẩn SQL)',
    trim: 'Bỏ khoảng trắng đầu/cuối',
    open: 'Mở đầu kết quả',
    close: 'Kết thúc kết quả',
    sqlPreset: "Mẫu SQL IN ('a', 'b')",
    csvPreset: 'Mẫu a,b,c',
    useResult: 'Dùng kết quả làm văn bản gốc',
    file: 'ket-qua.txt',
  },
  en: {
    mode: 'Action',
    modes: { affix: 'Add prefix / suffix', join: 'Join lines', split: 'Split into lines' },
    prefix: 'Prefix (added to the start of each line)',
    suffix: 'Suffix (added to the end of each line)',
    skipEmpty: 'Skip empty lines',
    number: 'Number lines',
    numberFormat: 'Number format ({n} is the number)',
    start: 'Start at',
    pad: 'Pad with zeros (01, 02…)',
    separator: 'Separator',
    sepHint: 'Type \\n for a new line, \\t for a tab.',
    quote: 'Wrap each item in',
    quotes: { none: 'Nothing', single: "Single quotes ' '", double: 'Double quotes " "', backtick: 'Backticks ` `' },
    escapeQuotes: 'Double inner quotes (SQL style)',
    trim: 'Trim spaces',
    open: 'Text before result',
    close: 'Text after result',
    sqlPreset: "SQL IN ('a', 'b') preset",
    csvPreset: 'a,b,c preset',
    useResult: 'Use result as input',
    file: 'result.txt',
  },
} as const;

type Mode = 'affix' | 'join' | 'split';
const MODES: Mode[] = ['affix', 'join', 'split'];

interface Opts {
  mode: Mode;
  prefix: string;
  suffix: string;
  skipEmpty: boolean;
  number: boolean;
  numberFormat: string;
  start: number;
  pad: boolean;
  joinSep: string;
  quote: Quote;
  escapeQuotes: boolean;
  trim: boolean;
  open: string;
  close: string;
  splitSep: string;
}
const DEFAULTS: Opts = {
  mode: 'affix',
  prefix: '',
  suffix: '',
  skipEmpty: true,
  number: false,
  numberFormat: '{n}. ',
  start: 1,
  pad: false,
  joinSep: ', ',
  quote: 'none',
  escapeQuotes: true,
  trim: true,
  open: '',
  close: '',
  splitSep: ',',
};

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const S = textStrings(locale);
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [o, set] = usePersisted<Opts>('line-tools:opts', DEFAULTS, { mode: MODES, quote: QUOTES });
  const live = useLive(
    () => {
      if (!text) return '';
      if (o.mode === 'affix')
        return addAffix(text, {
          prefix: o.prefix,
          suffix: o.suffix,
          skipEmpty: o.skipEmpty,
          number: o.number,
          numberFormat: o.numberFormat,
          start: o.start,
          pad: o.pad,
        });
      if (o.mode === 'join')
        return joinLines(text, {
          separator: o.joinSep,
          quote: o.quote,
          escapeQuotes: o.escapeQuotes,
          trim: o.trim,
          skipEmpty: o.skipEmpty,
          open: o.open,
          close: o.close,
        });
      return splitToLines(text, { separator: o.splitSep, trim: o.trim, skipEmpty: o.skipEmpty });
    },
    [text, o],
    text.length,
  );
  const out = live.value ?? '';

  const textField = (k: 'prefix' | 'suffix' | 'numberFormat' | 'joinSep' | 'open' | 'close' | 'splitSep', label: string) => (
    <div>
      <label for={`lt-${k}`} class="label">
        {label}
      </label>
      <input
        id={`lt-${k}`}
        class="field font-mono"
        value={o[k]}
        spellcheck={false}
        autoComplete="off"
        onInput={(e) => set(k, e.currentTarget.value)}
      />
    </div>
  );
  const check = (k: 'skipEmpty' | 'number' | 'pad' | 'escapeQuotes' | 'trim', label: string) => (
    <label class="check">
      <input type="checkbox" checked={o[k]} onChange={(e) => set(k, e.currentTarget.checked)} />
      {label}
    </label>
  );

  return (
    <div class="space-y-5">
      <TextInput id="lt-input" label={S.input} value={text} onChange={setText} locale={locale} rows={10} />
      <div role="group" aria-label={L.mode} class="seg">
        {MODES.map((m) => (
          <button key={m} type="button" aria-pressed={o.mode === m} onClick={() => set('mode', m)}>
            {L.modes[m]}
          </button>
        ))}
      </div>

      <div class="card space-y-3 p-4">
        {o.mode === 'affix' && (
          <>
            <div class="grid gap-4 sm:grid-cols-2">
              {textField('prefix', L.prefix)}
              {textField('suffix', L.suffix)}
            </div>
            <div class="flex flex-wrap gap-x-5">
              {check('skipEmpty', L.skipEmpty)}
              {check('number', L.number)}
            </div>
            {o.number && (
              <div class="grid items-end gap-4 sm:grid-cols-3">
                {textField('numberFormat', L.numberFormat)}
                <div>
                  <label for="lt-start" class="label">
                    {L.start}
                  </label>
                  <input
                    id="lt-start"
                    type="number"
                    inputMode="numeric"
                    class="field"
                    value={o.start}
                    onInput={(e) => {
                      const n = Math.trunc(Number(e.currentTarget.value));
                      if (Number.isFinite(n)) set('start', Math.max(-1e9, Math.min(1e9, n)));
                    }}
                  />
                </div>
                {check('pad', L.pad)}
              </div>
            )}
          </>
        )}
        {o.mode === 'join' && (
          <>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class="btn-secondary btn-sm"
                onClick={() => {
                  set('quote', 'single');
                  set('joinSep', ', ');
                  set('open', '(');
                  set('close', ')');
                  set('escapeQuotes', true);
                }}
              >
                {L.sqlPreset}
              </button>
              <button
                type="button"
                class="btn-secondary btn-sm"
                onClick={() => {
                  set('quote', 'none');
                  set('joinSep', ',');
                  set('open', '');
                  set('close', '');
                }}
              >
                {L.csvPreset}
              </button>
            </div>
            <div class="grid gap-4 sm:grid-cols-3">
              {textField('joinSep', L.separator)}
              {textField('open', L.open)}
              {textField('close', L.close)}
            </div>
            <p class="hint">{L.sepHint}</p>
            <div>
              <label for="lt-quote" class="label">
                {L.quote}
              </label>
              <select
                id="lt-quote"
                class="field sm:max-w-xs"
                value={o.quote}
                onChange={(e) => set('quote', e.currentTarget.value as Quote)}
              >
                {QUOTES.map((q) => (
                  <option key={q} value={q}>
                    {L.quotes[q]}
                  </option>
                ))}
              </select>
            </div>
            <div class="flex flex-wrap gap-x-5">
              {o.quote !== 'none' && check('escapeQuotes', L.escapeQuotes)}
              {check('trim', L.trim)}
              {check('skipEmpty', L.skipEmpty)}
            </div>
          </>
        )}
        {o.mode === 'split' && (
          <>
            <div class="sm:max-w-xs">{textField('splitSep', L.separator)}</div>
            <p class="hint">{L.sepHint}</p>
            <div class="flex flex-wrap gap-x-5">
              {check('trim', L.trim)}
              {check('skipEmpty', L.skipEmpty)}
            </div>
          </>
        )}
      </div>

      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <OutputBox
        id="lt-output"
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
