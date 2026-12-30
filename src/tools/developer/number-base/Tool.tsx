import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { bitLength, groupDigits, groupSize, parseInBase, toBase, twosComplement, WIDTHS } from './logic';

const T = {
  vi: {
    input: 'Số cần chuyển',
    placeholder: 'VD: 255, -42, ff, 1010 1010',
    from: 'Hệ của số nhập vào',
    other: 'Khác',
    customFrom: 'Cơ số đầu vào (2–36)',
    customTo: 'Hệ tuỳ chọn (2–36)',
    group: 'Gom nhóm chữ số',
    upper: 'Chữ hoa (A–F)',
    names: { 2: 'Nhị phân (2)', 8: 'Bát phân (8)', 10: 'Thập phân (10)', 16: 'Thập lục phân (16)' },
    base: 'Hệ {n}',
    results: 'Kết quả',
    bits: 'Cần {n} bit để biểu diễn giá trị tuyệt đối.',
    twos: 'Bù hai (số nguyên có dấu)',
    twosHint:
      'Mẫu bit của số trong máy tính với độ rộng 8/16/32/64 bit. Cột “Có dấu” và “Không dấu” là hai cách đọc cùng một mẫu bit.',
    width: 'Độ rộng',
    pattern: 'Mẫu bit',
    hex: 'Hex',
    signed: 'Có dấu',
    unsigned: 'Không dấu',
    noFit: 'Không vừa {n} bit',
    errors: {
      empty: '',
      badBase: 'Cơ số phải từ 2 đến 36.',
      tooLong: 'Số quá dài (tối đa 4.096 chữ số).',
      badDigit: 'Ký tự “{c}” ở vị trí {pos} không phải chữ số hợp lệ của hệ {base}.',
    },
  },
  en: {
    input: 'Number to convert',
    placeholder: 'e.g. 255, -42, ff, 1010 1010',
    from: 'Input base',
    other: 'Other',
    customFrom: 'Input base (2–36)',
    customTo: 'Custom base (2–36)',
    group: 'Group digits',
    upper: 'Uppercase (A–F)',
    names: { 2: 'Binary (2)', 8: 'Octal (8)', 10: 'Decimal (10)', 16: 'Hexadecimal (16)' },
    base: 'Base {n}',
    results: 'Results',
    bits: '{n} bits are needed for the absolute value.',
    twos: "Two's complement (signed integers)",
    twosHint:
      'How the number is stored in 8/16/32/64-bit integers. “Signed” and “Unsigned” are two readings of the same bit pattern.',
    width: 'Width',
    pattern: 'Bit pattern',
    hex: 'Hex',
    signed: 'Signed',
    unsigned: 'Unsigned',
    noFit: 'Does not fit in {n} bits',
    errors: {
      empty: '',
      badBase: 'The base must be between 2 and 36.',
      tooLong: 'The number is too long (max 4,096 digits).',
      badDigit: 'Character “{c}” at position {pos} is not a valid base-{base} digit.',
    },
  },
} as const;

