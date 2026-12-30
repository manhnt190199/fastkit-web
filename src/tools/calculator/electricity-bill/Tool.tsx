import type { ToolProps } from '@/ui/types';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { fmtMoney, fmtNum, parseNum } from '@/lib/calc-kit/number';
import { BigStat, Note, NumberField, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { computeBill, DEFAULT_PRICES, nearestKwh, tierBounds } from './logic';

const T = {
  vi: {
    source: 'Giá theo Quyết định 1279/QĐ-BCT, hiệu lực 10/05/2025 — hãy kiểm tra biểu giá hiện hành.',
    sourceEdited: 'Bạn đang dùng đơn giá tự nhập (khác giá mặc định theo Quyết định 1279/QĐ-BCT).',
    mode: 'Chiều tính',
    forward: 'Số kWh → tiền điện',
    reverse: 'Tiền điện → số kWh',
    kwh: 'Điện năng tiêu thụ trong tháng',
    amount: 'Số tiền trên hoá đơn (đã gồm thuế GTGT)',
    households: 'Số hộ dùng chung công tơ',
    householdsHint: 'Nhiều hộ dùng chung một công tơ thì định mức mỗi bậc được nhân với số hộ (cần đăng ký với điện lực).',
    vat: 'Thuế GTGT',
    vatNote:
      'Mặc định 8% do chính sách giảm thuế GTGT đang áp dụng cho tiền điện; khi chính sách hết hiệu lực thuế suất trở lại 10%. Hãy đối chiếu với hoá đơn của bạn.',
    prices: 'Đơn giá từng bậc (đồng/kWh, chưa gồm thuế)',
    reset: 'Khôi phục giá mặc định',
    tierN: 'Bậc {n}',
    range: '{from} – {to} kWh',
    rangeOver: 'Từ {from} kWh trở lên',
    errKwh: 'Nhập số kWh từ 0 trở lên.',
    errAmount: 'Nhập số tiền lớn hơn 0.',
    errHouseholds: 'Số hộ phải là số nguyên từ 1 đến 50.',
    errPrice: 'Đơn giá phải lớn hơn 0.',
    total: 'Tổng tiền phải trả',
    subtotal: 'Tiền điện chưa thuế',
    vatAmount: 'Thuế GTGT ({r}%)',
    avg: 'Giá bình quân (gồm thuế)',
    perKwh: '{n} đ/kWh',
    estKwh: 'Số điện ước tính',
    estSub: 'Khoảng {n} kWh — hoá đơn với {k} kWh là {b}',
    breakdown: 'Chi tiết theo bậc',
    cTier: 'Bậc',
    cRange: 'Định mức',
    cKwh: 'Số kWh',
    cPrice: 'Đơn giá',
    cAmount: 'Thành tiền',
    unitKwh: 'kWh',
    disclaimer:
      'Kết quả là ước tính tham khảo cho điện sinh hoạt bậc thang, chưa tính trường hợp ghi chỉ số không tròn tháng (điện lực chia định mức theo số ngày), giá điện trả trước hay hộ nghèo, chính sách. Số tiền chính xác theo hoá đơn của điện lực.',
  },
  en: {
    source: 'Prices per Decision 1279/QĐ-BCT, effective 10 May 2025 — check the current tariff.',
    sourceEdited: 'You are using custom prices (different from Decision 1279/QĐ-BCT defaults).',
    mode: 'Direction',
    forward: 'kWh → bill',
    reverse: 'Bill → kWh',
    kwh: 'Electricity used this month',
    amount: 'Bill amount (incl. VAT)',
    households: 'Households sharing the meter',
    householdsHint: 'When several households share one meter, each tier allowance is multiplied by the number of households.',
    vat: 'VAT',
    vatNote: 'Defaults to 8% under the current VAT reduction for electricity; it returns to 10% when that policy ends. Check your bill.',
    prices: 'Price per tier (VND/kWh, before VAT)',
    reset: 'Restore default prices',
    tierN: 'Tier {n}',
    range: '{from} – {to} kWh',
    rangeOver: '{from} kWh and above',
    errKwh: 'Enter 0 kWh or more.',
    errAmount: 'Enter an amount above 0.',
    errHouseholds: 'Households must be a whole number from 1 to 50.',
    errPrice: 'Prices must be above 0.',
    total: 'Total to pay',
    subtotal: 'Before VAT',
    vatAmount: 'VAT ({r}%)',
    avg: 'Average price (incl. VAT)',
    perKwh: '{n} VND/kWh',
    estKwh: 'Estimated usage',
    estSub: 'About {n} kWh — the bill for {k} kWh is {b}',
    breakdown: 'Breakdown by tier',
    cTier: 'Tier',
    cRange: 'Allowance',
    cKwh: 'kWh',
    cPrice: 'Price',
    cAmount: 'Amount',
    unitKwh: 'kWh',
    disclaimer: 'Estimate for reference only. The exact amount is shown on your utility bill.',
  },
} as const;

interface State {
  mode: 'forward' | 'reverse';
  kwh: string;
  amount: string;
  households: string;
  vat: '8' | '10';
  prices: string[];
}

const defaultPriceText = () => DEFAULT_PRICES.map((p) => String(p));
const INIT: State = { mode: 'forward', kwh: '300', amount: '800.000', households: '1', vat: '8', prices: defaultPriceText() };

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [st, setSt] = useStored<State>('electricity-bill:v1', INIT, (raw, init) => {
    const v = { ...init, ...(raw as Partial<State>) };
    const str = (x: unknown, d: string) => (typeof x === 'string' ? x : d);
    const prices =
      Array.isArray(v.prices) && v.prices.length === 6 && v.prices.every((p) => typeof p === 'string') ? v.prices : init.prices;
    return {
      mode: v.mode === 'reverse' ? 'reverse' : 'forward',
      kwh: str(v.kwh, init.kwh),
      amount: str(v.amount, init.amount),
      households: str(v.households, '1'),
      vat: v.vat === '10' ? '10' : '8',
      prices,
    };
  });
  const set = <K extends keyof State>(k: K, v: State[K]) => setSt((p) => ({ ...p, [k]: v }));
  const money = (n: number) => fmtMoney(n, locale);
  const num = (n: number, d = 0) => fmtNum(n, locale, d);

  const prices = st.prices.map((p) => parseNum(p, locale));
  const pricesOk = prices.every((p) => p != null && p > 0 && p < 1e6);
  const priceList = prices.map((p) => p ?? 0);
  const edited = priceList.some((p, i) => p !== DEFAULT_PRICES[i]);
  const hh = parseNum(st.households, locale);
  const hhOk = hh != null && Number.isInteger(hh) && hh >= 1 && hh <= 50;
  const vat = Number(st.vat);
  const kwh = parseNum(st.kwh, locale);
  const kwhOk = kwh != null && kwh >= 0 && kwh <= 1e7;
  const amount = parseNum(st.amount, locale);
  const amountOk = amount != null && amount > 0 && amount <= 1e12;

  const bill = st.mode === 'forward' && kwhOk && hhOk && pricesOk ? computeBill(kwh, priceList, vat, hh) : null;
  const est = st.mode === 'reverse' && amountOk && hhOk && pricesOk ? nearestKwh(amount, priceList, vat, hh) : null;
  const shown = bill ?? est?.bill ?? null;
  const bounds = tierBounds(hhOk ? hh : 1);

  return (
    <div class="space-y-5">
      <div class={edited ? 'alert-warning' : 'alert-info'} role="note">
        <Icon name={edited ? 'alert' : 'info'} class="mt-0.5 shrink-0" />
        <p class="font-semibold">{edited ? s.sourceEdited : s.source}</p>
      </div>

      <Seg
        label={s.mode}
        value={st.mode}
        onChange={(v) => set('mode', v)}
        options={[
          { value: 'forward', label: s.forward },
          { value: 'reverse', label: s.reverse },
        ]}
      />

      <div class="grid gap-4 sm:grid-cols-2">
        {st.mode === 'forward' ? (
          <NumberField
            id="eb-kwh"
            label={s.kwh}
            value={st.kwh}
            onValue={(v) => set('kwh', v)}
            locale={locale}
            suffix="kWh"
            error={kwh != null && !kwhOk ? s.errKwh : null}
          />
        ) : (
          <NumberField
            id="eb-amount"
            label={s.amount}
            value={st.amount}
            onValue={(v) => set('amount', v)}
            locale={locale}
            suffix="đ"
            integer
            error={amount != null && !amountOk ? s.errAmount : null}
          />
        )}
        <NumberField
          id="eb-hh"
          label={s.households}
          value={st.households}
          onValue={(v) => set('households', v)}
          locale={locale}
          integer
          hint={s.householdsHint}
          error={hh != null && !hhOk ? s.errHouseholds : null}
        />
        <fieldset class="sm:col-span-2">
          <legend class="label">{s.vat}</legend>
          <Seg
            label={s.vat}
            value={st.vat}
            onChange={(v) => set('vat', v)}
            options={[
              { value: '8', label: '8%' },
              { value: '10', label: '10%' },
            ]}
          />
          <p class="hint mt-1">{s.vatNote}</p>
        </fieldset>
      </div>

      <details class="card p-4" open={edited}>
        <summary class="cursor-pointer font-semibold">{s.prices}</summary>
        <div class="mt-3 grid gap-3 sm:grid-cols-3">
          {st.prices.map((p, i) => (
            <NumberField
              key={i}
              id={`eb-p${i}`}
              label={`${fmt(s.tierN, { n: i + 1 })} (${
                i === 5 ? fmt(s.rangeOver, { from: bounds[i]!.from + 1 }) : fmt(s.range, { from: bounds[i]!.from + 1, to: bounds[i]!.to })
              })`}
              value={p}
              onValue={(v) => set('prices', st.prices.map((x, j) => (j === i ? v : x)))}
              locale={locale}
              suffix="đ"
              error={prices[i] != null && !(prices[i]! > 0) ? s.errPrice : null}
            />
          ))}
        </div>
        <button type="button" class="btn-ghost btn-sm mt-3" disabled={!edited} onClick={() => set('prices', defaultPriceText())}>
          <Icon name="refresh" />
          {s.reset}
        </button>
      </details>

      {shown && (
        <div class="space-y-5" aria-live="polite">
          <div class="grid gap-3 sm:grid-cols-2">
            {est ? (
              <BigStat
                label={s.estKwh}
                value={`${num(est.kwh)} kWh`}
                sub={fmt(s.estSub, { n: num(est.exact, 1), k: num(est.kwh), b: money(est.bill.total) })}
              />
            ) : (
              <BigStat label={s.total} value={money(shown.total)} />
            )}
            {shown.kwh > 0 && <BigStat label={s.avg} value={fmt(s.perKwh, { n: num(shown.total / shown.kwh) })} />}
          </div>

          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">{s.breakdown}</h2>
            <table class="w-full min-w-[30rem] text-sm">
              <thead>
                <tr class="text-muted text-right">
                  <th scope="col" class="px-2 py-1 text-left">{s.cTier}</th>
                  <th scope="col" class="px-2 py-1 text-left">{s.cRange}</th>
                  <th scope="col" class="px-2 py-1">{s.cKwh}</th>
                  <th scope="col" class="px-2 py-1">{s.cPrice}</th>
                  <th scope="col" class="px-2 py-1">{s.cAmount}</th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {shown.lines.map((l) => (
                  <tr key={l.tier} class={`text-right ${l.kwh > 0 ? '' : 'text-muted'}`}>
                    <th scope="row" class="px-2 py-1 text-left font-normal">{l.tier}</th>
                    <td class="px-2 py-1 text-left">
                      {Number.isFinite(l.to)
                        ? fmt(s.range, { from: num(l.from + 1), to: num(l.to) })
                        : fmt(s.rangeOver, { from: num(l.from + 1) })}
                    </td>
                    <td class="px-2 py-1 font-mono">{num(l.kwh, 2)}</td>
                    <td class="px-2 py-1 font-mono">{num(l.price, 2)}</td>
                    <td class="px-2 py-1 font-mono">{num(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <ResultTable>
            <ResultRow label={s.subtotal} value={money(shown.subtotal)} />
            <ResultRow label={fmt(s.vatAmount, { r: vat })} value={money(shown.vat)} />
            <ResultRow label={s.total} value={money(shown.total)} highlight />
          </ResultTable>
        </div>
      )}

      <Note>{s.disclaimer}</Note>
    </div>
  );
}
