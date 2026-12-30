import type { ToolProps } from '@/ui/types';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { fmtNum, parseNum } from '@/lib/calc-kit/number';
import { useStored } from '@/lib/calc-kit/storage';
import { BigStat, NumberField, Note, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { applyDiscounts, discountFromPrices, validate, type Discount } from './logic';

const T = {
  vi: {
    mode: 'Chế độ',
    fwd: 'Tính giá sau giảm',
    rev: 'Tìm % giảm từ hai giá',
    price: 'Giá gốc',
    step: 'Lần giảm {n}',
    kind: 'Kiểu giảm lần {n}',
    pct: 'Theo %',
    amount: 'Theo số tiền',
    value: 'Mức giảm lần {n}',
    add: 'Thêm lần giảm',
    remove: 'Xoá lần giảm {n}',
    stackHint: 'Mỗi lần giảm tính trên giá đã giảm của lần trước (VD: giảm 20% rồi thêm 10%).',
    final: 'Giá phải trả',
    saved: 'Tiết kiệm',
    effective: 'Tương đương giảm {p} một lần',
    detail: 'Chi tiết từng lần giảm',
    rowOrig: 'Giá gốc',
    rowStep: 'Lần {n}: giảm {d}',
    rowFinal: 'Giá sau giảm',
    orig: 'Giá gốc (niêm yết)',
    sale: 'Giá bán sau giảm',
    revResult: 'Mức giảm',
    revUp: 'Giá bán cao hơn giá gốc {p}',
    errPrice: 'Giá phải là số không âm.',
    errPct: 'Phần trăm giảm phải từ 0 đến 100.',
    errAmount: 'Số tiền giảm phải là số không âm.',
    errOrig: 'Giá gốc phải lớn hơn 0.',
    fill: 'Nhập giá để xem kết quả.',
    note: 'Kết quả mang tính tham khảo; số tiền thực trả còn tuỳ cách cửa hàng làm tròn và điều kiện khuyến mãi.',
  },
  en: {
    mode: 'Mode',
    fwd: 'Price after discount',
    rev: 'Find % off from two prices',
    price: 'Original price',
    step: 'Discount {n}',
    kind: 'Discount {n} type',
    pct: 'Percent',
    amount: 'Fixed amount',
    value: 'Discount {n} value',
    add: 'Add another discount',
    remove: 'Remove discount {n}',
    stackHint: 'Each discount applies to the price left after the previous one (e.g. 20% off, then an extra 10%).',
    final: 'You pay',
    saved: 'You save',
    effective: 'Same as a single {p} discount',
    detail: 'Step by step',
    rowOrig: 'Original price',
    rowStep: 'Step {n}: {d} off',
    rowFinal: 'Price after discounts',
    orig: 'Original (list) price',
    sale: 'Sale price',
    revResult: 'Discount',
    revUp: 'The sale price is {p} higher than the original',
    errPrice: 'The price must be a non-negative number.',
    errPct: 'A percentage discount must be between 0 and 100.',
    errAmount: 'A discount amount must be non-negative.',
    errOrig: 'The original price must be greater than 0.',
    fill: 'Enter a price to see the result.',
    note: 'For reference only; the amount you actually pay depends on the shop’s rounding and promotion terms.',
  },
} as const;

interface Row {
  kind: 'pct' | 'amount';
  text: string;
}
interface State {
  mode: 'fwd' | 'rev';
  price: string;
  rows: Row[];
  orig: string;
  sale: string;
}
const INIT: State = {
  mode: 'fwd',
  price: '1.000.000',
  rows: [
    { kind: 'pct', text: '20' },
    { kind: 'pct', text: '10' },
  ],
  orig: '250.000',
  sale: '199.000',
};
const MAX_ROWS = 6;

function sanitize(raw: unknown): State {
  const r = (raw ?? {}) as Partial<State>;
  const rows = Array.isArray(r.rows)
    ? r.rows
        .filter((x): x is Row => !!x && typeof x.text === 'string' && (x.kind === 'pct' || x.kind === 'amount'))
        .slice(0, MAX_ROWS)
    : INIT.rows;
  return {
    mode: r.mode === 'rev' ? 'rev' : 'fwd',
    price: typeof r.price === 'string' ? r.price : INIT.price,
    rows: rows.length ? rows : INIT.rows,
    orig: typeof r.orig === 'string' ? r.orig : INIT.orig,
    sale: typeof r.sale === 'string' ? r.sale : INIT.sale,
  };
}

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [st, setSt] = useStored<State>('discount-calculator:v', INIT, sanitize);
  const patch = (p: Partial<State>) => setSt((prev) => ({ ...prev, ...p }));
  const setRow = (i: number, p: Partial<Row>) =>
    setSt((prev) => ({ ...prev, rows: prev.rows.map((r, j) => (j === i ? { ...r, ...p } : r)) }));
  const num = (x: number) => fmtNum(x, locale, 2);
  const unit = locale === 'vi' ? ' đ' : '';

  const price = parseNum(st.price, locale);
  const active = st.rows
    .map((r) => ({ kind: r.kind, value: parseNum(r.text, locale) }))
    .filter((d): d is Discount => d.value != null);
  const err = price == null ? null : validate(price, active);
  const res = price != null && !err ? applyDiscounts(price, active) : null;
  const errMsg = err === 'price' ? s.errPrice : err === 'pct' ? s.errPct : err === 'amount' ? s.errAmount : null;

  const o = parseNum(st.orig, locale);
  const sa = parseNum(st.sale, locale);
  const rev = o != null && sa != null ? discountFromPrices(o, sa) : null;

  return (
    <div class="space-y-5">
      <Seg
        label={s.mode}
        value={st.mode}
        onChange={(m) => patch({ mode: m })}
        options={[
          { value: 'fwd', label: s.fwd },
          { value: 'rev', label: s.rev },
        ]}
      />

      {st.mode === 'fwd' ? (
        <>
          <NumberField
            id="dc-price"
            class="sm:max-w-sm"
            label={s.price}
            locale={locale}
            suffix={unit.trim()}
            value={st.price}
            onValue={(x) => patch({ price: x })}
            error={err === 'price' ? s.errPrice : null}
            inputClass="text-lg"
          />
          <fieldset class="space-y-3">
            <legend class="hint mb-2">{s.stackHint}</legend>
            {st.rows.map((r, i) => (
              <div key={i} class="card flex flex-wrap items-end gap-3 p-3">
                <span class="text-sm font-semibold sm:w-24">{fmt(s.step, { n: i + 1 })}</span>
                <Seg
                  label={fmt(s.kind, { n: i + 1 })}
                  value={r.kind}
                  onChange={(k) => setRow(i, { kind: k })}
                  options={[
                    { value: 'pct', label: s.pct },
                    { value: 'amount', label: s.amount },
                  ]}
                />
                <NumberField
                  id={`dc-v${i}`}
                  class="min-w-36 flex-1"
                  label={fmt(s.value, { n: i + 1 })}
                  locale={locale}
                  suffix={r.kind === 'pct' ? '%' : unit.trim()}
                  value={r.text}
                  onValue={(x) => setRow(i, { text: x })}
                />
                {st.rows.length > 1 && (
                  <button
                    type="button"
                    class="btn-icon"
                    aria-label={fmt(s.remove, { n: i + 1 })}
                    title={fmt(s.remove, { n: i + 1 })}
                    onClick={() => patch({ rows: st.rows.filter((_, j) => j !== i) })}
                  >
                    <Icon name="trash" />
                  </button>
                )}
              </div>
            ))}
            {st.rows.length < MAX_ROWS && (
              <button
                type="button"
                class="btn-secondary btn-sm"
                onClick={() => patch({ rows: [...st.rows, { kind: 'pct', text: '' }] })}
              >
                <Icon name="plus" />
                {s.add}
              </button>
            )}
          </fieldset>

          {errMsg && err !== 'price' && <p class="text-error text-sm" role="alert">{errMsg}</p>}

          {res ? (
            <>
              <div class="grid gap-3 sm:grid-cols-2" aria-live="polite">
                <BigStat label={s.final} value={`${num(res.final)}${unit}`} />
                <BigStat
                  label={s.saved}
                  value={`${num(res.saved)}${unit}`}
                  sub={fmt(s.effective, { p: `${fmtNum(res.effectivePct, locale, 2)}%` })}
                />
              </div>
              <ResultTable title={s.detail}>
                <ResultRow label={s.rowOrig} value={`${num(res.original)}${unit}`} />
                {res.steps.map((x, i) => (
                  <ResultRow
                    key={i}
                    label={fmt(s.rowStep, {
                      n: i + 1,
                      d: x.discount.kind === 'pct' ? `${fmtNum(x.discount.value, locale, 4)}%` : `${num(x.discount.value)}${unit}`,
                    })}
                    value={`−${num(x.off)} → ${num(x.after)}`}
                  />
                ))}
                <ResultRow label={s.rowFinal} value={`${num(res.final)}${unit}`} highlight />
              </ResultTable>
            </>
          ) : (
            !errMsg && <p class="hint">{s.fill}</p>
          )}
        </>
      ) : (
        <>
          <div class="grid gap-4 sm:grid-cols-2">
            <NumberField
              id="dc-orig"
              label={s.orig}
              locale={locale}
              suffix={unit.trim()}
              value={st.orig}
              onValue={(x) => patch({ orig: x })}
              error={o != null && o <= 0 ? s.errOrig : null}
            />
            <NumberField
              id="dc-sale"
              label={s.sale}
              locale={locale}
              suffix={unit.trim()}
              value={st.sale}
              onValue={(x) => patch({ sale: x })}
              error={sa != null && sa < 0 ? s.errPrice : null}
            />
          </div>
          {rev ? (
            <div class="grid gap-3 sm:grid-cols-2" aria-live="polite">
              {rev.pct >= 0 ? (
                <BigStat label={s.revResult} value={`${fmtNum(rev.pct, locale, 2)}%`} />
              ) : (
                <BigStat label={s.revResult} value="—" sub={fmt(s.revUp, { p: `${fmtNum(-rev.pct, locale, 2)}%` })} />
              )}
              <BigStat label={s.saved} value={`${num(rev.saved)}${unit}`} />
            </div>
          ) : (
            <p class="hint">{s.fill}</p>
          )}
        </>
      )}

      <Note>{s.note}</Note>
    </div>
  );
}
