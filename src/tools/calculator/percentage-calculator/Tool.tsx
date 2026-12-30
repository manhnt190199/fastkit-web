import type { ComponentChildren } from 'preact';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { fmt } from '@/i18n';
import { fmtNum, formatInput, parseNum } from '@/lib/calc-kit/number';
import { useStored } from '@/lib/calc-kit/storage';
import { NumberField, Seg } from '@/lib/calc-kit/ui';
import { applyPercent, percentChange, percentOf, reversePercent, whatPercent } from './logic';

const T = {
  vi: {
    c1: 'X% của Y là bao nhiêu?',
    c2: 'X là bao nhiêu phần trăm của Y?',
    c3: 'Tăng / giảm bao nhiêu phần trăm từ A đến B?',
    c4: 'Cộng thêm hoặc trừ đi X% của Y',
    c5: 'Tính ngược: giá trị ban đầu trước khi tăng / giảm X%',
    pct: 'Phần trăm X',
    x: 'Giá trị X',
    y: 'Giá trị Y',
    a: 'Giá trị ban đầu A',
    b: 'Giá trị mới B',
    final: 'Giá trị sau khi thay đổi',
    add: 'Cộng thêm',
    sub: 'Trừ đi',
    up: 'Đã tăng',
    down: 'Đã giảm',
    op: 'Phép tính',
    r1: '{p}% của {y} = {r}',
    r2: '{x} là {r}% của {y}',
    r3up: 'Tăng {r}% (chênh lệch {d})',
    r3down: 'Giảm {r}% (chênh lệch {d})',
    r3same: 'Không thay đổi',
    r4: '{y} {op} {p}% = {r} (chênh lệch {d})',
    r5: 'Giá trị ban đầu: {r}',
    opAdd: '+',
    opSub: '−',
    zero: 'Không chia được cho 0.',
    fill: 'Nhập đủ các ô để xem kết quả.',
    copy: 'Sao chép',
    formula: 'Công thức: {f}',
    f1: 'Y × X ÷ 100',
    f2: 'X ÷ Y × 100',
    f3: '(B − A) ÷ |A| × 100',
    f4: 'Y × (1 ± X ÷ 100)',
    f5: 'Giá trị sau ÷ (1 ± X ÷ 100)',
  },
  en: {
    c1: 'What is X% of Y?',
    c2: 'X is what percent of Y?',
    c3: 'Percentage change from A to B',
    c4: 'Add or subtract X% to/from Y',
    c5: 'Reverse: original value before an X% increase / decrease',
    pct: 'Percent X',
    x: 'Value X',
    y: 'Value Y',
    a: 'Original value A',
    b: 'New value B',
    final: 'Value after the change',
    add: 'Add',
    sub: 'Subtract',
    up: 'Increased',
    down: 'Decreased',
    op: 'Operation',
    r1: '{p}% of {y} = {r}',
    r2: '{x} is {r}% of {y}',
    r3up: 'Increase of {r}% (difference {d})',
    r3down: 'Decrease of {r}% (difference {d})',
    r3same: 'No change',
    r4: '{y} {op} {p}% = {r} (difference {d})',
    r5: 'Original value: {r}',
    opAdd: '+',
    opSub: '−',
    zero: 'Cannot divide by zero.',
    fill: 'Fill in all fields to see the result.',
    copy: 'Copy',
    formula: 'Formula: {f}',
    f1: 'Y × X ÷ 100',
    f2: 'X ÷ Y × 100',
    f3: '(B − A) ÷ |A| × 100',
    f4: 'Y × (1 ± X ÷ 100)',
    f5: 'Value after ÷ (1 ± X ÷ 100)',
  },
} as const;

