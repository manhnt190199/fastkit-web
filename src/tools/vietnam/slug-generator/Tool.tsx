import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { t, fmt } from '@/i18n';
import { downloadText } from '@/lib/download';
import { slugifyLines } from '@/lib/vn/slug';

const T = {
  vi: {
    input: 'Tiêu đề (mỗi dòng một tiêu đề)',
    placeholder: 'VD: Hướng dẫn nấu phở bò Hà Nội ngon chuẩn vị',
    output: 'Slug',
    separator: 'Dấu nối',
    hyphen: 'Gạch ngang -',
    underscore: 'Gạch dưới _',
    maxLength: 'Độ dài tối đa',
    maxHint: '0 = không giới hạn. Không cắt giữa từ.',
    stop: 'Bỏ từ dừng (và, của, các, những, the, of…)',
    downloadTxt: 'Tải .txt',
    count: '{n} slug',
    file: 'slug.txt',
  },
  en: {
    input: 'Titles (one per line)',
    placeholder: 'e.g. 10 Easy Vietnamese Recipes for Beginners',
    output: 'Slugs',
    separator: 'Separator',
    hyphen: 'Hyphen -',
    underscore: 'Underscore _',
    maxLength: 'Max length',
    maxHint: '0 = no limit. Words are never cut in half.',
    stop: 'Remove stop words (the, of, and… and common Vietnamese ones)',
    downloadTxt: 'Download .txt',
    count: '{n} slugs',
    file: 'slugs.txt',
  },
} as const;

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [separator, setSeparator] = useState<'-' | '_'>('-');
  const [maxLength, setMaxLength] = useState(0);
  const [stop, setStop] = useState(false);

  const slugs = useMemo(
    () => slugifyLines(text, { separator, maxLength, removeStopWords: stop }),
    [text, separator, maxLength, stop],
  );
  const out = slugs.join('\n');

  return (
    <div class="space-y-4">
      <div>
        <label class="label" for="sg-in">
          {s.input}
        </label>
        <textarea
          id="sg-in"
          class="field"
          rows={5}
          value={text}
          placeholder={s.placeholder}
          onInput={(e) => setText(e.currentTarget.value)}
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div role="group" aria-label={s.separator}>
          <span class="label" aria-hidden="true">
            {s.separator}
          </span>
          <div class="seg">
            <button type="button" aria-pressed={separator === '-'} onClick={() => setSeparator('-')}>
              {s.hyphen}
            </button>
            <button type="button" aria-pressed={separator === '_'} onClick={() => setSeparator('_')}>
              {s.underscore}
            </button>
          </div>
        </div>
        <div>
          <label class="label" for="sg-max">
            {s.maxLength}
          </label>
          <input
            id="sg-max"
            class="field max-w-40"
            type="number"
            inputMode="numeric"
            min={0}
            max={500}
            value={maxLength}
            aria-describedby="sg-max-hint"
            onInput={(e) => setMaxLength(Math.min(500, Math.max(0, Number(e.currentTarget.value) || 0)))}
          />
          <p id="sg-max-hint" class="hint mt-1">
            {s.maxHint}
          </p>
        </div>
      </div>
      <label class="check">
        <input type="checkbox" checked={stop} onChange={(e) => setStop(e.currentTarget.checked)} />
        <span>{s.stop}</span>
      </label>

      <div>
        <label class="label" for="sg-out">
          {s.output}
        </label>
        <textarea id="sg-out" class="field" rows={5} value={out} readOnly spellcheck={false} />
        <p class="hint mt-1" aria-live="polite">
          {fmt(s.count, { n: slugs.length })}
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
