import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatNumber } from '@/lib/format';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { decodeEntities, encodeEntities, type EncodeScope, type EncodeStyle } from './logic';

const T = {
  vi: {
    direction: 'Chiều chuyển đổi',
    encode: 'Mã hoá',
    decode: 'Giải mã',
    scope: 'Ký tự cần mã hoá',
    special: 'Chỉ ký tự đặc biệt (& < > " \')',
    nonAscii: 'Thêm mọi ký tự ngoài ASCII (chữ có dấu, emoji…)',
    style: 'Dạng entity',
    named: 'Tên (&copy;)',
    decimal: 'Số thập phân (&#169;)',
    hex: 'Số hex (&#xA9;)',
    inputEncode: 'Văn bản hoặc HTML cần mã hoá',
    inputDecode: 'Chuỗi có HTML entity cần giải mã',
    placeholderEncode: '<p>Giá: 100.000 ₫ & miễn phí giao hàng</p>',
    placeholderDecode: '&lt;p&gt;Tom &amp; Jerry &copy; 2026&lt;/p&gt;',
    output: 'Kết quả',
    swap: 'Dùng kết quả làm đầu vào',
    decoded: 'Đã giải mã {n} entity.',
    unknown: 'Không nhận ra (giữ nguyên): {list}',
    file: 'html-entities.txt',
    note: 'Kết quả luôn hiển thị dạng chữ thuần, không bao giờ được chạy như HTML trên trang này.',
  },
  en: {
    direction: 'Direction',
    encode: 'Encode',
    decode: 'Decode',
    scope: 'Characters to encode',
    special: 'Special characters only (& < > " \')',
    nonAscii: 'Also every non-ASCII character (accents, emoji…)',
    style: 'Entity style',
    named: 'Named (&copy;)',
    decimal: 'Decimal (&#169;)',
    hex: 'Hex (&#xA9;)',
    inputEncode: 'Text or HTML to encode',
    inputDecode: 'Text with HTML entities to decode',
    placeholderEncode: '<p>Price: €100 & free shipping</p>',
    placeholderDecode: '&lt;p&gt;Tom &amp; Jerry &copy; 2026&lt;/p&gt;',
    output: 'Result',
    swap: 'Use result as input',
    decoded: 'Decoded {n} entities.',
    unknown: 'Not recognised (left as is): {list}',
    file: 'html-entities.txt',
    note: 'The result is always shown as plain text and is never run as HTML on this page.',
  },
} as const;

const DEFAULTS = { decode: false, scope: 'special' as EncodeScope, style: 'named' as EncodeStyle };
const SCOPES: EncodeScope[] = ['special', 'nonAscii'];
const STYLES: EncodeStyle[] = ['named', 'decimal', 'hex'];

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [opts, set] = usePersisted('html-entities:opts', DEFAULTS, { scope: SCOPES, style: STYLES });

  const live = useLive(
    () => {
      if (!text) return { out: '', count: 0, unknown: [] as string[] };
      if (opts.decode) {
        const r = decodeEntities(text);
        return { out: r.text, count: r.count, unknown: r.unknown };
      }
      return { out: encodeEntities(text, opts), count: 0, unknown: [] as string[] };
    },
    [text, opts],
    text.length,
  );
  const r = live.value;
  const out = r?.out ?? '';

  return (
    <div class="space-y-5">
      <div class="seg" role="group" aria-label={L.direction}>
        <button type="button" aria-pressed={!opts.decode} onClick={() => set('decode', false)}>
          {L.encode}
        </button>
        <button type="button" aria-pressed={opts.decode} onClick={() => set('decode', true)}>
          {L.decode}
        </button>
      </div>

      {!opts.decode && (
        <div class="grid gap-4 md:grid-cols-2">
          <fieldset>
            <legend class="label">{L.scope}</legend>
            {SCOPES.map((s) => (
              <label key={s} class="check flex">
                <input
                  type="radio"
                  name="he-scope"
                  checked={opts.scope === s}
                  onChange={() => set('scope', s)}
                />
                {L[s]}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend class="label">{L.style}</legend>
            {STYLES.map((s) => (
              <label key={s} class="check flex">
                <input type="radio" name="he-style" checked={opts.style === s} onChange={() => set('style', s)} />
                <span class="font-mono text-sm">{L[s]}</span>
              </label>
            ))}
          </fieldset>
        </div>
      )}

      <TextInput
        id="he-input"
        label={opts.decode ? L.inputDecode : L.inputEncode}
        value={text}
        onChange={setText}
        locale={locale}
        rows={8}
        placeholder={opts.decode ? L.placeholderDecode : L.placeholderEncode}
        accept=".txt,.html,.htm,text/plain,text/html"
      />

      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}

      <div aria-live="polite">
        {opts.decode && r && text && (
          <p class="hint">
            {fmt(L.decoded, { n: formatNumber(r.count, locale) })}
            {r.unknown.length > 0 && ` ${fmt(L.unknown, { list: r.unknown.join(' ') })}`}
          </p>
        )}
      </div>

      <OutputBox
        id="he-output"
        label={L.output}
        value={out}
        locale={locale}
        filename={L.file}
        rows={8}
        extra={
          <button
            type="button"
            class="btn-ghost"
            disabled={!out}
            onClick={() => {
              setText(out);
              set('decode', !opts.decode);
            }}
          >
            <Icon name="refresh" />
            {L.swap}
          </button>
        }
      />
      <p class="hint">{L.note}</p>
    </div>
  );
}
