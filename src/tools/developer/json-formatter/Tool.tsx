import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatBytes } from '@/lib/format';
import { readJson, writeJson } from '@/lib/storage';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { excerpt, formatJson, utf8Bytes, MAX_DEPTH, type Indent, type JsonErrorCode } from './logic';

const T = {
  vi: {
    input: 'JSON đầu vào',
    openFile: 'Mở file .json',
    placeholder: '{"ten": "FastKit", "congCu": 30}',
    mode: 'Kiểu định dạng',
    pretty: 'Làm đẹp',
    minify: 'Rút gọn',
    indent: 'Thụt lề',
    spaces: '{n} dấu cách',
    tab: 'Tab',
    sortKeys: 'Sắp xếp khoá A → Z',
    valid: 'JSON hợp lệ.',
    sizes: 'Đầu vào {a} → kết quả {b}',
    where: 'Lỗi ở dòng {line}, cột {col}',
    output: 'Kết quả',
    file: 'du-lieu.json',
    errors: {
      empty: 'Chưa có nội dung JSON.',
      unexpectedEnd: 'JSON kết thúc đột ngột — có thể thiếu dấu đóng } ] hoặc ".',
      unexpectedChar:
        'Ký tự không hợp lệ “{c}”. Giá trị JSON phải là chuỗi, số, true, false, null, đối tượng hoặc mảng.',
      expectedColon: 'Thiếu dấu hai chấm “:” sau tên khoá.',
      expectedCommaOrBrace: 'Thiếu dấu phẩy “,” hoặc dấu đóng “}”.',
      expectedCommaOrBracket: 'Thiếu dấu phẩy “,” hoặc dấu đóng “]”.',
      expectedKey: 'Tên khoá phải đặt trong dấu nháy kép, ví dụ "ten".',
      trailingComma: 'Dấu phẩy thừa trước dấu đóng — JSON không cho phép dấu phẩy cuối.',
      singleQuote: 'JSON chỉ dùng nháy kép ("), không dùng nháy đơn (\').',
      comment: 'JSON không hỗ trợ chú thích (// hoặc /* */).',
      controlChar: 'Chuỗi chứa ký tự điều khiển (xuống dòng, tab…) chưa được escape. Dùng \\n, \\t.',
      badEscape: 'Chuỗi escape không hợp lệ. Chỉ dùng \\" \\\\ \\/ \\b \\f \\n \\r \\t hoặc \\uXXXX.',
      badNumber: 'Số không hợp lệ (ví dụ số 0 ở đầu như 01, hoặc dấu chấm thiếu chữ số).',
      extraData: 'Có nội dung thừa sau khi JSON đã kết thúc.',
      tooDeep: `JSON lồng nhau quá sâu (hơn ${MAX_DEPTH} cấp).`,
    },
  },
  en: {
    input: 'JSON input',
    openFile: 'Open .json file',
    placeholder: '{"name": "FastKit", "tools": 30}',
    mode: 'Format',
    pretty: 'Beautify',
    minify: 'Minify',
    indent: 'Indent',
    spaces: '{n} spaces',
    tab: 'Tab',
    sortKeys: 'Sort keys A → Z',
    valid: 'Valid JSON.',
    sizes: 'Input {a} → output {b}',
    where: 'Error at line {line}, column {col}',
    output: 'Result',
    file: 'data.json',
    errors: {
      empty: 'There is no JSON yet.',
      unexpectedEnd: 'Unexpected end of JSON — a closing } ] or " may be missing.',
      unexpectedChar:
        'Unexpected character “{c}”. A JSON value must be a string, number, true, false, null, object or array.',
      expectedColon: 'Missing colon “:” after the key.',
      expectedCommaOrBrace: 'Missing comma “,” or closing “}”.',
      expectedCommaOrBracket: 'Missing comma “,” or closing “]”.',
      expectedKey: 'Keys must be wrapped in double quotes, e.g. "name".',
      trailingComma: 'Trailing comma before a closing bracket — JSON does not allow it.',
      singleQuote: 'JSON uses double quotes ("), not single quotes (\').',
      comment: 'JSON does not support comments (// or /* */).',
      controlChar: 'A string contains an unescaped control character (newline, tab…). Use \\n, \\t.',
      badEscape: 'Invalid escape sequence. Only \\" \\\\ \\/ \\b \\f \\n \\r \\t or \\uXXXX are allowed.',
      badNumber: 'Invalid number (e.g. a leading zero like 01, or a dot without digits).',
      extraData: 'Unexpected content after the end of the JSON.',
      tooDeep: `JSON is nested too deeply (more than ${MAX_DEPTH} levels).`,
    },
  },
} as const;

