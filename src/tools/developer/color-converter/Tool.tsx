import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { Locale } from '@/tools/registry';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { contrastRatio, formatAll, parseColor, rgbToHex, toPickerHex, wcag, type Formats, type Rgb } from './logic';

const T = {
  vi: {
    color: 'Mã màu',
    colorHint: 'Nhập HEX (#1e90ff), rgb(), hsl(), hsv(), cmyk() hoặc tên màu tiếng Anh (red, navy…).',
    picker: 'Chọn màu',
    invalid: 'Chưa đọc được mã màu này. Ví dụ hợp lệ: #ff6600, rgb(255, 102, 0), hsl(24, 100%, 50%).',
    swatch: 'Mẫu màu {c}',
    formats: 'Các định dạng',
    names: { hex: 'HEX', rgb: 'RGB', hsl: 'HSL', hsv: 'HSV / HSB', cmyk: 'CMYK' },
    cmykNote: 'CMYK ở đây là công thức chuyển đổi đơn giản, màu in thực tế còn phụ thuộc máy in và giấy.',
    contrast: 'Kiểm tra độ tương phản (WCAG)',
    fg: 'Màu chữ',
    bg: 'Màu nền',
    swap: 'Đổi chỗ chữ và nền',
    useAsFg: 'Dùng màu trên làm màu chữ',
    useAsBg: 'Dùng màu trên làm màu nền',
    ratio: 'Tỉ lệ tương phản',
    normal: 'Chữ thường',
    large: 'Chữ lớn (từ 24px, hoặc 18,7px đậm)',
    pass: 'Đạt',
    fail: 'Không đạt',
    sampleNormal: 'Chữ thường: Bầu trời Hà Nội hôm nay trong xanh.',
    sampleLarge: 'Chữ lớn đậm',
    alphaNote: 'Độ trong suốt (alpha) được bỏ qua khi tính tương phản.',
  },
  en: {
    color: 'Color code',
    colorHint: 'Enter HEX (#1e90ff), rgb(), hsl(), hsv(), cmyk() or a CSS color name (red, navy…).',
    picker: 'Pick a color',
    invalid: 'Could not read this color. Valid examples: #ff6600, rgb(255, 102, 0), hsl(24, 100%, 50%).',
    swatch: 'Color swatch {c}',
    formats: 'Formats',
    names: { hex: 'HEX', rgb: 'RGB', hsl: 'HSL', hsv: 'HSV / HSB', cmyk: 'CMYK' },
    cmykNote: 'CMYK here is a simple formula; real printed color also depends on the printer and paper.',
    contrast: 'Contrast checker (WCAG)',
    fg: 'Text color',
    bg: 'Background color',
    swap: 'Swap text and background',
    useAsFg: 'Use the color above as text color',
    useAsBg: 'Use the color above as background',
    ratio: 'Contrast ratio',
    normal: 'Normal text',
    large: 'Large text (24px+, or 18.7px+ bold)',
    pass: 'Pass',
    fail: 'Fail',
    sampleNormal: 'Normal text: the quick brown fox jumps over the lazy dog.',
    sampleLarge: 'Large bold text',
    alphaNote: 'Transparency (alpha) is ignored when computing contrast.',
  },
} as const;

const DEFAULTS = { color: '#1e90ff', fg: '#1f2937', bg: '#ffffff' };
const FORMAT_KEYS: (keyof Formats)[] = ['hex', 'rgb', 'hsl', 'hsv', 'cmyk'];

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [opts, set] = usePersisted('color-converter:opts', DEFAULTS);
  const [text, setText] = useState(opts.color);
  const parsed = parseColor(text);
  const [last, setLast] = useState<Rgb>(() => parseColor(opts.color) ?? parseColor(DEFAULTS.color)!);
  const color = parsed ?? last;
  const formats = formatAll(color);

  const update = (s: string) => {
    setText(s);
    const c = parseColor(s);
    if (c) {
      setLast(c);
      set('color', s.trim());
    }
  };

  return (
    <div class="space-y-6">
      <section class="space-y-3">
        <div class="flex flex-wrap items-end gap-3">
          <div class="min-w-0 flex-1 basis-64">
            <label for="cc-color" class="label">
              {L.color}
            </label>
            <input
              id="cc-color"
              type="text"
              class="field font-mono"
              value={text}
              autoComplete="off"
              spellcheck={false}
              maxLength={100}
              aria-invalid={!parsed}
              aria-describedby="cc-color-hint"
              onInput={(e) => update(e.currentTarget.value)}
            />
          </div>
          <label class="flex flex-col">
            <span class="label">{L.picker}</span>
            <input
              type="color"
              class="border-field h-11 w-16 cursor-pointer rounded-lg border bg-transparent p-1"
              value={toPickerHex(color)}
              onInput={(e) => update(e.currentTarget.value)}
            />
          </label>
        </div>
        <p id="cc-color-hint" class="hint">
          {L.colorHint}
        </p>
        <div aria-live="polite">{text.trim() && !parsed && <p class="alert-warning">{L.invalid}</p>}</div>
      </section>

      <div class="grid gap-4 md:grid-cols-[12rem_1fr]">
        <div
          class="checker border-line h-32 rounded-xl border md:h-full"
          role="img"
          aria-label={fmt(L.swatch, { c: formats.hex })}
        >
          <div class="h-full w-full rounded-xl" style={{ background: rgbToHex(color) }} />
        </div>
        <section class="card divide-line divide-y" aria-label={L.formats}>
          {FORMAT_KEYS.map((k) => (
            <div key={k} class="flex flex-wrap items-center gap-2 p-3">
              <p class="text-muted w-24 shrink-0 text-sm font-semibold">{L.names[k]}</p>
              <output class="min-w-0 flex-1 font-mono text-sm break-all">{formats[k]}</output>
              <CopyButton text={formats[k]} locale={locale} class="btn-secondary btn-sm" />
            </div>
          ))}
        </section>
      </div>
      <p class="hint">{L.cmykNote}</p>

      <ContrastChecker locale={locale} opts={opts} set={set} current={formats.hex} />
    </div>
  );
}

