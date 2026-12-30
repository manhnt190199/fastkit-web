import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { t, fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { OutputBox, TextInput } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { buildFindSpec, type RegexTask } from '@/lib/textdev-kit/regex';
import { REGEX_TIMEOUT_MS, useRegexWorker } from '@/lib/textdev-kit/regex-client';
import { highlightSegments } from './logic';

const T = {
  vi: {
    input: 'Văn bản',
    find: 'Tìm',
    findPh: 'Từ hoặc cụm từ cần tìm',
    findRegexPh: 'Biểu thức chính quy, VD (\\d+)k',
    replace: 'Thay bằng',
    replacePh: 'Để trống để xoá chỗ tìm thấy',
    regex: 'Dùng biểu thức chính quy (regex)',
    matchCase: 'Phân biệt hoa thường',
    wholeWord: 'Chỉ khớp nguyên từ',
    regexHint: 'Trong ô “Thay bằng” dùng $1, $2… cho nhóm, $<ten> cho nhóm có tên, $& cho cả chuỗi khớp, $$ cho dấu $.',
    count: 'Tìm thấy {n} chỗ khớp',
    none: 'Không tìm thấy chỗ nào khớp.',
    busy: 'Đang tìm…',
    preview: 'Xem trước chỗ khớp',
    previewCut: 'Chỉ tô sáng {n} ký tự / {m} chỗ khớp đầu tiên.',
    output: 'Kết quả sau khi thay',
    useResult: 'Dùng kết quả làm văn bản gốc',
    errSyntax: 'Biểu thức chính quy không hợp lệ: {msg}',
    errTimeout: `Biểu thức chạy quá ${REGEX_TIMEOUT_MS / 1000} giây nên đã bị dừng (có thể do lồng nhau kiểu (a+)+). Hãy viết lại cho đơn giản hơn.`,
    errOther: 'Không xử lý được: {msg}',
    file: 'van-ban-da-thay.txt',
  },
  en: {
    input: 'Text',
    find: 'Find',
    findPh: 'Word or phrase to find',
    findRegexPh: 'Regular expression, e.g. (\\d+)k',
    replace: 'Replace with',
    replacePh: 'Leave empty to delete matches',
    regex: 'Use regular expression (regex)',
    matchCase: 'Match case',
    wholeWord: 'Whole words only',
    regexHint: 'In “Replace with” use $1, $2… for groups, $<name> for named groups, $& for the whole match, $$ for a literal $.',
    count: '{n} matches found',
    none: 'No matches found.',
    busy: 'Searching…',
    preview: 'Match preview',
    previewCut: 'Only the first {n} characters / {m} matches are highlighted.',
    output: 'Result after replacing',
    useResult: 'Use result as input',
    errSyntax: 'Invalid regular expression: {msg}',
    errTimeout: `The expression ran longer than ${REGEX_TIMEOUT_MS / 1000} seconds and was stopped (often caused by nesting like (a+)+). Try a simpler pattern.`,
    errOther: 'Could not process: {msg}',
    file: 'replaced-text.txt',
  },
} as const;

const PREVIEW_CHARS = 100_000;
const MAX_MATCHES = 5000;

interface Opts {
  regex: boolean;
  matchCase: boolean;
  wholeWord: boolean;
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setTextRaw] = useState('');
  const [ver, setVer] = useState(0);
  const setText = (v: string) => {
    setTextRaw(v);
    setVer((x) => x + 1);
  };
  const [find, setFind] = useState('');
  const [repl, setRepl] = useState('');
  const [o, set] = usePersisted<Opts>('find-replace:opts', { regex: false, matchCase: false, wholeWord: false });

  const task: RegexTask | null =
    find && text
      ? {
          op: 'replace',
          spec: buildFindSpec({ find, regex: o.regex, matchCase: o.matchCase, wholeWord: o.wholeWord }),
          text,
          replacement: repl,
          literal: !o.regex,
          max: MAX_MATCHES,
        }
      : null;
  const key = `${ver}\u0000${find}\u0000${repl}\u0000${o.regex}${o.matchCase}${o.wholeWord}`;
  const run = useRegexWorker(task, key);
  const res = run.result;
  const total = res?.matches.total ?? 0;
  const out = res?.replaced?.output ?? '';

  const segs = useMemo(
    () => (res && total ? highlightSegments(text, res.matches.matches, PREVIEW_CHARS) : []),
    [res],
  );

  const err = run.error
    ? run.error.code === 'syntax'
      ? fmt(L.errSyntax, { msg: run.error.message })
      : run.error.code === 'timeout'
        ? L.errTimeout
        : fmt(L.errOther, { msg: run.error.message.slice(0, 200) })
    : null;

  return (
    <div class="space-y-5">
      <TextInput id="fr-input" label={L.input} value={text} onChange={setText} locale={locale} rows={10} />
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="fr-find" class="label">
            {L.find}
          </label>
          <input
            id="fr-find"
            class="field font-mono"
            value={find}
            placeholder={o.regex ? L.findRegexPh : L.findPh}
            spellcheck={false}
            autoComplete="off"
            onInput={(e) => setFind(e.currentTarget.value)}
          />
        </div>
        <div>
          <label for="fr-repl" class="label">
            {L.replace}
          </label>
          <input
            id="fr-repl"
            class="field font-mono"
            value={repl}
            placeholder={L.replacePh}
            spellcheck={false}
            autoComplete="off"
            onInput={(e) => setRepl(e.currentTarget.value)}
          />
        </div>
      </div>
      <div class="flex flex-wrap gap-x-5">
        <label class="check">
          <input type="checkbox" checked={o.regex} onChange={(e) => set('regex', e.currentTarget.checked)} />
          {L.regex}
        </label>
        <label class="check">
          <input type="checkbox" checked={o.matchCase} onChange={(e) => set('matchCase', e.currentTarget.checked)} />
          {L.matchCase}
        </label>
        <label class="check">
          <input type="checkbox" checked={o.wholeWord} onChange={(e) => set('wholeWord', e.currentTarget.checked)} />
          {L.wholeWord}
        </label>
      </div>
      {o.regex && <p class="hint">{L.regexHint}</p>}

      <div aria-live="polite" class="space-y-3">
        {err && <ErrorMessage messages={err} />}
        {task && !err && (
          <p class="font-semibold">
            {run.busy && !res ? ui.processing : total ? fmt(L.count, { n: formatNumber(total, locale) }) : res ? L.none : L.busy}
          </p>
        )}
      </div>

      {segs.length > 0 && (
        <section class="space-y-1">
          <h2 class="label">{L.preview}</h2>
          <pre class="card max-h-80 overflow-auto p-3 font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
            {segs.map((s, i) =>
              s.mark ? (
                <mark key={i} class="bg-warning-soft text-ink rounded-sm">
                  {s.text}
                </mark>
              ) : (
                s.text
              ),
            )}
          </pre>
          {(text.length > PREVIEW_CHARS || total > MAX_MATCHES) && (
            <p class="hint">
              {fmt(L.previewCut, { n: formatNumber(PREVIEW_CHARS, locale), m: formatNumber(MAX_MATCHES, locale) })}
            </p>
          )}
        </section>
      )}

      <OutputBox
        id="fr-output"
        label={L.output}
        value={task && !err ? out : ''}
        locale={locale}
        filename={L.file}
        rows={10}
        extra={
          <button
            type="button"
            class="btn-ghost"
            disabled={!out || out === text || !!err}
            onClick={() => setText(out)}
          >
            {L.useResult}
          </button>
        }
      />
    </div>
  );
}
