import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatNumber } from '@/lib/format';
import { readJson, writeJson } from '@/lib/storage';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { dedupeLines, type DedupeOptions, type SortMode } from '@/lib/text/dedupe';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';

const T = {
  vi: {
    input: 'Danh sách (mỗi mục một dòng)',
    options: 'Tuỳ chọn',
    ignoreCase: 'Không phân biệt hoa/thường',
    trim: 'Bỏ khoảng trắng đầu/cuối dòng',
    removeEmpty: 'Bỏ dòng trống',
    onlyDuplicates: 'Chỉ giữ các dòng bị trùng (tìm trùng)',
    sort: 'Sắp xếp',
    sorts: { none: 'Giữ nguyên', asc: 'A → Z', desc: 'Z → A', length: 'Theo độ dài' },
    before: 'Dòng ban đầu',
    after: 'Còn lại',
    removed: 'Đã bỏ',
    groups: 'Nhóm trùng',
    outputUnique: 'Danh sách đã lọc',
    outputDup: 'Các dòng bị trùng',
    fileUnique: 'danh-sach-da-loc.txt',
    fileDup: 'dong-bi-trung.txt',
  },
  en: {
    input: 'List (one item per line)',
    options: 'Options',
    ignoreCase: 'Ignore case',
    trim: 'Trim spaces at start/end of lines',
    removeEmpty: 'Remove empty lines',
    onlyDuplicates: 'Only keep lines that are duplicated (find duplicates)',
    sort: 'Sort',
    sorts: { none: 'Keep order', asc: 'A → Z', desc: 'Z → A', length: 'By length' },
    before: 'Lines before',
    after: 'Lines after',
    removed: 'Removed',
    groups: 'Duplicate groups',
    outputUnique: 'Cleaned list',
    outputDup: 'Duplicated lines',
    fileUnique: 'unique-lines.txt',
    fileDup: 'duplicate-lines.txt',
  },
} as const;

type Opts = Required<DedupeOptions>;
const OPT_KEY = 'remove-duplicate-lines:opts';
const DEFAULTS: Opts = {
  ignoreCase: false,
  trim: true,
  removeEmpty: true,
  sort: 'none',
  onlyDuplicates: false,
};
const SORTS: SortMode[] = ['none', 'asc', 'desc', 'length'];

function loadOpts(): Opts {
  const v = readJson<Partial<Opts>>(OPT_KEY, {});
  const o = { ...DEFAULTS };
  for (const k of ['ignoreCase', 'trim', 'removeEmpty', 'onlyDuplicates'] as const) {
    if (typeof v[k] === 'boolean') o[k] = v[k];
  }
  if (SORTS.includes(v.sort as SortMode)) o.sort = v.sort as SortMode;
  return o;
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
  const live = useLive(() => dedupeLines(text, opts), [text, opts], text.length);
  const r = live.value;
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const out = r ? r.lines.join(nl) : '';
  const n = (v: number | undefined) => formatNumber(v ?? 0, locale);

  const checks: [keyof Opts, string][] = [
    ['ignoreCase', L.ignoreCase],
    ['trim', L.trim],
    ['removeEmpty', L.removeEmpty],
    ['onlyDuplicates', L.onlyDuplicates],
  ];

  return (
    <div class="space-y-5">
      <TextInput id="dl-input" label={L.input} value={text} onChange={setText} locale={locale} rows={10} />

      <fieldset class="card space-y-3 p-4">
        <legend class="label px-1">{L.options}</legend>
        <div class="grid gap-x-4 sm:grid-cols-2">
          {checks.map(([k, label]) => (
            <label key={k} class="check">
              <input
                type="checkbox"
                checked={opts[k] as boolean}
                onChange={(e) => set(k, e.currentTarget.checked)}
              />
              {label}
            </label>
          ))}
        </div>
        <div role="group" aria-label={L.sort} class="space-y-1">
          <p class="text-muted text-sm">{L.sort}</p>
          <div class="seg">
            {SORTS.map((s) => (
              <button key={s} type="button" aria-pressed={opts.sort === s} onClick={() => set('sort', s)}>
                {L.sorts[s]}
              </button>
            ))}
          </div>
        </div>
      </fieldset>

      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}

      <dl class="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-live="polite">
        {(
          [
            [L.before, n(r?.before)],
            [L.after, n(r?.after)],
            [L.removed, n(r?.removed)],
            [L.groups, n(r?.duplicateGroups)],
          ] as const
        ).map(([label, value]) => (
          <div key={label} class="card p-4">
            <dt class="text-muted text-sm">{label}</dt>
            <dd class="text-2xl font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>

      <OutputBox
        id="dl-output"
        label={opts.onlyDuplicates ? L.outputDup : L.outputUnique}
        value={out}
        locale={locale}
        filename={opts.onlyDuplicates ? L.fileDup : L.fileUnique}
        rows={10}
      />
    </div>
  );
}