const COMMON = [2, 8, 10, 16] as const;
const DEFAULTS = { from: 10, custom: 36, group: true, upper: true };
const clampBase = (n: number) => Math.min(36, Math.max(2, Math.round(n) || 2));

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [text, setText] = useState('');
  const [opts, set] = usePersisted('number-base:opts', DEFAULTS);
  const from = clampBase(opts.from);
  const custom = clampBase(opts.custom);
  const isOther = !(COMMON as readonly number[]).includes(from);
  const [fromText, setFromText] = useState(String(isOther ? from : 36));
  const [customText, setCustomText] = useState(String(custom));

  const parsed = useMemo(() => (text.trim() ? parseInBase(text, from) : null), [text, from]);
  const value = parsed?.ok ? parsed.value : null;

  const display = (base: number) => {
    if (value == null) return { raw: '', shown: '' };
    const raw = toBase(value, base, opts.upper);
    const size = groupSize(base);
    const sep = base === 10 ? (locale === 'vi' ? '.' : ',') : ' ';
    return { raw, shown: opts.group && size ? groupDigits(raw, size, sep) : raw };
  };

  const rows: { key: string; label: string; base: number }[] = [
    ...COMMON.map((b) => ({ key: String(b), label: L.names[b], base: b })),
    { key: 'custom', label: fmt(L.base, { n: custom }), base: custom },
  ];

  const err =
    parsed && !parsed.ok && parsed.code !== 'empty'
      ? fmt(L.errors[parsed.code], {
          c: parsed.code === 'badDigit' ? parsed.char : '',
          pos: parsed.code === 'badDigit' ? parsed.pos : '',
          base: parsed.code === 'badDigit' ? parsed.base : from,
        })
      : null;

  return (
    <div class="space-y-5">
      <div>
        <label for="nb-input" class="label">
          {L.input}
        </label>
        <input
          id="nb-input"
          type="text"
          class="field font-mono"
          value={text}
          placeholder={L.placeholder}
          autoComplete="off"
          spellcheck={false}
          maxLength={5000}
          aria-invalid={!!err}
          aria-describedby={err ? 'nb-error' : undefined}
          onInput={(e) => setText(e.currentTarget.value)}
        />
      </div>

      <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <p class="label" id="nb-from-label">
            {L.from}
          </p>
          <div class="seg" role="group" aria-labelledby="nb-from-label">
            {COMMON.map((b) => (
              <button key={b} type="button" aria-pressed={from === b} onClick={() => set('from', b)}>
                {b}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={isOther}
              onClick={() => set('from', clampBase(Number(fromText) || 36))}
            >
              {L.other}
            </button>
          </div>
        </div>
        {isOther && (
          <div>
            <label for="nb-from" class="label">
              {L.customFrom}
            </label>
            <input
              id="nb-from"
              type="number"
              inputMode="numeric"
              min={2}
              max={36}
              class="field w-28"
              value={fromText}
              onInput={(e) => {
                const s = e.currentTarget.value;
                setFromText(s);
                const n = Number(s);
                if (Number.isInteger(n) && n >= 2 && n <= 36) set('from', n);
              }}
              onBlur={() => setFromText(String(from))}
            />
          </div>
        )}
        <div>
          <label for="nb-custom" class="label">
            {L.customTo}
          </label>
          <input
            id="nb-custom"
            type="number"
            inputMode="numeric"
            min={2}
            max={36}
            class="field w-28"
            value={customText}
            onInput={(e) => {
              const s = e.currentTarget.value;
              setCustomText(s);
              const n = Number(s);
              if (Number.isInteger(n) && n >= 2 && n <= 36) set('custom', n);
            }}
            onBlur={() => setCustomText(String(custom))}
          />
        </div>
      </div>

      <div class="flex flex-wrap gap-x-5">
        <label class="check">
          <input type="checkbox" checked={opts.group} onChange={(e) => set('group', e.currentTarget.checked)} />
          {L.group}
        </label>
        <label class="check">
          <input type="checkbox" checked={opts.upper} onChange={(e) => set('upper', e.currentTarget.checked)} />
          {L.upper}
        </label>
      </div>

      <div id="nb-error" aria-live="polite">
        <ErrorMessage messages={err} />
      </div>

      <section class="card divide-line divide-y" aria-label={L.results}>
        {rows.map((row) => {
          const d = display(row.base);
          return (
            <div key={row.key} class="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
              <p class="text-muted w-44 shrink-0 text-sm font-semibold">{row.label}</p>
              <output class="min-w-0 flex-1 font-mono text-sm break-all" aria-label={row.label}>
                {d.shown || '—'}
              </output>
              <CopyButton text={d.raw} locale={locale} class="btn-secondary btn-sm shrink-0" />
            </div>
          );
        })}
      </section>
      {value != null && (
        <p class="hint">{fmt(L.bits, { n: formatNumber(bitLength(value), locale) })}</p>
      )}

      {value != null && (
        <section class="space-y-2">
          <h2 class="text-lg font-semibold">{L.twos}</h2>
          <p class="hint">{L.twosHint}</p>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-line border-b">
                  <th scope="col" class="py-2 pr-3">{L.width}</th>
                  <th scope="col" class="py-2 pr-3">{L.pattern}</th>
                  <th scope="col" class="py-2 pr-3">{L.hex}</th>
                  <th scope="col" class="py-2 pr-3">{L.signed}</th>
                  <th scope="col" class="py-2">{L.unsigned}</th>
                </tr>
              </thead>
              <tbody>
                {WIDTHS.map((w) => {
                  const r = twosComplement(value, w);
                  return (
                    <tr key={w} class="border-line border-b align-top">
                      <th scope="row" class="py-2 pr-3 whitespace-nowrap">
                        {w} bit
                      </th>
                      {r.fits ? (
                        <>
                          <td class="py-2 pr-3 font-mono break-all">{groupDigits(r.binary, 4, ' ')}</td>
                          <td class="py-2 pr-3 font-mono whitespace-nowrap">{r.hex}</td>
                          <td class="py-2 pr-3 font-mono">{r.signed.toString()}</td>
                          <td class="py-2 font-mono">{r.unsigned.toString()}</td>
                        </>
                      ) : (
                        <td colSpan={4} class="text-muted py-2">
                          {fmt(L.noFit, { n: w })}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
