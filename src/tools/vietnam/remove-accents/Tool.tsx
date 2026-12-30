import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { t, fmt } from '@/i18n';
import { downloadText } from '@/lib/download';
import { formatNumber } from '@/lib/format';
import { removeAccents, type CaseMode } from '@/lib/vn/diacritics';

const T = {
  vi: {
    input: 'Văn bản có dấu',
    placeholder: 'Dán hoặc gõ văn bản tiếng Việt vào đây…',
    output: 'Kết quả không dấu',
    caseLabel: 'Chữ hoa/thường',
    keep: 'Giữ nguyên',
    lower: 'chữ thường',
    upper: 'CHỮ HOA',
    downloadTxt: 'Tải .txt',
    stats: '{chars} ký tự · {lines} dòng',
    file: 'khong-dau.txt',
  },
  en: {
    input: 'Vietnamese text',
    placeholder: 'Paste or type Vietnamese text here…',
    output: 'Plain text (no accents)',
    caseLabel: 'Letter case',
    keep: 'Keep as is',
    lower: 'lowercase',
    upper: 'UPPERCASE',
    downloadTxt: 'Download .txt',
    stats: '{chars} characters · {lines} lines',
    file: 'no-accents.txt',
  },
} as const;

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [mode, setMode] = useState<CaseMode>('keep');
  // Xử lý ngay khi gõ — hoàn toàn trên trình duyệt.
  const out = useMemo(() => removeAccents(text, mode), [text, mode]);
  const lines = out ? out.split('\n').length : 0;

  return (
    <div class="space-y-4">
      <div>
        <label class="label" for="ra-in">
          {s.input}
        </label>
        <textarea
          id="ra-in"
          class="field"
          rows={7}
          value={text}
          placeholder={s.placeholder}
          spellcheck={false}
          onInput={(e) => setText(e.currentTarget.value)}
        />
      </div>

      <div role="group" aria-label={s.caseLabel} class="flex flex-wrap items-center gap-3">
        <span class="text-sm font-semibold" aria-hidden="true">
          {s.caseLabel}
        </span>
        <div class="seg">
          {(['keep', 'lower', 'upper'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {s[m]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label class="label" for="ra-out">
          {s.output}
        </label>
        <textarea id="ra-out" class="field" rows={7} value={out} readOnly spellcheck={false} />
        <p class="hint mt-1" aria-live="polite">
          {fmt(s.stats, { chars: formatNumber(Array.from(out).length, locale), lines: formatNumber(lines, locale) })}
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <CopyButton text={out} locale={locale} class="btn-primary" />
        <button type="button" class="btn-secondary" disabled={!out} onClick={() => downloadText(out, s.file)}>
          <Icon name="download" />
          {s.downloadTxt}
        </button>
        <button type="button" class="btn-ghost" disabled={!text} onClick={() => setText('')}>
          <Icon name="trash" />
          {ui.clear}
        </button>
      </div>
    </div>
  );
}