const INIT = {
  p1: '15',
  y1: '200.000',
  x2: '30',
  y2: '200',
  a3: '80',
  b3: '100',
  y4: '200.000',
  p4: '10',
  op4: 'add',
  f5: '220.000',
  p5: '10',
  op5: 'add',
};
type State = typeof INIT;

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [v, setV] = useStored<State>('percentage-calculator:v', INIT);
  const set = (k: keyof State) => (text: string) => setV((prev) => ({ ...prev, [k]: text }));
  const num = (k: keyof State) => parseNum(v[k], locale);
  const n = (x: number) => fmtNum(x, locale, 6);

  const p1 = num('p1');
  const y1 = num('y1');
  const r1 = percentOf(p1, y1);

  const x2 = num('x2');
  const y2 = num('y2');
  const r2 = whatPercent(x2, y2);

  const a3 = num('a3');
  const b3 = num('b3');
  const r3 = percentChange(a3, b3);

  const op4 = v.op4 === 'sub' ? 'sub' : 'add';
  const y4 = num('y4');
  const p4 = num('p4');
  const r4 = applyPercent(y4, p4, op4);

  const op5 = v.op5 === 'sub' ? 'sub' : 'add';
  const f5 = num('f5');
  const p5 = num('p5');
  const r5 = reversePercent(f5, p5, op5);

  const zero = (cond: boolean) => (cond ? s.zero : s.fill);

  return (
    <div class="grid gap-4 lg:grid-cols-2">
      <Card title={s.c1} formula={fmt(s.formula, { f: s.f1 })}>
        <div class="grid gap-3 sm:grid-cols-2">
          <NumberField id="pc-p1" label={s.pct} suffix="%" locale={locale} value={v.p1} onValue={set('p1')} />
          <NumberField id="pc-y1" label={s.y} locale={locale} value={v.y1} onValue={set('y1')} />
        </div>
        <Result
          locale={locale}
          copy={r1 == null ? '' : formatInput(r1, locale, 6)}
          label={s.copy}
          text={r1 == null ? s.fill : fmt(s.r1, { p: n(p1!), y: n(y1!), r: n(r1) })}
          empty={r1 == null}
        />
      </Card>

      <Card title={s.c2} formula={fmt(s.formula, { f: s.f2 })}>
        <div class="grid gap-3 sm:grid-cols-2">
          <NumberField id="pc-x2" label={s.x} locale={locale} value={v.x2} onValue={set('x2')} />
          <NumberField id="pc-y2" label={s.y} locale={locale} value={v.y2} onValue={set('y2')} />
        </div>
        <Result
          locale={locale}
          copy={r2 == null ? '' : `${formatInput(r2, locale, 6)}%`}
          label={s.copy}
          text={r2 == null ? zero(y2 === 0) : fmt(s.r2, { x: n(x2!), y: n(y2!), r: n(r2) })}
          empty={r2 == null}
        />
      </Card>

      <Card title={s.c3} formula={fmt(s.formula, { f: s.f3 })}>
        <div class="grid gap-3 sm:grid-cols-2">
          <NumberField id="pc-a3" label={s.a} locale={locale} value={v.a3} onValue={set('a3')} />
          <NumberField id="pc-b3" label={s.b} locale={locale} value={v.b3} onValue={set('b3')} />
        </div>
        <Result
          locale={locale}
          copy={r3 == null ? '' : `${formatInput(r3, locale, 6)}%`}
          label={s.copy}
          text={
            r3 == null
              ? zero(a3 === 0)
              : r3 === 0
                ? s.r3same
                : fmt(r3 > 0 ? s.r3up : s.r3down, { r: n(Math.abs(r3)), d: n(b3! - a3!) })
          }
          empty={r3 == null}
        />
      </Card>

      <Card title={s.c4} formula={fmt(s.formula, { f: s.f4 })}>
        <Seg
          label={s.op}
          value={op4}
          onChange={set('op4')}
          options={[
            { value: 'add', label: s.add },
            { value: 'sub', label: s.sub },
          ]}
        />
        <div class="grid gap-3 sm:grid-cols-2">
          <NumberField id="pc-y4" label={s.y} locale={locale} value={v.y4} onValue={set('y4')} />
          <NumberField id="pc-p4" label={s.pct} suffix="%" locale={locale} value={v.p4} onValue={set('p4')} />
        </div>
        <Result
          locale={locale}
          copy={r4 == null ? '' : formatInput(r4, locale, 6)}
          label={s.copy}
          text={
            r4 == null
              ? s.fill
              : fmt(s.r4, { y: n(y4!), op: op4 === 'add' ? s.opAdd : s.opSub, p: n(p4!), r: n(r4), d: n(r4 - y4!) })
          }
          empty={r4 == null}
        />
      </Card>

      <Card title={s.c5} formula={fmt(s.formula, { f: s.f5 })}>
        <Seg
          label={s.op}
          value={op5}
          onChange={set('op5')}
          options={[
            { value: 'add', label: s.up },
            { value: 'sub', label: s.down },
          ]}
        />
        <div class="grid gap-3 sm:grid-cols-2">
          <NumberField id="pc-f5" label={s.final} locale={locale} value={v.f5} onValue={set('f5')} />
          <NumberField id="pc-p5" label={s.pct} suffix="%" locale={locale} value={v.p5} onValue={set('p5')} />
        </div>
        <Result
          locale={locale}
          copy={r5 == null ? '' : formatInput(r5, locale, 6)}
          label={s.copy}
          text={r5 == null ? zero(op5 === 'sub' && p5 === 100) : fmt(s.r5, { r: n(r5) })}
          empty={r5 == null}
        />
      </Card>
    </div>
  );
}

function Card({ title, formula, children }: { title: string; formula: string; children: ComponentChildren }) {
  return (
    <section class="card space-y-3 p-4">
      <h2 class="text-lg font-semibold">{title}</h2>
      {children}
      <p class="hint">{formula}</p>
    </section>
  );
}

function Result({
  text,
  copy,
  label,
  locale,
  empty,
}: {
  text: string;
  copy: string;
  label: string;
  locale: 'vi' | 'en';
  empty: boolean;
}) {
  return (
    <div class="bg-surface-2 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2" aria-live="polite">
      <p class={empty ? 'text-muted text-sm' : 'font-mono text-lg font-semibold break-all'}>{text}</p>
      {!empty && <CopyButton text={copy} locale={locale} class="btn-ghost btn-sm" label={label} />}
    </div>
  );
}
