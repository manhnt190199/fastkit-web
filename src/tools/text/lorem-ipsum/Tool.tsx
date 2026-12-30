import { useEffect, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { OutputBox } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { clampCount, countWords, generate, LIMITS, type Lang, type Unit } from './logic';

const T = {
  vi: {
    lang: 'Kiểu văn bản',
    latin: 'Lorem ipsum',
    vi: 'Tiếng Việt',
    unit: 'Đơn vị',
    paragraphs: 'Đoạn',
    sentences: 'Câu',
    words: 'Từ',
    count: 'Số lượng (1–{max})',
    startClassic: 'Bắt đầu bằng “Lorem ipsum dolor sit amet…”',
    html: 'Bọc mỗi đoạn trong thẻ <p>',
    regenerate: 'Tạo lại',
    output: 'Văn bản mẫu',
    stats: '{w} từ · {c} ký tự',
    file: 'van-ban-mau.txt',
    viNote: 'Câu tiếng Việt là câu mẫu trung tính do FastKit soạn, xáo trộn ngẫu nhiên.',
  },
  en: {
    lang: 'Text type',
    latin: 'Lorem ipsum',
    vi: 'Vietnamese',
    unit: 'Unit',
    paragraphs: 'Paragraphs',
    sentences: 'Sentences',
    words: 'Words',
    count: 'How many (1–{max})',
    startClassic: 'Start with “Lorem ipsum dolor sit amet…”',
    html: 'Wrap each paragraph in <p> tags',
    regenerate: 'Regenerate',
    output: 'Placeholder text',
    stats: '{w} words · {c} characters',
    file: 'placeholder-text.txt',
    viNote: 'Vietnamese mode uses neutral sample sentences written by FastKit, shuffled at random.',
  },
} as const;

const LANGS: readonly Lang[] = ['latin', 'vi'];
const UNITS: readonly Unit[] = ['paragraphs', 'sentences', 'words'];

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [opts, set] = usePersisted(
    'lorem-ipsum:opts',
    { lang: (locale === 'vi' ? 'vi' : 'latin') as Lang, unit: 'paragraphs' as Unit, count: 3, startClassic: true, html: false },
    { lang: LANGS, unit: UNITS },
  );
  const count = clampCount(opts.unit, opts.count);
  const [countText, setCountText] = useState(String(count));
  const [text, setText] = useState('');
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    setText(generate({ ...opts, count }));
  }, [opts.lang, opts.unit, count, opts.startClassic, opts.html, nonce]);

  useEffect(() => setCountText(String(count)), [opts.unit]);

  return (
    <div class="space-y-5">
      <div class="flex flex-wrap gap-x-6 gap-y-3">
        <div class="seg" role="group" aria-label={L.lang}>
          {LANGS.map((x) => (
            <button key={x} type="button" aria-pressed={opts.lang === x} onClick={() => set('lang', x)}>
              {L[x]}
            </button>
          ))}
        </div>
        <div class="seg" role="group" aria-label={L.unit}>
          {UNITS.map((x) => (
            <button key={x} type="button" aria-pressed={opts.unit === x} onClick={() => set('unit', x)}>
              {L[x]}
            </button>
          ))}
        </div>
      </div>
      <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <label for="lorem-count" class="label">
            {fmt(L.count, { max: formatNumber(LIMITS[opts.unit], locale) })}
          </label>
          <input
            id="lorem-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={LIMITS[opts.unit]}
            class="field w-40"
            value={countText}
            onInput={(e) => {
              const s = e.currentTarget.value;
              setCountText(s);
              const n = Number(s);
              if (s !== '' && Number.isFinite(n) && n >= 1) set('count', clampCount(opts.unit, n));
            }}
            onBlur={() => setCountText(String(count))}
          />
        </div>
        <button type="button" class="btn-primary" onClick={() => setNonce((x) => x + 1)}>
          <Icon name="refresh" />
          {L.regenerate}
        </button>
      </div>
      <div class="flex flex-wrap gap-x-5">
        {opts.lang === 'latin' && (
          <label class="check">
            <input
              type="checkbox"
              checked={opts.startClassic}
              onChange={(e) => set('startClassic', e.currentTarget.checked)}
            />
            {L.startClassic}
          </label>
        )}
        <label class="check">
          <input type="checkbox" checked={opts.html} onChange={(e) => set('html', e.currentTarget.checked)} />
          {L.html}
        </label>
      </div>
      {opts.lang === 'vi' && <p class="hint">{L.viNote}</p>}
      <div aria-live="polite">
        <p class="hint mb-2">
          {fmt(L.stats, {
            w: formatNumber(countWords(text.replace(/<\/?p>/g, ' ')), locale),
            c: formatNumber(text.length, locale),
          })}
        </p>
      </div>
      <OutputBox id="lorem-output" label={L.output} value={text} locale={locale} filename={L.file} rows={14} />
    </div>
  );
}
