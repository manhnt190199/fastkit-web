import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { fromRoman, looksRoman, parseNumber, MAX, MIN, type Part } from './logic';

const T = {
  vi: {
    input: 'Nhập số thường hoặc số La Mã',
    placeholder: 'VD: 2026 hoặc MCMXCIV',
    hint: 'Công cụ tự nhận biết chiều chuyển đổi. Số từ {min} đến {max}.',
    toRoman: 'Số La Mã',
    toNumber: 'Số thường',
    explain: 'Cách đọc',
    sum: 'Tổng',
    examples: 'Ví dụ nhanh',
    reference: 'Bảng ký hiệu',
    symbol: 'Ký hiệu',
    value: 'Giá trị',
    errors: {
      empty: '',
      notInteger: 'Chỉ nhập số nguyên (không có phần thập phân) hoặc chữ số La Mã I, V, X, L, C, D, M.',
      range: 'Số La Mã chuẩn chỉ biểu diễn được số từ {min} đến {max}.',
      badChar: 'Ký tự “{c}” không phải chữ số La Mã. Chỉ dùng I, V, X, L, C, D, M.',
      invalid:
        'Số La Mã này viết không đúng chuẩn (VD: dùng IIII thay vì IV, VV, hay IC thay vì XCIX). Kiểm tra lại cách viết.',
      tooLarge: 'Số La Mã chuẩn tối đa là MMMCMXCIX (3999).',
    },
  },
  en: {
    input: 'Enter a number or a Roman numeral',
    placeholder: 'e.g. 2026 or MCMXCIV',
    hint: 'The direction is detected automatically. Numbers from {min} to {max}.',
    toRoman: 'Roman numeral',
    toNumber: 'Number',
    explain: 'Breakdown',
    sum: 'Total',
    examples: 'Quick examples',
    reference: 'Symbols',
    symbol: 'Symbol',
    value: 'Value',
    errors: {
      empty: '',
      notInteger: 'Enter a whole number or the Roman digits I, V, X, L, C, D, M.',
      range: 'Standard Roman numerals can only represent numbers from {min} to {max}.',
      badChar: '“{c}” is not a Roman numeral. Use only I, V, X, L, C, D, M.',
      invalid:
        'This Roman numeral is not written in standard form (e.g. IIII instead of IV, VV, or IC instead of XCIX). Please check it.',
      tooLarge: 'The largest standard Roman numeral is MMMCMXCIX (3999).',
    },
  },
} as const;

const SYMBOLS: [string, number][] = [
  ['I', 1],
  ['V', 5],
  ['X', 10],
  ['L', 50],
  ['C', 100],
  ['D', 500],
  ['M', 1000],
];
const EXAMPLES = ['2026', '1994', '49', 'XIV', 'MMXXVI', 'CDXLIV'];

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [text, setText] = useState('');

  const isRoman = looksRoman(text);
  let error: string | null = null;
  let result: { value: number; roman: string; parts: Part[] } | null = null;
  if (text.trim()) {
    if (isRoman) {
      const r = fromRoman(text);
      if (r.ok) result = { value: r.value, roman: text.trim().toUpperCase(), parts: r.parts };
      else error = fmt(L.errors[r.code], { c: r.found ?? '', min: MIN, max: MAX });
    } else {
      const r = parseNumber(text);
      if (r.ok) result = r;
      else error = fmt(L.errors[r.code], { min: MIN, max: MAX });
    }
  }
  const output = result ? (isRoman ? String(result.value) : result.roman) : '';

  return (
    <div class="space-y-5">
      <div>
        <label for="roman-input" class="label">
          {L.input}
        </label>
        <input
          id="roman-input"
          type="text"
          class="field font-mono text-lg"
          value={text}
          placeholder={L.placeholder}
          autoComplete="off"
          spellcheck={false}
          maxLength={40}
          aria-describedby="roman-hint"
          onInput={(e) => setText(e.currentTarget.value)}
        />
        <p id="roman-hint" class="hint mt-1">
          {fmt(L.hint, { min: MIN, max: formatNumber(MAX, locale) })}
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span class="hint">{L.examples}:</span>
          {EXAMPLES.map((x) => (
            <button key={x} type="button" class="btn-ghost btn-sm font-mono" onClick={() => setText(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" class="space-y-4">
        <ErrorMessage messages={error} />
        {result && (
          <>
            <div class="card space-y-3 p-4">
              <p class="text-muted text-sm">{isRoman ? L.toNumber : L.toRoman}</p>
              <p class="font-mono text-3xl font-bold break-all">{output}</p>
              <CopyButton text={output} locale={locale} />
            </div>
            <div class="card p-4">
              <h2 class="mb-2 text-lg font-semibold">{L.explain}</h2>
              <p class="font-mono break-words">
                {result.parts.map((p, i) => (
                  <span key={i}>
                    {i > 0 && ' + '}
                    <strong>{p.symbol}</strong> ({formatNumber(p.value, locale)})
                  </span>
                ))}
              </p>
              <p class="mt-2 font-mono">
                = {result.roman} = {formatNumber(result.value, locale)}
              </p>
            </div>
          </>
        )}
      </div>

      <div>
        <h2 class="mb-2 text-lg font-semibold">{L.reference}</h2>
        <div class="overflow-x-auto">
          <table class="w-full max-w-md text-sm">
            <thead>
              <tr class="border-line border-b">
                <th class="py-1 text-left">{L.symbol}</th>
                {SYMBOLS.map(([s]) => (
                  <th key={s} class="py-1 text-center font-mono">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th class="py-1 text-left font-normal">{L.value}</th>
                {SYMBOLS.map(([s, v]) => (
                  <td key={s} class="py-1 text-center font-mono">
                    {formatNumber(v, locale)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
