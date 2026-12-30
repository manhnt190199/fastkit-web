import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatNumber } from '@/lib/format';
import { readJson, writeJson } from '@/lib/storage';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { textStats, topWords, READING_WPM, SPEAKING_WPM } from '@/lib/text/stats';
import { useLive } from '@/lib/text/live';
import { ManualBar, TextInput } from '@/lib/text/ui';
import { textStrings } from '@/lib/text/strings';
import { formatDuration } from './logic';

const T = {
  vi: {
    words: 'Từ',
    chars: 'Ký tự',
    charsNoSpaces: 'Ký tự (không tính khoảng trắng)',
    sentences: 'Câu',
    paragraphs: 'Đoạn văn',
    lines: 'Dòng',
    reading: 'Thời gian đọc',
    speaking: 'Thời gian nói',
    estimate: 'Ước tính: đọc ~{r} từ/phút, nói ~{s} từ/phút.',
    top: 'Từ xuất hiện nhiều nhất',
    skipShort: 'Bỏ qua từ ngắn (dưới 3 ký tự)',
    distinct: '{n} từ khác nhau',
    times: 'lần',
    none: 'Chưa có từ nào.',
    statsLabel: 'Kết quả đếm',
  },
  en: {
    words: 'Words',
    chars: 'Characters',
    charsNoSpaces: 'Characters (no spaces)',
    sentences: 'Sentences',
    paragraphs: 'Paragraphs',
    lines: 'Lines',
    reading: 'Reading time',
    speaking: 'Speaking time',
    estimate: 'Estimates: reading ~{r} words/min, speaking ~{s} words/min.',
    top: 'Most frequent words',
    skipShort: 'Skip short words (under 3 letters)',
    distinct: '{n} unique words',
    times: '×',
    none: 'No words yet.',
    statsLabel: 'Counts',
  },
} as const;

const OPT_KEY = 'word-counter:opts';

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const S = textStrings(locale);
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [skipShort, setSkipShort] = useState(
    () => readJson<{ skipShort?: boolean }>(OPT_KEY, {}).skipShort !== false,
  );

  const live = useLive(
    () => ({ stats: textStats(text), top: topWords(text, skipShort ? 3 : 1, 10) }),
    [text, skipShort],
    text.length,
  );
  const st = live.value?.stats;
  const top = live.value?.top;
  const n = (v: number | undefined) => formatNumber(v ?? 0, locale);

  const cards: [string, string][] = [
    [L.words, n(st?.words)],
    [L.chars, n(st?.chars)],
    [L.charsNoSpaces, n(st?.charsNoSpaces)],
    [L.sentences, n(st?.sentences)],
    [L.paragraphs, n(st?.paragraphs)],
    [L.lines, n(st?.lines)],
    [L.reading, formatDuration(st?.readingSeconds ?? 0, locale)],
    [L.speaking, formatDuration(st?.speakingSeconds ?? 0, locale)],
  ];
  const maxCount = top?.items[0]?.count ?? 1;

  return (
    <div class="space-y-5">
      <TextInput
        id="wc-input"
        label={S.input}
        value={text}
        onChange={setText}
        locale={locale}
        rows={10}
        spellcheck
      />
      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}

      <section aria-label={L.statsLabel}>
        <dl class="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-live="polite">
          {cards.map(([label, value]) => (
            <div key={label} class="card flex flex-col-reverse justify-end gap-1 p-4">
              <dt class="text-muted text-sm">{label}</dt>
              <dd class="text-2xl font-extrabold break-words sm:text-3xl">{value}</dd>
            </div>
          ))}
        </dl>
        <p class="hint mt-2">{fmt(L.estimate, { r: READING_WPM, s: SPEAKING_WPM })}</p>
      </section>

      <section class="card space-y-3 p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-semibold">{L.top}</h2>
          <label class="check text-sm">
            <input
              type="checkbox"
              checked={skipShort}
              onChange={(e) => {
                const v = e.currentTarget.checked;
                setSkipShort(v);
                writeJson(OPT_KEY, { skipShort: v });
              }}
            />
            {L.skipShort}
          </label>
        </div>
        {top && top.items.length ? (
          <>
            <ol class="space-y-2">
              {top.items.map((w, i) => (
                <li key={w.word} class="flex items-center gap-3">
                  <span class="text-muted w-6 shrink-0 text-right text-sm">{i + 1}.</span>
                  <span class="min-w-0 flex-1">
                    <span class="flex justify-between gap-2">
                      <span class="truncate font-semibold">{w.word}</span>
                      <span class="text-muted shrink-0 text-sm">
                        {formatNumber(w.count, locale)} {L.times}
                      </span>
                    </span>
                    <span class="progress mt-1 block" aria-hidden="true">
                      <span style={{ width: `${Math.max(4, Math.round((w.count / maxCount) * 100))}%` }} />
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <p class="hint">{fmt(L.distinct, { n: formatNumber(top.distinct, locale) })}</p>
          </>
        ) : (
          <p class="hint">{L.none}</p>
        )}
      </section>
    </div>
  );
}
