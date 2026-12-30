import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import {
  DIALECTS,
  DIALECT_IDS,
  INDENTS,
  KEYWORD_CASES,
  SqlFormatError,
  formatSql,
  minifySql,
  type DialectId,
  type Indent,
} from './logic';

const T = {
  vi: {
    input: 'Câu lệnh SQL',
    openFile: 'Mở file .sql',
    placeholder: "select id, ten from khach_hang where tinh = 'Hà Nội' order by id desc",
    dialect: 'Hệ quản trị CSDL',
    mode: 'Kiểu định dạng',
    pretty: 'Làm đẹp',
    minify: 'Rút gọn',
    keywordCase: 'Từ khoá',
    cases: { upper: 'IN HOA', lower: 'chữ thường', preserve: 'Giữ nguyên' },
    indent: 'Thụt lề',
    spaces: '{n} dấu cách',
    tab: 'Tab',
    output: 'Kết quả',
    file: 'truy-van.sql',
    where: 'Không định dạng được (dòng {line}, cột {col}).',
    whereNoPos: 'Không định dạng được câu lệnh.',
    hint: 'Kiểm tra lại dấu ngoặc, dấu nháy hoặc thử chọn đúng hệ quản trị CSDL. Chi tiết: {msg}',
    note: 'Công cụ chỉ sắp xếp lại khoảng trắng và chữ hoa/thường, không chạy hay kiểm tra ý nghĩa câu lệnh.',
  },
  en: {
    input: 'SQL query',
    openFile: 'Open .sql file',
    placeholder: "select id, name from customers where city = 'Hanoi' order by id desc",
    dialect: 'Database',
    mode: 'Format',
    pretty: 'Beautify',
    minify: 'Minify',
    keywordCase: 'Keywords',
    cases: { upper: 'UPPERCASE', lower: 'lowercase', preserve: 'Keep as is' },
    indent: 'Indent',
    spaces: '{n} spaces',
    tab: 'Tab',
    output: 'Result',
    file: 'query.sql',
    where: 'Could not format the query (line {line}, column {col}).',
    whereNoPos: 'Could not format the query.',
    hint: 'Check brackets and quotes, or pick the right database dialect. Details: {msg}',
    note: 'This tool only rearranges whitespace and letter case. It does not run or validate the meaning of your query.',
  },
} as const;

const DEFAULTS = {
  dialect: 'sql' as DialectId,
  keywordCase: 'upper' as 'upper' | 'lower' | 'preserve',
  indent: '2' as Indent,
  minify: false,
};

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [opts, set] = usePersisted('sql-formatter:opts', DEFAULTS, {
    dialect: DIALECT_IDS,
    keywordCase: KEYWORD_CASES,
    indent: INDENTS,
  });

  const live = useLive(
    () => {
      if (!text.trim()) return { ok: true as const, out: '' };
      try {
        return { ok: true as const, out: opts.minify ? minifySql(text, opts.dialect) : formatSql(text, opts) };
      } catch (e) {
        if (e instanceof SqlFormatError) return { ok: false as const, err: e };
        throw e;
      }
    },
    [text, opts],
    text.length,
  );
  const r = live.value;
  const out = r?.ok ? r.out : '';

  return (
    <div class="space-y-5">
      <TextInput
        id="sql-input"
        label={L.input}
        value={text}
        onChange={setText}
        locale={locale}
        rows={10}
        placeholder={L.placeholder}
        accept=".sql,.txt,text/plain,application/sql"
        fileLabel={L.openFile}
      />

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="sql-dialect" class="label">
            {L.dialect}
          </label>
          <select
            id="sql-dialect"
            class="field"
            value={opts.dialect}
            onChange={(e) => set('dialect', e.currentTarget.value as DialectId)}
          >
            {DIALECT_IDS.map((id) => (
              <option key={id} value={id}>
                {locale === 'vi' ? DIALECTS[id].label : DIALECTS[id].labelEn}
              </option>
            ))}
          </select>
        </div>
        <div>
          <p class="label" id="sql-mode-label">
            {L.mode}
          </p>
          <div class="seg" role="group" aria-labelledby="sql-mode-label">
            <button type="button" aria-pressed={!opts.minify} onClick={() => set('minify', false)}>
              {L.pretty}
            </button>
            <button type="button" aria-pressed={opts.minify} onClick={() => set('minify', true)}>
              {L.minify}
            </button>
          </div>
        </div>
      </div>

      {!opts.minify && (
        <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div>
            <p class="label" id="sql-case-label">
              {L.keywordCase}
            </p>
            <div class="seg" role="group" aria-labelledby="sql-case-label">
              {KEYWORD_CASES.map((c) => (
                <button key={c} type="button" aria-pressed={opts.keywordCase === c} onClick={() => set('keywordCase', c)}>
                  {L.cases[c]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p class="label" id="sql-indent-label">
              {L.indent}
            </p>
            <div class="seg" role="group" aria-labelledby="sql-indent-label">
              {INDENTS.map((x) => (
                <button key={x} type="button" aria-pressed={opts.indent === x} onClick={() => set('indent', x)}>
                  {x === 'tab' ? L.tab : fmt(L.spaces, { n: x })}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <div aria-live="polite">
        {r && !r.ok && (
          <div class="alert-error" role="alert">
            <Icon name="alert" class="mt-0.5 shrink-0" />
            <div class="min-w-0 space-y-1">
              <p class="font-semibold">
                {r.err.line != null ? fmt(L.where, { line: r.err.line, col: r.err.col ?? '?' }) : L.whereNoPos}
              </p>
              <p class="break-words">{fmt(L.hint, { msg: r.err.message })}</p>
            </div>
          </div>
        )}
      </div>

      <OutputBox
        id="sql-output"
        label={L.output}
        value={out}
        locale={locale}
        filename={L.file}
        mime="application/sql;charset=utf-8"
        rows={14}
      />
      <p class="hint">{L.note}</p>
    </div>
  );
}
