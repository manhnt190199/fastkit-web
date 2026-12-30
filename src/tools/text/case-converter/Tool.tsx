import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { readJson, writeJson } from '@/lib/storage';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { CASE_MODES, convertCase, type CaseMode } from '@/lib/text/case';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { textStrings } from '@/lib/text/strings';

const T = {
  vi: {
    mode: 'Kiểu chữ',
    text: 'Văn bản thường',
    code: 'Kiểu lập trình (bỏ dấu, xử lý từng dòng)',
    names: {
      upper: 'IN HOA',
      lower: 'chữ thường',
      title: 'Viết Hoa Đầu Từ',
      sentence: 'Viết hoa đầu câu',
      toggle: 'đẢO hOA/tHƯỜNG',
      camel: 'camelCase',
      pascal: 'PascalCase',
      snake: 'snake_case',
      kebab: 'kebab-case',
      constant: 'CONSTANT_CASE',
    },
    useResult: 'Dùng kết quả làm văn bản gốc',
  },
  en: {
    mode: 'Case',
    text: 'Text cases',
    code: 'Programming cases (accents removed, line by line)',
    names: {
      upper: 'UPPERCASE',
      lower: 'lowercase',
      title: 'Title Case',
      sentence: 'Sentence case',
      toggle: 'tOGGLE cASE',
      camel: 'camelCase',
      pascal: 'PascalCase',
      snake: 'snake_case',
      kebab: 'kebab-case',
      constant: 'CONSTANT_CASE',
    },
    useResult: 'Use result as input',
  },
} as const;

const TEXT_MODES = CASE_MODES.slice(0, 5);
const CODE_MODES = CASE_MODES.slice(5);
const OPT_KEY = 'case-converter:mode';

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const S = textStrings(locale);
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [mode, setMode] = useState<CaseMode>(() => {
    const m = readJson<string>(OPT_KEY, 'upper');
    return (CASE_MODES as string[]).includes(m) ? (m as CaseMode) : 'upper';
  });
  const live = useLive(() => convertCase(text, mode), [text, mode], text.length);

  const choose = (m: CaseMode) => {
    setMode(m);
    writeJson(OPT_KEY, m);
  };
  const group = (label: string, modes: CaseMode[]) => (
    <div role="group" aria-label={label} class="space-y-1">
      <p class="text-muted text-sm">{label}</p>
      <div class="seg">
        {modes.map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => choose(m)}>
            {L.names[m]}
          </button>
        ))}
      </div>
    </div>
  );

  const result = live.value ?? '';
  return (
    <div class="space-y-5">
      <TextInput id="cc-input" label={S.input} value={text} onChange={setText} locale={locale} rows={8} />
      <fieldset class="space-y-3">
        <legend class="label">{L.mode}</legend>
        {group(L.text, TEXT_MODES)}
        {group(L.code, CODE_MODES)}
      </fieldset>
      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <div aria-live="polite">
        <OutputBox
          id="cc-output"
          label={`${S.output}: ${L.names[mode]}`}
          value={result}
          locale={locale}
          filename={`${mode}.txt`}
          rows={8}
          extra={
            <button
              type="button"
              class="btn-ghost"
              disabled={!result || result === text}
              onClick={() => setText(result)}
            >
              {L.useResult}
            </button>
          }
        />
      </div>
    </div>
  );
}
