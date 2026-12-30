import { useMemo, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatNumber } from '@/lib/format';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { REGEX_TIMEOUT_MS, useRegexWorker } from '@/lib/textdev-kit/regex-client';
import type { RegexTask, RegexTaskResult } from '@/lib/textdev-kit/regex';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { fmt } from '@/i18n';
import { OutputBox, TextInput } from '@/lib/text/ui';
import { FLAGS, highlightSegments, normalizeFlags, splitLiteral, visible, type Flag } from './logic';

const T = {
  vi: {
    pattern: 'Biểu thức chính quy (regex)',
    patternPh: 'VD: (\\d{2})/(\\d{2})/(\\d{4})',
    flags: 'Cờ',
    flagDesc: {
      g: 'g — tìm tất cả',
      i: 'i — không phân biệt hoa thường',
      m: 'm — ^ $ theo từng dòng',
      s: 's — dấu . khớp cả xuống dòng',
      u: 'u — Unicode (\\p{L}…)',
      y: 'y — dính (sticky)',
      d: 'd — vị trí nhóm',
    },
    text: 'Văn bản thử',
    textPh: 'Dán văn bản cần kiểm tra…',
    replaceOn: 'Xem trước thay thế',
    replace: 'Chuỗi thay thế ($1, $<ten>, $& …)',
    replaced: 'Kết quả sau khi thay thế',
    count: '{n} kết quả khớp',
    none: 'Không có kết quả khớp.',
    running: 'Đang chạy…',
    highlight: 'Tô sáng kết quả khớp',
    cut: '(chỉ tô sáng {n} ký tự đầu)',
    list: 'Danh sách kết quả',
    listCut: 'Hiển thị {shown}/{total} kết quả đầu tiên.',
    col: { n: '#', index: 'Vị trí', match: 'Chuỗi khớp', groups: 'Nhóm' },
    syntax: 'Regex không hợp lệ: {msg}',
    timeout: `Regex chạy quá ${REGEX_TIMEOUT_MS / 1000} giây nên đã bị dừng — có thể do “backtracking thảm hoạ” (VD (a+)+$). Hãy viết lại biểu thức cụ thể hơn.`,
    generic: 'Không chạy được regex: {msg}',
    cheat: 'Bảng tra nhanh cú pháp',
    file: 'ket-qua-thay-the.txt',
  },
  en: {
    pattern: 'Regular expression',
    patternPh: 'e.g. (\\d{2})/(\\d{2})/(\\d{4})',
    flags: 'Flags',
    flagDesc: {
      g: 'g — global',
      i: 'i — ignore case',
      m: 'm — multiline ^ $',
      s: 's — dot matches newline',
      u: 'u — Unicode (\\p{L}…)',
      y: 'y — sticky',
      d: 'd — group indices',
    },
    text: 'Test text',
    textPh: 'Paste the text to test against…',
    replaceOn: 'Preview replacement',
    replace: 'Replacement ($1, $<name>, $& …)',
    replaced: 'Result after replacement',
    count: '{n} matches',
    none: 'No matches.',
    running: 'Running…',
    highlight: 'Highlighted matches',
    cut: '(only the first {n} characters are highlighted)',
    list: 'Match list',
    listCut: 'Showing the first {shown} of {total} matches.',
    col: { n: '#', index: 'Index', match: 'Match', groups: 'Groups' },
    syntax: 'Invalid regex: {msg}',
    timeout: `The regex ran longer than ${REGEX_TIMEOUT_MS / 1000} seconds and was stopped — probably “catastrophic backtracking” (e.g. (a+)+$). Try a more specific pattern.`,
    generic: 'Could not run the regex: {msg}',
    cheat: 'Quick syntax reference',
    file: 'replaced.txt',
  },
} as const;

