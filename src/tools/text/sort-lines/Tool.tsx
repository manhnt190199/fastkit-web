import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { DEFAULT_SORT, SORT_MODES, sortLines, type SortOptions } from './logic';

const T = {
  vi: {
    input: 'Danh sách (mỗi dòng một mục)',
    placeholder: 'Nguyễn Văn An\nTrần Thị Bình\nLê Văn Cường…',
    mode: 'Cách sắp xếp',
    modes: {
      alpha: 'A → Z (tiếng Việt)',
      natural: 'Số tự nhiên (1, 2, 10)',
      length: 'Theo độ dài',
      reverse: 'Đảo ngược thứ tự',
      shuffle: 'Trộn ngẫu nhiên',
    },
    order: 'Chiều',
    asc: 'Tăng dần',
    desc: 'Giảm dần',
    ignoreCase: 'Không phân biệt hoa thường',
    dedupe: 'Xoá dòng trùng',
    removeEmpty: 'Xoá dòng trống',
    trim: 'Bỏ khoảng trắng đầu/cuối dòng',
    reshuffle: 'Trộn lại',
    output: 'Kết quả',
    stats: '{n} dòng · bỏ {d} dòng trùng · bỏ {e} dòng trống',
    useResult: 'Dùng kết quả làm văn bản gốc',
    file: 'danh-sach-da-sap-xep.txt',
  },
  en: {
    input: 'List (one item per line)',
    placeholder: 'Banana\nApple\nCherry…',
    mode: 'Sort by',
    modes: {
      alpha: 'A → Z (alphabetical)',
      natural: 'Natural (1, 2, 10)',
      length: 'Length',
      reverse: 'Reverse order',
      shuffle: 'Shuffle',
    },
    order: 'Order',
    asc: 'Ascending',
    desc: 'Descending',
    ignoreCase: 'Case-insensitive',
    dedupe: 'Remove duplicates',
    removeEmpty: 'Remove empty lines',
    trim: 'Trim spaces on each line',
    reshuffle: 'Shuffle again',
    output: 'Result',
    stats: '{n} lines · {d} duplicates removed · {e} empty lines removed',
    useResult: 'Use result as input',
    file: 'sorted-lines.txt',
  },
} as const;

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [nonce, setNonce] = useState(0);
  const [o, set] = usePersisted<SortOptions>('sort-lines:opts', DEFAULT_SORT, { mode: SORT_MODES });
  const live = useLive(() => (text ? sortLines(text, o) : null), [text, o, nonce], text.length);
  const r = live.value;
  const out = r?.text ?? '';
  const hasOrder = o.mode === 'alpha' || o.mode === 'natural' || o.mode === 'length';

  const check = (k: 'ignoreCase' | 'removeDuplicates' | 'removeEmpty' | 'trim', label: string) => (
    <label class="check">
      <input type="checkbox" checked={o[k]} onChange={(e) => set(k, e.currentTarget.checked)} />
      {label}
    </label>
  );

  return (
    <div class="space-y-5">
      <TextInput
        id="sl-input"
        label={L.input}
        value={text}
        onChange={setText}
        locale={locale}
        rows={10}
        placeholder={L.placeholder}
      />
      <div class="space-y-3">
        <div role="group" aria-label={L.mode} class="seg">
          {SORT_MODES.map((m) => (
            <button key={m} type="button" aria-pressed={o.mode === m} onClick={() => set('mode', m)}>
              {L.modes[m]}
            </button>
          ))}
        </div>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
          {hasOrder && (
            <div role="group" aria-label={L.order} class="seg">
              <button type="button" aria-pressed={!o.desc} onClick={() => set('desc', false)}>
                {L.asc}
              </button>
              <button type="button" aria-pressed={o.desc} onClick={() => set('desc', true)}>
                {L.desc}
              </button>
            </div>
          )}
          {o.mode === 'shuffle' && (
            <button type="button" class="btn-secondary" disabled={!text} onClick={() => setNonce((n) => n + 1)}>
              <Icon name="refresh" />
              {L.reshuffle}
            </button>
          )}
          {check('ignoreCase', L.ignoreCase)}
          {check('removeDuplicates', L.dedupe)}
          {check('removeEmpty', L.removeEmpty)}
          {check('trim', L.trim)}
        </div>
      </div>
      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <p class="hint" aria-live="polite">
        {r
          ? fmt(L.stats, {
              n: formatNumber(r.lines, locale),
              d: formatNumber(r.removedDuplicates, locale),
              e: formatNumber(r.removedEmpty, locale),
            })
          : ''}
      </p>
      <OutputBox
        id="sl-output"
        label={L.output}
        value={out}
        locale={locale}
        filename={L.file}
        rows={10}
        extra={
          <button type="button" class="btn-ghost" disabled={!out || out === text} onClick={() => setText(out)}>
            {L.useResult}
          </button>
        }
      />
    </div>
  );
}
