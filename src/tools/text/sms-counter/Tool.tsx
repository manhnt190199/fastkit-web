import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { Locale } from '@/tools/registry';
import { CopyButton } from '@/ui/CopyButton';
import { fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { TextInput } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { removeAccents } from '@/lib/vn/diacritics';
import { analyzeSms, isGsmChar, type SmsStats } from './logic';

const T = {
  vi: {
    input: 'Nội dung tin nhắn',
    placeholder: 'Nhập hoặc dán nội dung SMS…',
    encoding: 'Bảng mã',
    gsm: 'GSM-7 (không dấu)',
    ucs: 'UCS-2 (Unicode, có dấu)',
    chars: 'Ký tự',
    units: 'Đơn vị tính',
    segments: 'Số tin nhắn',
    remaining: 'Còn lại trong tin cuối',
    perSeg: 'Mỗi tin tối đa {n} đơn vị',
    single: '1 tin: tối đa {single}; tin ghép: {multi}/tin',
    ext: '{n} ký tự đặc biệt (^ { } [ ] ~ \\ | €) mỗi ký tự tính 2.',
    forcing: 'Các ký tự khiến tin nhắn chuyển sang UCS-2',
    times: '×{n}',
    preview: 'Xem trước (ký tự gây UCS-2 được tô đậm)',
    previewCut: 'Chỉ hiển thị {n} ký tự đầu.',
    showPlain: 'Xem bản không dấu (tiết kiệm số tin)',
    plain: 'Bản không dấu',
    plainStats: '{chars} ký tự · {enc} · {seg} tin',
    stillUcs: 'Bản không dấu vẫn còn ký tự ngoài GSM-7 (emoji, ký hiệu…), nên vẫn tính theo UCS-2.',
    saved: 'Giảm từ {a} xuống {b} tin.',
  },
  en: {
    input: 'Message text',
    placeholder: 'Type or paste your SMS…',
    encoding: 'Encoding',
    gsm: 'GSM-7 (plain)',
    ucs: 'UCS-2 (Unicode)',
    chars: 'Characters',
    units: 'Billable units',
    segments: 'Messages',
    remaining: 'Left in last message',
    perSeg: 'Up to {n} units per message',
    single: 'Single: up to {single}; multipart: {multi} each',
    ext: '{n} special characters (^ { } [ ] ~ \\ | €) count as 2 each.',
    forcing: 'Characters that force UCS-2',
    times: '×{n}',
    preview: 'Preview (characters forcing UCS-2 are highlighted)',
    previewCut: 'Only the first {n} characters are shown.',
    showPlain: 'Show a version without Vietnamese accents (fewer messages)',
    plain: 'Version without accents',
    plainStats: '{chars} characters · {enc} · {seg} messages',
    stillUcs: 'The plain version still contains characters outside GSM-7 (emoji, symbols…), so it is still UCS-2.',
    saved: 'Down from {a} to {b} messages.',
  },
} as const;

const PREVIEW_MAX = 3000;

function label(ch: string): string {
  const cp = ch.codePointAt(0)!;
  const code = `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
  return /^[\s\p{Cf}\p{Cc}\p{M}]$/u.test(ch) ? code : `${ch} ${code}`;
}

function Stats({ s, locale }: { s: SmsStats; locale: Locale }) {
  const L = T[locale];
  const n = (x: number) => formatNumber(x, locale);
  const items: [string, string][] = [
    [L.encoding, s.encoding === 'GSM-7' ? L.gsm : L.ucs],
    [L.chars, n(s.chars)],
    [L.units, n(s.units)],
    [L.segments, n(s.segments)],
    [L.remaining, n(s.remaining)],
  ];
  return (
    <div class="space-y-2">
      <dl class="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {items.map(([k, v]) => (
          <div key={k} class="card p-3">
            <dt class="text-muted text-xs">{k}</dt>
            <dd class="text-lg font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <p class="hint">
        {s.encoding === 'GSM-7'
          ? fmt(L.single, { single: 160, multi: 153 })
          : fmt(L.single, { single: 70, multi: 67 })}
        {s.extChars > 0 && ` · ${fmt(L.ext, { n: s.extChars })}`}
      </p>
    </div>
  );
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [text, setText] = useState('');
  const [opts, set] = usePersisted('sms-counter:opts', { showPlain: true });
  const stats = useMemo(() => analyzeSms(text), [text]);
  const plain = useMemo(() => (opts.showPlain && stats.encoding === 'UCS-2' ? removeAccents(text) : ''), [
    text,
    opts.showPlain,
    stats.encoding,
  ]);
  const plainStats = useMemo(() => (plain ? analyzeSms(plain) : null), [plain]);
  const previewChars = useMemo(() => [...text.slice(0, PREVIEW_MAX + 1)].slice(0, PREVIEW_MAX), [text]);

  return (
    <div class="space-y-5">
      <TextInput
        id="sms-input"
        label={L.input}
        value={text}
        onChange={setText}
        locale={locale}
        rows={6}
        maxChars={20_000}
        allowFile={false}
        spellcheck
        placeholder={L.placeholder}
      />
      <div aria-live="polite">
        <Stats s={stats} locale={locale} />
      </div>

      {stats.nonGsm.length > 0 && (
        <section class="space-y-3">
          <h2 class="text-lg font-semibold">{L.forcing}</h2>
          <ul class="flex flex-wrap gap-2">
            {stats.nonGsm.slice(0, 200).map((x) => (
              <li key={x.char} class="border-warning bg-warning-soft rounded-lg border px-2 py-1 font-mono text-sm">
                {label(x.char)} <span class="text-muted">{fmt(L.times, { n: x.count })}</span>
              </li>
            ))}
          </ul>
          <div>
            <p class="label">{L.preview}</p>
            <div class="field max-h-60 overflow-auto font-mono text-sm break-words whitespace-pre-wrap">
              {previewChars.map((ch, i) =>
                isGsmChar(ch) ? (
                  ch
                ) : (
                  <mark key={i} class="bg-warning-soft text-warning rounded px-0.5 font-bold">
                    {ch}
                  </mark>
                ),
              )}
            </div>
            {text.length > PREVIEW_MAX && <p class="hint mt-1">{fmt(L.previewCut, { n: PREVIEW_MAX })}</p>}
          </div>
        </section>
      )}

      <label class="check">
        <input type="checkbox" checked={opts.showPlain} onChange={(e) => set('showPlain', e.currentTarget.checked)} />
        {L.showPlain}
      </label>

      {plain && plainStats && (
        <section class="card space-y-3 p-4">
          <h2 class="text-lg font-semibold">{L.plain}</h2>
          <textarea class="field" rows={5} value={plain} readOnly aria-label={L.plain} spellcheck={false} />
          <p class="text-sm">
            {fmt(L.plainStats, {
              chars: formatNumber(plainStats.chars, locale),
              enc: plainStats.encoding,
              seg: formatNumber(plainStats.segments, locale),
            })}
            {plainStats.segments < stats.segments && ` ${fmt(L.saved, { a: stats.segments, b: plainStats.segments })}`}
          </p>
          {plainStats.encoding === 'UCS-2' && <p class="alert-warning">{L.stillUcs}</p>}
          <CopyButton text={plain} locale={locale} />
        </section>
      )}
    </div>
  );
}