function ContrastChecker({
  locale,
  opts,
  set,
  current,
}: {
  locale: Locale;
  opts: typeof DEFAULTS;
  set: (k: keyof typeof DEFAULTS, v: string) => void;
  current: string;
}) {
  const L = T[locale];
  const [fgText, setFgText] = useState(opts.fg);
  const [bgText, setBgText] = useState(opts.bg);
  const fg = parseColor(fgText) ?? parseColor(opts.fg) ?? parseColor(DEFAULTS.fg)!;
  const bg = parseColor(bgText) ?? parseColor(opts.bg) ?? parseColor(DEFAULTS.bg)!;
  const ratio = contrastRatio(fg, bg);
  const v = wcag(ratio);
  const hasAlpha = fg.a < 1 || bg.a < 1;
  const half = formatNumber(4.5, locale, 1);

  const setColor = (which: 'fg' | 'bg', s: string) => {
    (which === 'fg' ? setFgText : setBgText)(s);
    if (parseColor(s)) set(which, s.trim());
  };

  const field = (which: 'fg' | 'bg', value: string, c: Rgb) => (
    <div class="flex items-end gap-2">
      <div class="min-w-0 flex-1">
        <label for={`cc-${which}`} class="label">
          {L[which]}
        </label>
        <input
          id={`cc-${which}`}
          type="text"
          class="field font-mono"
          value={value}
          autoComplete="off"
          spellcheck={false}
          maxLength={100}
          aria-invalid={!parseColor(value)}
          onInput={(e) => setColor(which, e.currentTarget.value)}
        />
      </div>
      <input
        type="color"
        aria-label={`${L.picker}: ${L[which]}`}
        class="border-field h-11 w-14 shrink-0 cursor-pointer rounded-lg border bg-transparent p-1"
        value={toPickerHex(c)}
        onInput={(e) => setColor(which, e.currentTarget.value)}
      />
    </div>
  );

  const verdict = (ok: boolean, level: string) => (
    <li class={`flex items-center gap-2 ${ok ? 'text-success' : 'text-error'}`}>
      <Icon name={ok ? 'check' : 'x'} size={18} />
      <span>
        {level}: {ok ? L.pass : L.fail}
      </span>
    </li>
  );

  return (
    <section class="card space-y-4 p-4">
      <h2 class="text-lg font-semibold">{L.contrast}</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        {field('fg', fgText, fg)}
        {field('bg', bgText, bg)}
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn-ghost btn-sm"
          onClick={() => {
            const a = fgText;
            setColor('fg', bgText);
            setColor('bg', a);
          }}
        >
          <Icon name="refresh" size={16} />
          {L.swap}
        </button>
        <button type="button" class="btn-ghost btn-sm" onClick={() => setColor('fg', current)}>
          {L.useAsFg}
        </button>
        <button type="button" class="btn-ghost btn-sm" onClick={() => setColor('bg', current)}>
          {L.useAsBg}
        </button>
      </div>

      <div
        class="border-line space-y-2 rounded-xl border p-4"
        style={{ color: rgbToHex(fg, false), background: rgbToHex(bg, false) }}
      >
        <p>{L.sampleNormal}</p>
        <p class="text-2xl font-bold">{L.sampleLarge}</p>
      </div>

      <div aria-live="polite" class="space-y-3">
        <p>
          {L.ratio}:{' '}
          <strong class="text-2xl">{formatNumber(Math.floor(ratio * 100) / 100, locale, 2)} : 1</strong>
        </p>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <p class="font-semibold">{L.normal}</p>
            <ul class="space-y-1 text-sm">
              {verdict(v.aaNormal, `AA (${half} : 1)`)}
              {verdict(v.aaaNormal, 'AAA (7 : 1)')}
            </ul>
          </div>
          <div>
            <p class="font-semibold">{L.large}</p>
            <ul class="space-y-1 text-sm">
              {verdict(v.aaLarge, 'AA (3 : 1)')}
              {verdict(v.aaaLarge, `AAA (${half} : 1)`)}
            </ul>
          </div>
        </div>
        {hasAlpha && <p class="hint">{L.alphaNote}</p>}
      </div>
    </section>
  );
}
