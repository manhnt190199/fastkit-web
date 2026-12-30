import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { fmt } from '@/i18n';
import { randomInt } from '@/lib/random';
import { parseNum } from '@/lib/calc-kit/number';
import { useStored } from '@/lib/calc-kit/storage';
import { NumberField, Note, Seg } from '@/lib/calc-kit/ui';
import { groupsForSize, MAX_ITEMS, MAX_NUMBERS, parseList, pick, randomNumbers, shuffle, splitGroups } from './logic';

const T = {
  vi: {
    mode: 'Chế độ',
    pick: 'Chọn người trúng',
    number: 'Quay số',
    groups: 'Chia nhóm',
    shuffle: 'Xáo trộn',
    list: 'Danh sách (mỗi dòng một tên)',
    listPh: 'Nguyễn Văn An\nTrần Thị Bình\nLê Minh Châu\n…',
    count: '{n} mục',
    dedupe: 'Bỏ tên trùng nhau',
    winners: 'Số người trúng',
    unique: 'Không lặp lại (mỗi người trúng tối đa một lần)',
    removeWinners: 'Loại người đã trúng khỏi danh sách sau mỗi lượt',
    min: 'Từ số',
    max: 'Đến số',
    howMany: 'Số lượng số cần quay',
    uniqueNum: 'Không trùng số',
    sort: 'Sắp xếp kết quả tăng dần',
    by: 'Chia theo',
    byCount: 'Số nhóm',
    bySize: 'Số người mỗi nhóm',
    groupN: 'Nhóm {n}',
    go: 'Bốc thăm',
    again: 'Bốc lại',
    rolling: 'Đang bốc thăm…',
    result: 'Kết quả',
    copy: 'Sao chép kết quả',
    empty: 'Hãy nhập ít nhất một tên.',
    errRange: 'Khoảng số không hợp lệ: “Từ số” phải nhỏ hơn hoặc bằng “Đến số” (số nguyên).',
    errTooMany: 'Khoảng số không đủ để quay {n} số không trùng.',
    errCount: `Số lượng phải từ 1 đến ${MAX_NUMBERS}.`,
    errWinners: 'Số người trúng phải là số nguyên từ 1 trở lên.',
    errGroups: 'Số nhóm / sĩ số phải là số nguyên từ 1 trở lên.',
    fewer: 'Danh sách chỉ có {n} mục nên chỉ chọn được {n}.',
    cut: `Chỉ dùng ${MAX_ITEMS} mục đầu tiên.`,
    fair:
      'Kết quả dùng bộ sinh số ngẫu nhiên mật mã của trình duyệt (crypto.getRandomValues), mỗi mục có cơ hội như nhau. Danh sách không được gửi đi đâu và không được lưu lại.',
  },
  en: {
    mode: 'Mode',
    pick: 'Pick winners',
    number: 'Random number',
    groups: 'Make groups',
    shuffle: 'Shuffle',
    list: 'List (one name per line)',
    listPh: 'Alice\nBob\nCharlie\n…',
    count: '{n} items',
    dedupe: 'Remove duplicates',
    winners: 'Number of winners',
    unique: 'No repeats (each entry can win once)',
    removeWinners: 'Remove winners from the list after each draw',
    min: 'From',
    max: 'To',
    howMany: 'How many numbers',
    uniqueNum: 'No duplicate numbers',
    sort: 'Sort results ascending',
    by: 'Split by',
    byCount: 'Number of groups',
    bySize: 'People per group',
    groupN: 'Group {n}',
    go: 'Draw',
    again: 'Draw again',
    rolling: 'Drawing…',
    result: 'Result',
    copy: 'Copy result',
    empty: 'Please enter at least one name.',
    errRange: 'Invalid range: “From” must be less than or equal to “To” (whole numbers).',
    errTooMany: 'The range is too small for {n} unique numbers.',
    errCount: `The count must be between 1 and ${MAX_NUMBERS}.`,
    errWinners: 'The number of winners must be a whole number of at least 1.',
    errGroups: 'The group count / size must be a whole number of at least 1.',
    fewer: 'The list only has {n} entries, so only {n} can be picked.',
    cut: `Only the first ${MAX_ITEMS} entries are used.`,
    fair:
      'Results use your browser’s cryptographic random generator (crypto.getRandomValues), so every entry has the same chance. The list is never sent anywhere or saved.',
  },
} as const;

type Mode = 'pick' | 'number' | 'groups' | 'shuffle';
type Result = { kind: 'list'; items: string[] } | { kind: 'groups'; groups: string[][] };

