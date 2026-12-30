import { useEffect, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { readJson, writeJson } from '@/lib/storage';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { OutputBox } from '@/lib/text/ui';
import { clampCount, formatUuid, generateUuids, MAX_UUIDS, type UuidFormat, type UuidVersion } from './logic';

const T = {
  vi: {
    version: 'Phiên bản',
    v4: 'v4 (ngẫu nhiên)',
    v7: 'v7 (theo thời gian)',
    v4Hint: 'v4: 122 bit ngẫu nhiên, phổ biến nhất.',
    v7Hint:
      'v7: bắt đầu bằng thời điểm tạo (mili giây) → sắp xếp được theo thời gian, hợp làm khoá chính CSDL.',
    count: 'Số lượng (1–{max})',
    upper: 'Chữ hoa',
    noHyphens: 'Bỏ dấu gạch ngang',
    braces: 'Thêm ngoặc { }',
    generate: 'Tạo mới',
    output: 'Danh sách UUID ({n})',
    file: 'uuid.txt',
  },
  en: {
    version: 'Version',
    v4: 'v4 (random)',
    v7: 'v7 (time-ordered)',
    v4Hint: 'v4: 122 random bits, the most widely used.',
    v7Hint:
      'v7: starts with the creation time in milliseconds, so it sorts by time — great for database keys.',
    count: 'How many (1–{max})',
    upper: 'Uppercase',
    noHyphens: 'Remove hyphens',
    braces: 'Wrap in { }',
    generate: 'Generate',
    output: 'UUID list ({n})',
    file: 'uuids.txt',
  },
} as const;

interface Opts extends Required<UuidFormat> {
  version: UuidVersion;
  count: number;
}
const OPT_KEY = 'uuid-generator:opts';

function loadOpts(): Opts {
  const v = readJson<Partial<Opts>>(OPT_KEY, {});
  return {
    version: v.version === 'v7' ? 'v7' : 'v4',
    count: clampCount(Number(v.count ?? 10)),
    upper: v.upper === true,
    noHyphens: v.noHyphens === true,
    braces: v.braces === true,
  };
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [opts, setOpts] = useState<Opts>(loadOpts);
  const [countText, setCountText] = useState(String(opts.count));
  // Danh sách gốc (chữ thường, có gạch); định dạng chỉ áp dụng khi hiển thị.
  const [raw, setRaw] = useState<string[]>([]);

  const save = (next: Opts) => {
    setOpts(next);
    writeJson(OPT_KEY, next);
  };
  const regenerate = () => setRaw(generateUuids(opts.count, opts.version));
  useEffect(regenerate, [opts.count, opts.version]);

  const list = raw.map((u) => formatUuid(u, opts)).join('\n');

  return (
    <div class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div class="space-y-1">
          <p class="label">{L.version}</p>
          <div class="seg" role="group" aria-label={L.version}>
            {(['v4', 'v7'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={opts.version === v}
                onClick={() => save({ ...opts, version: v })}
              >
                {L[v]}
              </button>
            ))}
          </div>
          <p class="hint">{opts.version === 'v4' ? L.v4Hint : L.v7Hint}</p>
        </div>
        <div>
          <label for="uuid-count" class="label">
            {fmt(L.count, { max: MAX_UUIDS })}
          </label>
          <input
            id="uuid-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_UUIDS}
            class="field sm:w-40"
            value={countText}
            onInput={(e) => {
              const s = e.currentTarget.value;
              setCountText(s);
              const n = Number(s);
              if (s !== '' && Number.isFinite(n) && n >= 1) save({ ...opts, count: clampCount(n) });
            }}
            onBlur={() => setCountText(String(opts.count))}
          />
        </div>
      </div>

      <div class="flex flex-wrap gap-x-5">
        {(['upper', 'noHyphens', 'braces'] as const).map((k) => (
          <label key={k} class="check">
            <input
              type="checkbox"
              checked={opts[k]}
              onChange={(e) => save({ ...opts, [k]: e.currentTarget.checked })}
            />
            {L[k]}
          </label>
        ))}
      </div>

      <button type="button" class="btn-primary" onClick={regenerate}>
        <Icon name="refresh" />
        {L.generate}
      </button>

      <div aria-live="polite">
        <OutputBox
          id="uuid-output"
          label={fmt(L.output, { n: raw.length })}
          value={list}
          locale={locale}
          filename={L.file}
          rows={Math.min(12, Math.max(3, raw.length))}
        />
      </div>
    </div>
  );
}