interface Opts {
  minify: boolean;
  indent: Indent;
  sortKeys: boolean;
}
const OPT_KEY = 'json-formatter:opts';
const INDENTS: Indent[] = ['2', '4', 'tab'];

function loadOpts(): Opts {
  const v = readJson<Partial<Opts>>(OPT_KEY, {});
  return {
    minify: v.minify === true,
    indent: INDENTS.includes(v.indent as Indent) ? (v.indent as Indent) : '2',
    sortKeys: v.sortKeys === true,
  };
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [opts, setOpts] = useState<Opts>(loadOpts);
  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => {
    const next = { ...opts, [k]: v };
    setOpts(next);
    writeJson(OPT_KEY, next);
  };

  const live = useLive(
    () =>
      text.trim()
        ? formatJson(text, { indent: opts.minify ? null : opts.indent, sortKeys: opts.sortKeys })
        : null,
    [text, opts],
    text.length,
  );
  const r = live.value;
  const output = r?.ok ? r.output : '';

  return (
    <div class="space-y-5">
      <TextInput
        id="json-input"
        label={L.input}
        value={text}
        onChange={setText}
        locale={locale}
        rows={12}
        placeholder={L.placeholder}
        accept=".json,.txt,application/json,text/plain"
        fileLabel={L.openFile}
      />

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div class="seg" role="group" aria-label={L.mode}>
          <button type="button" aria-pressed={!opts.minify} onClick={() => set('minify', false)}>
            {L.pretty}
          </button>
          <button type="button" aria-pressed={opts.minify} onClick={() => set('minify', true)}>
            {L.minify}
          </button>
        </div>
        {!opts.minify && (
          <div class="seg" role="group" aria-label={L.indent}>
            {INDENTS.map((x) => (
              <button key={x} type="button" aria-pressed={opts.indent === x} onClick={() => set('indent', x)}>
                {x === 'tab' ? L.tab : fmt(L.spaces, { n: x })}
              </button>
            ))}
          </div>
        )}
        <label class="check">
          <input
            type="checkbox"
            checked={opts.sortKeys}
            onChange={(e) => set('sortKeys', e.currentTarget.checked)}
          />
          {L.sortKeys}
        </label>
      </div>

      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}

      <div aria-live="polite">
        {r && r.ok && (
          <div class="alert-success">
            <Icon name="check" class="mt-0.5 shrink-0" />
            <p>
              {L.valid}{' '}
              {fmt(L.sizes, {
                a: formatBytes(utf8Bytes(text), locale),
                b: formatBytes(utf8Bytes(output), locale),
              })}
            </p>
          </div>
        )}
        {r && !r.ok && <JsonError r={r} locale={locale} />}
      </div>

      <OutputBox
        id="json-output"
        label={L.output}
        value={output}
        locale={locale}
        filename={L.file}
        mime="application/json;charset=utf-8"
        rows={14}
      />
    </div>
  );
}

function JsonError({
  r,
  locale,
}: {
  r: { code: JsonErrorCode; line: number; col: number; found: string; lineText: string };
  locale: ToolProps['locale'];
}) {
  const L = T[locale];
  const ex = excerpt(r.lineText, r.col);
  const msg = fmt(L.errors[r.code], { c: r.found });
  return (
    <div class="alert-error" role="alert">
      <Icon name="alert" class="mt-0.5 shrink-0" />
      <div class="min-w-0 flex-1 space-y-2">
        <p class="font-semibold">{r.code === 'empty' ? msg : fmt(L.where, { line: r.line, col: r.col })}</p>
        {r.code !== 'empty' && (
          <>
            <p>{msg}</p>
            <pre class="bg-bg text-ink overflow-x-auto rounded-lg p-2 font-mono text-xs leading-relaxed">
              {ex.text}
              {'\n'}
              {' '.repeat(ex.caret)}^
            </pre>
          </>
        )}
      </div>
    </div>
  );
}
