import type { ToolProps } from '@/ui/types';
import { fmt } from '@/i18n';
import { fmtNum, parseNum } from '@/lib/calc-kit/number';
import { useStored } from '@/lib/calc-kit/storage';
import { BigStat, NumberField, Note, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { analyze, breakEven, marginToMarkup, markupToMargin, priceFromMargin, priceFromMarkup } from './logic';

const T = {
  vi: {
    mode: 'Chế độ',
    analyze: 'Lợi nhuận từ giá vốn & giá bán',
    price: 'Tính giá bán',
    be: 'Điểm hoà vốn',
    cost: 'Giá vốn (chi phí mỗi sản phẩm)',
    sell: 'Giá bán',
    qty: 'Số lượng bán (không bắt buộc)',
    target: 'Mục tiêu',
    byMargin: 'Theo biên lợi nhuận',
    byMarkup: 'Theo tỷ lệ markup',
    marginPct: 'Biên lợi nhuận mong muốn',
    markupPct: 'Tỷ lệ markup mong muốn',
    fixed: 'Chi phí cố định (mặt bằng, lương…/kỳ)',
    varCost: 'Biến phí mỗi sản phẩm',
    profit: 'Lợi nhuận mỗi sản phẩm',
    totalProfit: 'Tổng lợi nhuận ({q} sản phẩm)',
    margin: 'Biên lợi nhuận (margin)',
    markup: 'Tỷ lệ markup (lãi trên giá vốn)',
    priceOut: 'Giá bán cần đặt',
    equiv: 'Tương đương markup {k} / margin {m}',
    beQty: 'Số sản phẩm cần bán để hoà vốn',
    beRev: 'Doanh thu hoà vốn',
    beUnit: 'Lãi góp mỗi sản phẩm',
    units: '{n} sản phẩm',
    na: 'Không xác định',
    errMargin: 'Biên lợi nhuận phải nhỏ hơn 100%.',
    errBe: 'Giá bán phải lớn hơn biến phí mỗi sản phẩm thì mới có điểm hoà vốn.',
    errNeg: 'Các số phải không âm.',
    fill: 'Nhập số liệu để xem kết quả.',
    result: 'Kết quả',
    note: 'Margin tính trên giá bán, markup tính trên giá vốn — cùng một khoản lãi nhưng hai tỷ lệ khác nhau. Kết quả chỉ mang tính tham khảo, chưa tính thuế và chi phí phát sinh khác.',
  },
  en: {
    mode: 'Mode',
    analyze: 'Profit from cost & price',
    price: 'Set a selling price',
    be: 'Break-even',
    cost: 'Unit cost',
    sell: 'Selling price',
    qty: 'Quantity sold (optional)',
    target: 'Target',
    byMargin: 'By margin',
    byMarkup: 'By markup',
    marginPct: 'Target margin',
    markupPct: 'Target markup',
    fixed: 'Fixed costs (rent, salaries… per period)',
    varCost: 'Variable cost per unit',
    profit: 'Profit per unit',
    totalProfit: 'Total profit ({q} units)',
    margin: 'Profit margin',
    markup: 'Markup (on cost)',
    priceOut: 'Selling price',
    equiv: 'Equivalent to markup {k} / margin {m}',
    beQty: 'Units to sell to break even',
    beRev: 'Break-even revenue',
    beUnit: 'Contribution per unit',
    units: '{n} units',
    na: 'Undefined',
    errMargin: 'The margin must be below 100%.',
    errBe: 'The price must be higher than the variable cost per unit to break even.',
    errNeg: 'Numbers must not be negative.',
    fill: 'Enter your figures to see the result.',
    result: 'Result',
    note: 'Margin is profit divided by price; markup is profit divided by cost — the same profit, two different ratios. For reference only; taxes and other costs are not included.',
  },
} as const;

const INIT = {
  mode: 'analyze',
  cost: '80.000',
  sell: '100.000',
  qty: '',
  target: 'margin',
  pct: '30',
  fixed: '10.000.000',
  bePrice: '50.000',
  varCost: '30.000',
};

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [v, setV] = useStored('profit-calculator:v', INIT);
  const set = (k: keyof typeof INIT) => (x: string) => setV((p) => ({ ...p, [k]: x }));
  const unit = locale === 'vi' ? 'đ' : '';
  const money = (x: number) => `${fmtNum(x, locale, 2)}${unit ? ` ${unit}` : ''}`;
  const pct = (x: number | null) => (x == null ? s.na : `${fmtNum(x, locale, 2)}%`);
  const p = (k: keyof typeof INIT) => parseNum(v[k], locale);
  const mode = v.mode === 'price' || v.mode === 'be' ? v.mode : 'analyze';

  const cost = p('cost');
  const sell = p('sell');
  const qty = p('qty');
  const a = cost != null && sell != null ? analyze(cost, sell) : null;
  const neg = (cost != null && cost < 0) || (sell != null && sell < 0);

  const target = v.target === 'markup' ? 'markup' : 'margin';
  const tp = p('pct');
  const priced =
    cost != null && tp != null ? (target === 'margin' ? priceFromMargin(cost, tp) : priceFromMarkup(cost, tp)) : null;

  const fixed = p('fixed');
  const bePrice = p('bePrice');
  const varCost = p('varCost');
  const be = fixed != null && bePrice != null && varCost != null ? breakEven(fixed, bePrice, varCost) : null;

  return (
    <div class="space-y-5">
      <Seg
        label={s.mode}
        value={mode}
        onChange={set('mode')}
        options={[
          { value: 'analyze', label: s.analyze },
          { value: 'price', label: s.price },
          { value: 'be', label: s.be },
        ]}
      />

      {mode === 'analyze' && (
        <>
          <div class="grid gap-4 sm:grid-cols-3">
            <NumberField id="pf-cost" label={s.cost} suffix={unit} locale={locale} value={v.cost} onValue={set('cost')} />
            <NumberField id="pf-sell" label={s.sell} suffix={unit} locale={locale} value={v.sell} onValue={set('sell')} />
            <NumberField id="pf-qty" label={s.qty} locale={locale} value={v.qty} onValue={set('qty')} />
          </div>
          {neg && <p class="text-error text-sm" role="alert">{s.errNeg}</p>}
          {a ? (
            <ResultTable title={s.result}>
              <ResultRow label={s.profit} value={money(a.profit)} strong />
              {qty != null && qty > 0 && (
                <ResultRow label={fmt(s.totalProfit, { q: fmtNum(qty, locale, 2) })} value={money(a.profit * qty)} />
              )}
              <ResultRow label={s.margin} value={pct(a.margin)} highlight />
              <ResultRow label={s.markup} value={pct(a.markup)} />
            </ResultTable>
          ) : (
            !neg && <p class="hint">{s.fill}</p>
          )}
        </>
      )}

      {mode === 'price' && (
        <>
          <Seg
            label={s.target}
            value={target}
            onChange={set('target')}
            options={[
              { value: 'margin', label: s.byMargin },
              { value: 'markup', label: s.byMarkup },
            ]}
          />
          <div class="grid gap-4 sm:grid-cols-2">
            <NumberField id="pf-cost2" label={s.cost} suffix={unit} locale={locale} value={v.cost} onValue={set('cost')} />
            <NumberField
              id="pf-pct"
              label={target === 'margin' ? s.marginPct : s.markupPct}
              suffix="%"
              locale={locale}
              value={v.pct}
              onValue={set('pct')}
              error={target === 'margin' && tp != null && tp >= 100 ? s.errMargin : null}
            />
          </div>
          {priced != null && tp != null ? (
            <div class="grid gap-3 sm:grid-cols-2" aria-live="polite">
              <BigStat
                label={s.priceOut}
                value={money(priced)}
                sub={fmt(s.equiv, {
                  k: pct(target === 'margin' ? marginToMarkup(tp) : tp),
                  m: pct(target === 'margin' ? tp : markupToMargin(tp)),
                })}
              />
              <BigStat label={s.profit} value={money(priced - (cost ?? 0))} />
            </div>
          ) : (
            <p class="hint">{s.fill}</p>
          )}
        </>
      )}

      {mode === 'be' && (
        <>
          <div class="grid gap-4 sm:grid-cols-3">
            <NumberField id="pf-fixed" label={s.fixed} suffix={unit} locale={locale} value={v.fixed} onValue={set('fixed')} />
            <NumberField id="pf-bep" label={s.sell} suffix={unit} locale={locale} value={v.bePrice} onValue={set('bePrice')} />
            <NumberField id="pf-var" label={s.varCost} suffix={unit} locale={locale} value={v.varCost} onValue={set('varCost')} />
          </div>
          {be ? (
            <ResultTable title={s.result}>
              <ResultRow label={s.beUnit} value={money(be.unitContribution)} />
              <ResultRow label={s.beQty} value={fmt(s.units, { n: fmtNum(be.quantity, locale, 0) })} highlight />
              <ResultRow label={s.beRev} value={money(be.revenue)} />
            </ResultTable>
          ) : fixed != null && bePrice != null && varCost != null ? (
            <p class="text-error text-sm" role="alert">
              {fixed < 0 || bePrice < 0 || varCost < 0 ? s.errNeg : s.errBe}
            </p>
          ) : (
            <p class="hint">{s.fill}</p>
          )}
        </>
      )}

      <Note>{s.note}</Note>
    </div>
  );
}
