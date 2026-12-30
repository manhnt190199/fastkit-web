import { useEffect, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { readJson, writeJson } from '@/lib/storage';
import { formatNumber } from '@/lib/format';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import {
  clampLength,
  entropyBits,
  generatePasswords,
  strength,
  MAX_COUNT,
  MAX_LENGTH,
  MIN_LENGTH,
  type Group,
  type Strength,
} from './logic';

const T = {
  vi: {
    length: 'Độ dài',
    lengthNumber: 'Độ dài (số ký tự)',
    groups: 'Loại ký tự',
    upper: 'Chữ hoa (A–Z)',
    lower: 'Chữ thường (a–z)',
    digits: 'Chữ số (0–9)',
    symbols: 'Ký hiệu (!#$%…)',
    ambiguous: 'Loại ký tự dễ nhầm (I l 1 | O 0 o)',
    count: 'Số mật khẩu (1–{max})',
    generate: 'Tạo mật khẩu mới',
    strength: 'Độ mạnh',
    bits: '≈ {n} bit entropy',
    levels: { weak: 'Yếu', fair: 'Trung bình', strong: 'Mạnh', veryStrong: 'Rất mạnh' },
    result: 'Mật khẩu đã tạo',
    copyAll: 'Sao chép tất cả',
    copyOne: 'Sao chép',
    privacy: 'Mật khẩu được tạo ngay trên trình duyệt của bạn, không gửi đi đâu và không được lưu lại.',
  },
  en: {
    length: 'Length',
    lengthNumber: 'Length (characters)',
    groups: 'Character types',
    upper: 'Uppercase (A–Z)',
    lower: 'Lowercase (a–z)',
    digits: 'Numbers (0–9)',
    symbols: 'Symbols (!#$%…)',
    ambiguous: 'Exclude look-alike characters (I l 1 | O 0 o)',
    count: 'How many (1–{max})',
    generate: 'Generate new passwords',
    strength: 'Strength',
    bits: '≈ {n} bits of entropy',
    levels: { weak: 'Weak', fair: 'Fair', strong: 'Strong', veryStrong: 'Very strong' },
    result: 'Generated passwords',
    copyAll: 'Copy all',
    copyOne: 'Copy',
    privacy: 'Passwords are generated in your browser. They are never sent anywhere and never stored.',
  },
} as const;

const ALL: Group[] = ['upper', 'lower', 'digits', 'symbols'];
const BAR: Record<Strength, string> = {
  weak: 'bg-error',
  fair: 'bg-warning',
  strong: 'bg-primary',
  veryStrong: 'bg-success',
};

interface Opts {
  length: number;
  groups: Group[];
  excludeAmbiguous: boolean;
  count: number;
}
const OPT_KEY = 'password-generator:opts';

function loadOpts(): Opts {
  const v = readJson<Partial<Opts>>(OPT_KEY, {});
  const groups = Array.isArray(v.groups) ? ALL.filter((g) => v.groups!.includes(g)) : ALL;
  return {
    length: clampLength(Number(v.length ?? 16)),
    groups: groups.length ? groups : ALL,
    excludeAmbiguous: v.excludeAmbiguous === true,
    count: Math.min(MAX_COUNT, Math.max(1, Math.round(Number(v.count)) || 5)),
  };
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [opts, setOpts] = useState<Opts>(loadOpts);
  const [lenText, setLenText] = useState(String(opts.length));
  const [countText, setCountText] = useState(String(opts.count));
  const [list, setList] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const save = (next: Opts) => {
    setOpts(next);
    writeJson(OPT_KEY, next); // chỉ lưu tuỳ chọn, KHÔNG lưu mật khẩu
  };
  const setLength = (n: number) => {
    const len = clampLength(n);
    setLenText(String(len));
    save({ ...opts, length: len });
  };

  const generate = () => {
    try {
      setList(generatePasswords(opts, opts.count));
      setError(null);
    } catch (e) {
      setList([]);
      setError(describeError(e, ui));
    }
  };
  useEffect(generate, [opts]);

  const bits = entropyBits(opts);
  const level = strength(bits);
  const pct = Math.min(100, Math.round((bits / 128) * 100));

  return (
    <div class="space-y-5">
      <div class="card space-y-4 p-4">
        <div class="grid gap-3 sm:grid-cols-[1fr_8rem] sm:items-end">
          <div>
            <label for="pw-range" class="label">
              {L.length}: {opts.length}
            </label>
            <input
              id="pw-range"
              type="range"
              min={MIN_LENGTH}
              max={MAX_LENGTH}
              value={opts.length}
              class="accent-primary h-11 w-full cursor-pointer"
              onInput={(e) => setLength(Number(e.currentTarget.value))}
            />
          </div>
          <div>
            <label for="pw-len" class="label">
              {L.lengthNumber}
            </label>
            <input
              id="pw-len"
              type="number"
              inputMode="numeric"
              min={MIN_LENGTH}
              max={MAX_LENGTH}
              class="field"
              value={lenText}
              onInput={(e) => {
                const s = e.currentTarget.value;
                setLenText(s);
                const n = Number(s);
                if (s !== '' && n >= MIN_LENGTH && n <= MAX_LENGTH) save({ ...opts, length: Math.round(n) });
              }}
              onBlur={() => setLength(Number(lenText))}
            />
          </div>
        </div>

        <fieldset>
          <legend class="label">{L.groups}</legend>
          <div class="grid gap-x-4 sm:grid-cols-2">
            {ALL.map((g) => {
              const on = opts.groups.includes(g);
              // Không cho bỏ chọn nhóm cuối cùng.
              const last = on && opts.groups.length === 1;
              return (
                <label key={g} class="check">
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={last}
                    onChange={(e) =>
                      save({
                        ...opts,
                        groups: e.currentTarget.checked
                          ? ALL.filter((x) => x === g || opts.groups.includes(x))
                          : opts.groups.filter((x) => x !== g),
                      })
                    }
                  />
                  {L[g]}
                </label>
              );
            })}
          </div>
          <label class="check">
            <input
              type="checkbox"
              checked={opts.excludeAmbiguous}
              onChange={(e) => save({ ...opts, excludeAmbiguous: e.currentTarget.checked })}
            />
            {L.ambiguous}
          </label>
        </fieldset>

        <div class="sm:w-56">
          <label for="pw-count" class="label">
            {fmt(L.count, { max: MAX_COUNT })}
          </label>
          <input
            id="pw-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_COUNT}
            class="field"
            value={countText}
            onInput={(e) => {
              const s = e.currentTarget.value;
              setCountText(s);
              const n = Math.round(Number(s));
              if (s !== '' && n >= 1 && n <= MAX_COUNT) save({ ...opts, count: n });
            }}
            onBlur={() => setCountText(String(opts.count))}
          />
        </div>
      </div>

      <div class="space-y-1.5" aria-live="polite">
        <div class="flex flex-wrap justify-between gap-2 text-sm">
          <span>
            {L.strength}: <strong>{L.levels[level]}</strong>
          </span>
          <span class="text-muted">{fmt(L.bits, { n: formatNumber(bits, locale) })}</span>
        </div>
        {/* Không dùng class .progress: CSS của nó (ngoài layer) sẽ đè màu theo mức độ. */}
        <div class="bg-surface-2 h-2 w-full overflow-hidden rounded-full" aria-hidden="true">
          <span
            class={`block h-full rounded-full transition-[width] ${BAR[level]}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <button type="button" class="btn-primary" onClick={generate}>
        <Icon name="refresh" />
        {L.generate}
      </button>
      <ErrorMessage messages={error} />

      <section class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-semibold">{L.result}</h2>
          {list.length > 1 && <CopyButton text={list.join('\n')} locale={locale} label={L.copyAll} />}
        </div>
        <ul class="space-y-2" aria-live="polite">
          {list.map((p, i) => (
            <li key={`${i}-${p}`} class="card flex items-center gap-2 py-1 pr-1 pl-3">
              <code class="min-w-0 flex-1 font-mono text-base break-all">{p}</code>
              <CopyButton text={p} locale={locale} class="btn-ghost btn-sm shrink-0" label={L.copyOne} />
            </li>
          ))}
        </ul>
        <p class="hint flex items-start gap-1.5">
          <Icon name="shield" size={16} class="mt-0.5 shrink-0" />
          {L.privacy}
        </p>
      </section>
    </div>
  );
}
