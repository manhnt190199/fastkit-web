import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { t, fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { fancy, STYLES, type Style } from './logic';

const T = {
  vi: {
    input: 'Nhập chữ cần tạo kiểu',
    placeholder: 'VD: Chúc mừng năm mới',
    sample: 'Chữ Đẹp FastKit 2026',
    chars: '{n}/{max} ký tự',
    note:
      'Đây là ký tự Unicode đặc biệt, không phải phông chữ: dán được vào Facebook, Instagram, TikTok, Zalo… Một số kiểu (nhất là kiểu có dấu tiếng Việt, gạch ngang, gạch chân) có thể hiển thị lệch dấu hoặc thành ô vuông trên máy cũ.',
    names: {
      bold: 'Chữ đậm (serif)',
      italic: 'Chữ nghiêng',
      boldItalic: 'Đậm nghiêng',
      sans: 'Không chân',
      sansBold: 'Không chân, đậm',
      sansItalic: 'Không chân, nghiêng',
      script: 'Chữ viết tay',
      boldScript: 'Viết tay đậm',
      fraktur: 'Chữ Gothic',
      doubleStruck: 'Chữ nét kép',
      monospace: 'Chữ máy đánh',
      smallCaps: 'Chữ hoa nhỏ',
      circled: 'Chữ khoanh tròn',
      fullwidth: 'Chữ rộng',
      strike: 'Gạch ngang',
      underline: 'Gạch chân',
      upsideDown: 'Lộn ngược (bỏ dấu)',
    },
    empty: 'Nhập chữ ở trên để xem các kiểu.',
  },
  en: {
    input: 'Type your text',
    placeholder: 'e.g. Happy new year',
    sample: 'Fancy Text FastKit 2026',
    chars: '{n}/{max} characters',
    note:
      'These are special Unicode characters, not a font, so they paste into Facebook, Instagram, TikTok and most apps. Some styles (especially with accents, strikethrough or underline) may look misaligned or show as boxes on older devices.',
    names: {
      bold: 'Bold (serif)',
      italic: 'Italic',
      boldItalic: 'Bold italic',
      sans: 'Sans-serif',
      sansBold: 'Sans-serif bold',
      sansItalic: 'Sans-serif italic',
      script: 'Script',
      boldScript: 'Bold script',
      fraktur: 'Gothic (Fraktur)',
      doubleStruck: 'Double-struck',
      monospace: 'Monospace',
      smallCaps: 'Small caps',
      circled: 'Circled',
      fullwidth: 'Fullwidth',
      strike: 'Strikethrough',
      underline: 'Underline',
      upsideDown: 'Upside down (accents removed)',
    },
    empty: 'Type something above to see the styles.',
  },
} as const;

const MAX = 1000;

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const results = useMemo(() => STYLES.map((s) => [s, text ? fancy(text, s) : ''] as [Style, string]), [text]);

  return (
    <div class="space-y-5">
      <div>
        <div class="mb-1 flex flex-wrap items-end justify-between gap-2">
          <label for="fancy-input" class="label mb-0">
            {L.input}
          </label>
          <button type="button" class="btn-ghost btn-sm" disabled={!text} onClick={() => setText('')}>
            <Icon name="trash" size={16} />
            {ui.clear}
          </button>
        </div>
        <textarea
          id="fancy-input"
          class="field min-h-0 font-sans text-base"
          rows={3}
          value={text}
          maxLength={MAX}
          placeholder={L.placeholder}
          onInput={(e) => setText(e.currentTarget.value)}
        />
        <div class="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p class="hint">{fmt(L.chars, { n: formatNumber(text.length, locale), max: formatNumber(MAX, locale) })}</p>
          {!text && (
            <button type="button" class="btn-ghost btn-sm" onClick={() => setText(L.sample)}>
              {L.sample}
            </button>
          )}
        </div>
      </div>
      <p class="alert-info">{L.note}</p>
      {!text ? (
        <p class="hint">{L.empty}</p>
      ) : (
        <ul class="space-y-3" aria-live="polite">
          {results.map(([s, out]) => (
            <li key={s} class="card flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <p class="text-muted text-xs font-semibold">{L.names[s]}</p>
                <p class="text-lg break-words whitespace-pre-wrap">{out}</p>
              </div>
              <div class="shrink-0">
                <CopyButton text={out} locale={locale} class="btn-secondary btn-sm" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
