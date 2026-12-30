import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatBytes } from '@/lib/format';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { formatXml, lineCol, parseBrowserError, XmlError, type XmlErrorCode } from './logic';

const T = {
  vi: {
    input: 'XML đầu vào',
    openFile: 'Mở file .xml',
    placeholder: '<?xml version="1.0" encoding="UTF-8"?><sach><ten>Truyện Kiều</ten></sach>',
    mode: 'Kiểu định dạng',
    pretty: 'Làm đẹp',
    minify: 'Rút gọn',
    indent: 'Thụt lề',
    spaces: '{n} dấu cách',
    tab: 'Tab',
    removeComments: 'Bỏ chú thích <!-- -->',
    valid: 'XML hợp lệ.',
    sizes: 'Đầu vào {a} → kết quả {b}',
    where: 'Lỗi ở dòng {line}, cột {col}',
    browserInvalid: 'Trình duyệt báo XML chưa hợp lệ',
    browserNote: 'Thông báo gốc của trình duyệt: {msg}',
    formattedAnyway: 'Kết quả bên dưới vẫn được định dạng theo cấu trúc thẻ, nhưng hãy sửa lỗi trước khi dùng.',
    output: 'Kết quả',
    file: 'du-lieu.xml',
    errors: {
      empty: 'Chưa có nội dung XML.',
      unclosedComment: 'Chú thích <!-- chưa được đóng bằng -->.',
      unclosedCdata: 'Khối <![CDATA[ chưa được đóng bằng ]]>.',
      unclosedTag: 'Thẻ chưa có dấu > đóng (hoặc thiếu dấu nháy trong thuộc tính).',
      unclosedPi: 'Khai báo <? chưa được đóng bằng ?>.',
      badTag: 'Tên thẻ không hợp lệ. Tên phải bắt đầu bằng chữ cái hoặc dấu _.',
      mismatch: 'Thẻ đóng </{tag}> không khớp với thẻ đang mở <{expected}>.',
      unexpectedClose: 'Thẻ đóng </{tag}> không có thẻ mở tương ứng.',
      unclosedElement: 'Thẻ <{tag}> chưa được đóng.',
      noRoot: 'Không tìm thấy phần tử gốc nào.',
      multipleRoots: 'XML chỉ được có một phần tử gốc, nhưng gặp thêm <{tag}>. Hãy bọc tất cả trong một thẻ chung.',
      textOutside: 'Có chữ nằm ngoài phần tử gốc.',
    } satisfies Record<XmlErrorCode, string>,
    privacy: 'XML chỉ được đọc để kiểm tra, không bao giờ được hiển thị như trang web hay gửi đi đâu.',
  },
  en: {
    input: 'XML input',
    openFile: 'Open .xml file',
    placeholder: '<?xml version="1.0" encoding="UTF-8"?><book><title>Example</title></book>',
    mode: 'Format',
    pretty: 'Beautify',
    minify: 'Minify',
    indent: 'Indent',
    spaces: '{n} spaces',
    tab: 'Tab',
    removeComments: 'Remove <!-- --> comments',
    valid: 'Valid XML.',
    sizes: 'Input {a} → output {b}',
    where: 'Error at line {line}, column {col}',
    browserInvalid: 'Your browser reports invalid XML',
    browserNote: 'Original browser message: {msg}',
    formattedAnyway: 'The result below is still formatted by tag structure, but fix the error before using it.',
    output: 'Result',
    file: 'data.xml',
    errors: {
      empty: 'There is no XML yet.',
      unclosedComment: 'A <!-- comment is not closed with -->.',
      unclosedCdata: 'A <![CDATA[ section is not closed with ]]>.',
      unclosedTag: 'A tag has no closing > (or an attribute is missing a quote).',
      unclosedPi: 'A <? declaration is not closed with ?>.',
      badTag: 'Invalid tag name. Names must start with a letter or underscore.',
      mismatch: 'Closing tag </{tag}> does not match the open tag <{expected}>.',
      unexpectedClose: 'Closing tag </{tag}> has no matching opening tag.',
      unclosedElement: 'Tag <{tag}> is never closed.',
      noRoot: 'No root element found.',
      multipleRoots: 'XML must have a single root element, but found another <{tag}>. Wrap everything in one element.',
      textOutside: 'There is text outside the root element.',
    } satisfies Record<XmlErrorCode, string>,
    privacy: 'Your XML is only parsed for checking. It is never rendered as a web page or sent anywhere.',
  },
} as const;