const CHEAT: [string, { vi: string; en: string }][] = [
  ['.', { vi: 'Ký tự bất kỳ (trừ xuống dòng)', en: 'Any character except newline' }],
  ['\\d \\w \\s', { vi: 'Chữ số · chữ/số/_ · khoảng trắng', en: 'Digit · word char · whitespace' }],
  ['\\D \\W \\S', { vi: 'Phủ định của các lớp trên', en: 'Negated versions' }],
  ['[abc] [^abc] [a-z]', { vi: 'Một trong · không thuộc · khoảng', en: 'One of · none of · range' }],
  ['^ $ \\b', { vi: 'Đầu · cuối · ranh giới từ', en: 'Start · end · word boundary' }],
  ['* + ? {2,5}', { vi: '0+ · 1+ · 0–1 · 2 đến 5 lần', en: '0+ · 1+ · 0–1 · 2 to 5 times' }],
  ['*? +?', { vi: 'Lặp “lười” (ít nhất có thể)', en: 'Lazy quantifiers' }],
  ['( ) (?: )', { vi: 'Nhóm bắt · nhóm không bắt', en: 'Capturing · non-capturing group' }],
  ['(?<ten>…)', { vi: 'Nhóm có tên', en: 'Named group' }],
  ['a|b', { vi: 'a hoặc b', en: 'a or b' }],
  ['(?=…) (?!…)', { vi: 'Nhìn trước có / không có', en: 'Lookahead / negative lookahead' }],
  ['(?<=…) (?<!…)', { vi: 'Nhìn sau có / không có', en: 'Lookbehind / negative lookbehind' }],
  ['\\p{L} (cờ u)', { vi: 'Mọi chữ cái, kể cả tiếng Việt có dấu', en: 'Any letter, including accented ones' }],
  ['$1 $<ten> $& $$', { vi: 'Thay thế: nhóm 1 · nhóm tên · cả chuỗi khớp · dấu $', en: 'Replace: group 1 · named · whole match · literal $' }],
];

const MAX_LIST = 200;
const HL_LIMIT = 100_000;

interface Opts {
  flags: string;
  showReplace: boolean;
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [opts, set] = usePersisted<Opts>('regex-tester:opts', { flags: 'g', showReplace: false });
  const flags = normalizeFlags(opts.flags);
  const [pattern, setPattern] = useState('');
  const [text, setText] = useState('');
  const [replacement, setReplacement] = useState('');

  const task = useMemo<RegexTask | null>(() => {
    if (!pattern || !text) return null;
    const spec = { source: pattern, flags };
    return opts.showReplace
      ? { op: 'replace', spec, text, replacement, literal: false, max: 2000 }
      : { op: 'matches', spec, text, max: 2000 };
  }, [pattern, flags, text, replacement, opts.showReplace]);
  const key = task ? `${pattern}\u0000${flags}\u0000${opts.showReplace ? replacement : '\u0001'}\u0000${text}` : '';
  const run = useRegexWorker(task, key);

  // Giữ văn bản ứng với kết quả đang hiển thị (kết quả chỉ về cho tác vụ mới nhất).
  const snap = useRef<{ result: RegexTaskResult | null; text: string }>({ result: null, text: '' });
  if (run.result !== snap.current.result) snap.current = { result: run.result, text: task?.text ?? '' };
  const shownText = snap.current.text;
  const res = run.result;

  const global = flags.includes('g');
  const matches = res ? (global ? res.matches.matches : res.matches.matches.slice(0, 1)) : [];
  const total = res ? (global ? res.matches.total : Math.min(1, res.matches.total)) : 0;

  // Không có cờ g: chỉ thay kết quả đầu tiên. Worker đã chạy hết văn bản trong thời hạn,
  // nên thay một lần ở luồng chính (ít việc hơn) là an toàn.
  let replaced = '';
  if (res?.replaced && opts.showReplace) {
    if (global) replaced = res.replaced.output;
    else {
      try {
        replaced = shownText.replace(new RegExp(pattern, flags), replacement);
      } catch {
        replaced = '';
      }
    }
  }

  const toggleFlag = (f: Flag, on: boolean) =>
    set('flags', normalizeFlags(on ? flags + f : flags.replace(f, '')));

  const onPattern = (v: string) => {
    const lit = splitLiteral(v);
    if (lit) {
      setPattern(lit.pattern);
      set('flags', lit.flags);
    } else setPattern(v);
  };

  const err = run.error;
  const errMsg = err
    ? err.code === 'syntax'
      ? fmt(L.syntax, { msg: err.message.replace(/^Invalid regular expression:\s*/i, '') })
      : err.code === 'timeout'
        ? L.timeout
        : fmt(L.generic, { msg: err.message.slice(0, 200) })
    : null;

  const segs = res && !err ? highlightSegments(shownText, matches, HL_LIMIT) : [];