const OPTS = {
  mode: 'pick' as Mode,
  dedupe: true,
  winners: '1',
  unique: true,
  removeWinners: false,
  min: '1',
  max: '100',
  howMany: '1',
  uniqueNum: true,
  sort: false,
  by: 'count' as 'count' | 'size',
  groupVal: '2',
};

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const posInt = (x: number | null) => (x != null && Number.isInteger(x) && x >= 1 ? x : null);

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  // Chỉ lưu tuỳ chọn — KHÔNG lưu danh sách tên.
  const [o, setO] = useStored('random-picker:opts', OPTS);
  const set = <K extends keyof typeof OPTS>(k: K, v: (typeof OPTS)[K]) => setO((p) => ({ ...p, [k]: v }));
  const [text, setText] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [rolling, setRolling] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const mode: Mode = ['pick', 'number', 'groups', 'shuffle'].includes(o.mode) ? o.mode : 'pick';
  const items = parseList(text, o.dedupe);
  const usesList = mode !== 'number';

  const reveal = (r: Result, pool: string[]) => {
    window.clearInterval(timer.current);
    if (reducedMotion() || pool.length < 2) {
      setRolling(null);
      setResult(r);
      return;
    }
    setResult(null);
    const started = performance.now();
    setRolling(pool[randomInt(pool.length)]!);
    timer.current = window.setInterval(() => {
      if (performance.now() - started > 1200) {
        window.clearInterval(timer.current);
        setRolling(null);
        setResult(r);
      } else setRolling(pool[randomInt(pool.length)]!);
    }, 70);
  };

  const draw = () => {
    setError(null);
    setInfo(text.split(/\r?\n/).filter((l) => l.trim()).length > MAX_ITEMS ? s.cut : null);
    if (mode === 'number') {
      const min = parseNum(o.min, locale);
      const max = parseNum(o.max, locale);
      const n = posInt(parseNum(o.howMany, locale));
      if (n == null) return setError(s.errCount);
      if (min == null || max == null) return setError(s.errRange);
      const r = randomNumbers(min, max, n, o.uniqueNum);
      if (r === 'range') return setError(s.errRange);
      if (r === 'tooMany') return setError(fmt(s.errTooMany, { n }));
      if (r === 'count') return setError(s.errCount);
      const nums = o.sort ? [...r].sort((a, b) => a - b) : r;
      const pool = Array.from({ length: 20 }, () => String(min + randomInt(Math.min(max - min + 1, 2 ** 32))));
      return reveal({ kind: 'list', items: nums.map(String) }, pool);
    }
    if (!items.length) return setError(s.empty);
    if (mode === 'pick') {
      const n = posInt(parseNum(o.winners, locale));
      if (n == null) return setError(s.errWinners);
      if (o.unique && n > items.length) setInfo(fmt(s.fewer, { n: items.length }));
      const winners = pick(items, n, o.unique);
      reveal({ kind: 'list', items: winners }, items);
      if (o.removeWinners && o.unique) {
        const rest = [...items];
        for (const w of winners) rest.splice(rest.indexOf(w), 1);
        setText(rest.join('\n'));
      }
      return;
    }
    if (mode === 'groups') {
      const v = posInt(parseNum(o.groupVal, locale));
      if (v == null) return setError(s.errGroups);
      const k = o.by === 'size' ? groupsForSize(items.length, v) : v;
      return reveal({ kind: 'groups', groups: splitGroups(items, k) }, items);
    }
    reveal({ kind: 'list', items: shuffle(items) }, items);
  };

  const resultText =
    result?.kind === 'groups'
      ? result.groups.map((g, i) => `${fmt(s.groupN, { n: i + 1 })}: ${g.join(', ')}`).join('\n')
      : result?.kind === 'list'
        ? result.items.map((x, i) => (mode === 'number' ? x : `${i + 1}. ${x}`)).join('\n')
        : '';

  return (
    <div class="space-y-5">
      <Seg
        label={s.mode}
        value={mode}
        onChange={(m) => {
          set('mode', m);
          setResult(null);
          setError(null);
          setInfo(null);
        }}
        options={[
          { value: 'pick', label: s.pick },
          { value: 'number', label: s.number },
          { value: 'groups', label: s.groups },
          { value: 'shuffle', label: s.shuffle },
        ]}
      />

      <div class="grid gap-5 lg:grid-cols-2">
        <div class="space-y-3">
          {usesList && (
            <div>
              <label class="label" for="rp-list">
                {s.list}
              </label>
              <textarea
                id="rp-list"
                class="field"
                rows={10}
                spellcheck={false}
                placeholder={s.listPh}
                value={text}
                onInput={(e) => setText(e.currentTarget.value)}
              />
              <div class="mt-1 flex flex-wrap items-center justify-between gap-2">
                <span class="hint">{fmt(s.count, { n: items.length })}</span>
                <label class="check text-sm">
                  <input type="checkbox" checked={o.dedupe} onChange={(e) => set('dedupe', e.currentTarget.checked)} />
                  {s.dedupe}
                </label>
              </div>
            </div>
          )}

          {mode === 'pick' && (
            <>
              <NumberField
                id="rp-n"
                class="sm:max-w-48"
                label={s.winners}
                integer
                locale={locale}
                value={o.winners}
                onValue={(x) => set('winners', x)}
              />
              <label class="check">
                <input type="checkbox" checked={o.unique} onChange={(e) => set('unique', e.currentTarget.checked)} />
                {s.unique}
              </label>
              {o.unique && (
                <label class="check">
                  <input
                    type="checkbox"
                    checked={o.removeWinners}
                    onChange={(e) => set('removeWinners', e.currentTarget.checked)}
                  />
                  {s.removeWinners}
                </label>
              )}
            </>
          )}

          {mode === 'number' && (
            <>
              <div class="grid grid-cols-2 gap-3">
                <NumberField id="rp-min" label={s.min} integer locale={locale} value={o.min} onValue={(x) => set('min', x)} />
                <NumberField id="rp-max" label={s.max} integer locale={locale} value={o.max} onValue={(x) => set('max', x)} />
              </div>
              <NumberField
                id="rp-how"
                class="sm:max-w-48"
                label={s.howMany}
                integer
                locale={locale}
                value={o.howMany}
                onValue={(x) => set('howMany', x)}
              />
              <div class="flex flex-wrap gap-x-4">
                <label class="check">
                  <input type="checkbox" checked={o.uniqueNum} onChange={(e) => set('uniqueNum', e.currentTarget.checked)} />
                  {s.uniqueNum}
                </label>
                <label class="check">
                  <input type="checkbox" checked={o.sort} onChange={(e) => set('sort', e.currentTarget.checked)} />
                  {s.sort}
                </label>
              </div>
            </>
          )}

          {mode === 'groups' && (
            <div class="space-y-3">
              <Seg
                label={s.by}
                value={o.by === 'size' ? 'size' : 'count'}
                onChange={(b) => set('by', b)}
                options={[
                  { value: 'count', label: s.byCount },
                  { value: 'size', label: s.bySize },
                ]}
              />
              <NumberField
                id="rp-g"
                class="sm:max-w-48"
                label={o.by === 'size' ? s.bySize : s.byCount}
                integer
                locale={locale}
                value={o.groupVal}
                onValue={(x) => set('groupVal', x)}
              />
            </div>
          )}

          <button type="button" class="btn-primary" onClick={draw} disabled={rolling != null}>
            <Icon name="ca-shuffle" />
            {result ? s.again : s.go}
          </button>
          <ErrorMessage messages={error} />
          {info && <p class="hint">{info}</p>}
        </div>

        <section class="card min-h-48 space-y-3 p-4" aria-live="polite" aria-busy={rolling != null}>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-lg font-semibold">{s.result}</h2>
            {result && <CopyButton text={resultText} locale={locale} class="btn-ghost btn-sm" label={s.copy} />}
          </div>
          {rolling != null && (
            <p class="text-primary py-6 text-center font-mono text-3xl font-bold break-all" aria-label={s.rolling}>
              {rolling}
            </p>
          )}
          {result?.kind === 'list' &&
            (mode === 'number' ? (
              <p class="text-primary flex flex-wrap gap-3 font-mono text-3xl font-bold">
                {result.items.map((x, i) => (
                  <span key={i}>{x}</span>
                ))}
              </p>
            ) : (
              <ol class="list-decimal space-y-1 pl-6 text-lg">
                {result.items.map((x, i) => (
                  <li key={i} class={mode === 'pick' ? 'font-semibold' : ''}>
                    {x}
                  </li>
                ))}
              </ol>
            ))}
          {result?.kind === 'groups' && (
            <div class="grid gap-3 sm:grid-cols-2">
              {result.groups.map((g, i) => (
                <div key={i} class="bg-surface-2 rounded-xl p-3">
                  <h3 class="mb-1 font-semibold">
                    {fmt(s.groupN, { n: i + 1 })} <span class="hint">({g.length})</span>
                  </h3>
                  <ul class="list-disc space-y-0.5 pl-5">
                    {g.map((x, j) => (
                      <li key={j}>{x}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <Note>{s.fair}</Note>
    </div>
  );
}