type Indent = '2' | '4' | 'tab';
const INDENTS: Indent[] = ['2', '4', 'tab'];
const DEFAULTS = { minify: false, indent: '2' as Indent, removeComments: false };

const utf8 = (s: string) => new TextEncoder().encode(s).length;

/** Kiểm tra bằng DOMParser trên một tài liệu tách rời (không bao giờ gắn vào trang). */
function browserCheck(text: string): ReturnType<typeof parseBrowserError> | null {
  if (typeof DOMParser === 'undefined' || /<parsererror\b/.test(text)) return null;
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const pe = doc.getElementsByTagName('parsererror')[0];
  if (!pe) return null;
  return parseBrowserError(pe.textContent ?? '');
}

type Result =
  | { kind: 'ok'; out: string; browser: ReturnType<typeof parseBrowserError> | null }
  | { kind: 'err'; code: XmlErrorCode; line: number; col: number; tag: string; expected: string };

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [opts, set] = usePersisted('xml-formatter:opts', DEFAULTS, { indent: INDENTS });

  const live = useLive(
    (): Result | null => {
      if (!text.trim()) return null;
      try {
        const out = formatXml(text, {
          indent: opts.minify ? null : opts.indent === 'tab' ? '\t' : ' '.repeat(Number(opts.indent)),
          removeComments: opts.removeComments,
        });
        return { kind: 'ok', out, browser: browserCheck(text) };
      } catch (e) {
        if (!(e instanceof XmlError)) throw e;
        const { line, col } = lineCol(text, e.pos);
        return { kind: 'err', code: e.code, line, col, tag: e.tag, expected: e.expected };
      }
    },
    [text, opts],
    text.length,
  );
  const r = live.value;
  const out = r?.kind === 'ok' ? r.out : '';

  return (
    <div class="space-y-5">
      <TextInput
        id="xml-input"
        label={L.input}
        value={text}
        onChange={setText}
        locale={locale}
        rows={12}
        placeholder={L.placeholder}
        accept=".xml,.txt,.svg,.xsd,.xsl,.rss,.plist,text/xml,application/xml,text/plain"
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
            checked={opts.removeComments}
            onChange={(e) => set('removeComments', e.currentTarget.checked)}
          />
          {L.removeComments}
        </label>
      </div>

      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}

      <div aria-live="polite">
        {r?.kind === 'ok' && !r.browser && (
          <div class="alert-success">
            <Icon name="check" class="mt-0.5 shrink-0" />
            <p>
              {L.valid} {fmt(L.sizes, { a: formatBytes(utf8(text), locale), b: formatBytes(utf8(out), locale) })}
            </p>
          </div>
        )}
        {r?.kind === 'ok' && r.browser && (
          <div class="alert-warning" role="alert">
            <Icon name="alert" class="mt-0.5 shrink-0" />
            <div class="min-w-0 space-y-1">
              <p class="font-semibold">
                {r.browser.line != null
                  ? `${L.browserInvalid} — ${fmt(L.where, { line: r.browser.line, col: r.browser.col ?? '?' })}`
                  : L.browserInvalid}
              </p>
              <p class="break-words">{fmt(L.browserNote, { msg: r.browser.message })}</p>
              <p>{L.formattedAnyway}</p>
            </div>
          </div>
        )}
        {r?.kind === 'err' && (
          <div class="alert-error" role="alert">
            <Icon name="alert" class="mt-0.5 shrink-0" />
            <div class="min-w-0 space-y-1">
              {r.code !== 'empty' && <p class="font-semibold">{fmt(L.where, { line: r.line, col: r.col })}</p>}
              <p class="break-words">{fmt(L.errors[r.code], { tag: r.tag, expected: r.expected })}</p>
            </div>
          </div>
        )}
      </div>

      <OutputBox
        id="xml-output"
        label={L.output}
        value={out}
        locale={locale}
        filename={L.file}
        mime="application/xml;charset=utf-8"
        rows={14}
      />
      <p class="hint">{L.privacy}</p>
    </div>
  );
}