  return (
    <div class="space-y-5">
      <div>
        <label for="rx-pattern" class="label">
          {L.pattern}
        </label>
        <div class="flex items-center gap-1 font-mono">
          <span class="text-muted" aria-hidden="true">
            /
          </span>
          <input
            id="rx-pattern"
            class="field font-mono"
            value={pattern}
            placeholder={L.patternPh}
            spellcheck={false}
            autoComplete="off"
            onInput={(e) => onPattern(e.currentTarget.value)}
          />
          <span class="text-muted whitespace-nowrap" aria-hidden="true">
            /{flags}
          </span>
        </div>
      </div>

      <fieldset>
        <legend class="label">{L.flags}</legend>
        <div class="flex flex-wrap gap-x-4">
          {FLAGS.map((f) => (
            <label key={f} class="check text-sm">
              <input type="checkbox" checked={flags.includes(f)} onChange={(e) => toggleFlag(f, e.currentTarget.checked)} />
              {L.flagDesc[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <TextInput
        id="rx-text"
        label={L.text}
        value={text}
        onChange={setText}
        locale={locale}
        rows={8}
        placeholder={L.textPh}
      />

      <label class="check">
        <input
          type="checkbox"
          checked={opts.showReplace}
          onChange={(e) => set('showReplace', e.currentTarget.checked)}
        />
        {L.replaceOn}
      </label>
      {opts.showReplace && (
        <div>
          <label for="rx-replace" class="label">
            {L.replace}
          </label>
          <input
            id="rx-replace"
            class="field font-mono"
            value={replacement}
            spellcheck={false}
            autoComplete="off"
            onInput={(e) => setReplacement(e.currentTarget.value)}
          />
        </div>
      )}

      <div aria-live="polite" class="space-y-2">
        <ErrorMessage messages={errMsg} />
        {task && !err && (
          <p class="font-semibold">
            {run.busy && !res
              ? L.running
              : total
                ? fmt(L.count, { n: formatNumber(total, locale) })
                : L.none}
          </p>
        )}
      </div>

      {task && res && !err && total > 0 && (
        <>
          <section>
            <h2 class="label">
              {L.highlight}{' '}
              {shownText.length > HL_LIMIT && (
                <span class="hint font-normal">{fmt(L.cut, { n: formatNumber(HL_LIMIT, locale) })}</span>
              )}
            </h2>
            <pre class="bg-bg border-field max-h-96 overflow-auto rounded-[var(--radius-btn)] border p-3 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words">
              {segs.map((s, i) =>
                s.match === undefined ? (
                  s.text
                ) : (
                  <mark
                    key={i}
                    class={`text-ink rounded-sm ${s.match % 2 ? 'bg-success-soft' : 'bg-warning-soft'}`}
                    title={`#${s.match + 1}`}
                  >
                    {s.text}
                  </mark>
                ),
              )}
            </pre>
          </section>

          {opts.showReplace && (
            <OutputBox id="rx-replaced" label={L.replaced} value={replaced} locale={locale} filename={L.file} rows={6} />
          )}

          <section>
            <h2 class="label">{L.list}</h2>
            {matches.length > MAX_LIST || res.matches.truncated ? (
              <p class="hint mb-1">
                {fmt(L.listCut, {
                  shown: formatNumber(Math.min(MAX_LIST, matches.length), locale),
                  total: formatNumber(total, locale),
                })}
              </p>
            ) : null}
            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead>
                  <tr class="border-line border-b">
                    <th class="py-2 pr-3">{L.col.n}</th>
                    <th class="py-2 pr-3">{L.col.index}</th>
                    <th class="py-2 pr-3">{L.col.match}</th>
                    <th class="py-2">{L.col.groups}</th>
                  </tr>
                </thead>
                <tbody>
                  {matches.slice(0, MAX_LIST).map((m, i) => (
                    <tr key={i} class="border-line border-b align-top">
                      <td class="py-1.5 pr-3">{i + 1}</td>
                      <td class="py-1.5 pr-3 font-mono">
                        {m.index}–{m.end}
                      </td>
                      <td class="py-1.5 pr-3 font-mono break-all">{visible(m.text)}</td>
                      <td class="py-1.5 font-mono text-xs break-all">
                        {m.groups.map((g, k) => (
                          <div key={k}>
                            <span class="text-muted">${k + 1}:</span> {visible(g)}
                          </div>
                        ))}
                        {m.named &&
                          Object.entries(m.named).map(([k, v]) => (
                            <div key={k}>
                              <span class="text-muted">{`$<${k}>`}:</span> {visible(v)}
                            </div>
                          ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <details class="card p-4">
        <summary class="cursor-pointer font-semibold">{L.cheat}</summary>
        <table class="mt-3 w-full text-left text-sm">
          <tbody>
            {CHEAT.map(([tok, d]) => (
              <tr key={tok} class="border-line border-b">
                <td class="py-1.5 pr-3 font-mono whitespace-nowrap">{tok}</td>
                <td class="py-1.5">{d[locale]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
