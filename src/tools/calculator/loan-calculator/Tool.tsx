import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { fmtMoney, fmtNum, parseNum } from '@/lib/calc-kit/number';
import { BigStat, Note, NumberField, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { downloadCsv } from '@/lib/calc-kit/csv';
import { buildSchedule, MAX_MONTHS, validateLoan, type LoanMethod } from './logic';

const T = {
  vi: {
    principal: 'Số tiền vay',
    term: 'Thời hạn vay',
    unit: 'Đơn vị thời hạn',
    months: 'tháng',
    years: 'năm',
    rate: 'Lãi suất (%/năm)',
    rateFloat: 'Lãi suất thả nổi sau ưu đãi (%/năm)',
    method: 'Cách trả',
    declining: 'Dư nợ giảm dần',
    annuity: 'Trả góp đều hằng tháng',
    decliningHint: 'Gốc trả đều mỗi tháng, lãi tính trên dư nợ còn lại → tháng đầu trả nhiều nhất, giảm dần về sau.',
    annuityHint: 'Tổng gốc + lãi mỗi tháng bằng nhau (tính lại khi lãi suất thay đổi).',
    promo: 'Có lãi suất ưu đãi những tháng đầu',
    promoMonths: 'Số tháng ưu đãi',
    promoRate: 'Lãi suất ưu đãi (%/năm)',
    errPrincipal: 'Nhập số tiền vay lớn hơn 0.',
    errMonths: `Thời hạn phải từ 1 tháng đến ${MAX_MONTHS / 12} năm.`,
    errRate: 'Lãi suất phải từ 0 đến 100%/năm.',
    errPromo: 'Số tháng ưu đãi phải là số nguyên nhỏ hơn thời hạn vay, lãi suất ưu đãi từ 0 đến 100%.',
    first: 'Trả tháng đầu',
    monthly: 'Trả mỗi tháng',
    range: 'Thấp nhất {min} – cao nhất {max}',
    totalInterest: 'Tổng tiền lãi',
    totalPay: 'Tổng gốc + lãi',
    summary: 'Tóm tắt',
    rowPrincipal: 'Số tiền vay',
    rowTerm: 'Thời hạn',
    rowTermVal: '{n} tháng',
    rowInterest: 'Tổng lãi phải trả',
    rowTotal: 'Tổng số tiền phải trả',
    rowRatio: 'Tiền lãi so với tiền vay',
    schedule: 'Lịch trả nợ hằng tháng',
    csv: 'Tải CSV (Excel)',
    cMonth: 'Tháng',
    cRate: 'Lãi suất',
    cOpening: 'Dư nợ đầu kỳ',
    cPrincipal: 'Gốc',
    cInterest: 'Lãi',
    cPayment: 'Tổng trả',
    cClosing: 'Dư nợ cuối kỳ',
    total: 'Tổng',
    file: 'lich-tra-no',
    note: 'Lãi tháng = dư nợ × lãi suất năm ÷ 12, làm tròn tới đồng. Ngân hàng có thể tính theo số ngày thực tế (÷ 365), thu phí trả nợ trước hạn, bảo hiểm khoản vay… nên số tiền thực tế có thể khác.',
    disclaimer: 'Kết quả chỉ mang tính ước tính để tham khảo, không phải cam kết hay tư vấn tài chính. Hãy đối chiếu hợp đồng tín dụng và lịch trả nợ do ngân hàng cung cấp.',
  },
  en: {
    principal: 'Loan amount',
    term: 'Loan term',
    unit: 'Term unit',
    months: 'months',
    years: 'years',
    rate: 'Interest rate (% per year)',
    rateFloat: 'Rate after the promotional period (% per year)',
    method: 'Repayment method',
    declining: 'Declining balance',
    annuity: 'Equal monthly payments',
    decliningHint: 'Equal principal each month plus interest on the remaining balance — the first payment is the largest.',
    annuityHint: 'Principal + interest is the same every month (recalculated when the rate changes).',
    promo: 'Promotional rate for the first months',
    promoMonths: 'Promotional months',
    promoRate: 'Promotional rate (% per year)',
    errPrincipal: 'Enter a loan amount above 0.',
    errMonths: `The term must be between 1 month and ${MAX_MONTHS / 12} years.`,
    errRate: 'The rate must be between 0 and 100% per year.',
    errPromo: 'Promotional months must be a whole number shorter than the term; the promotional rate 0–100%.',
    first: 'First payment',
    monthly: 'Monthly payment',
    range: 'Lowest {min} – highest {max}',
    totalInterest: 'Total interest',
    totalPay: 'Total principal + interest',
    summary: 'Summary',
    rowPrincipal: 'Loan amount',
    rowTerm: 'Term',
    rowTermVal: '{n} months',
    rowInterest: 'Total interest',
    rowTotal: 'Total repaid',
    rowRatio: 'Interest relative to the loan',
    schedule: 'Monthly repayment schedule',
    csv: 'Download CSV (Excel)',
    cMonth: 'Month',
    cRate: 'Rate',
    cOpening: 'Opening balance',
    cPrincipal: 'Principal',
    cInterest: 'Interest',
    cPayment: 'Payment',
    cClosing: 'Closing balance',
    total: 'Total',
    file: 'loan-schedule',
    note: 'Monthly interest = balance × annual rate ÷ 12, rounded to the dong. Banks may use actual days (÷ 365), charge early-repayment fees or loan insurance, so real figures can differ.',
    disclaimer: 'This is an estimate for reference only, not an offer or financial advice. Check your loan contract and the schedule provided by your bank.',
  },
} as const;

interface State {
  principal: string;
  term: string;
  unit: 'month' | 'year';
  rate: string;
  method: LoanMethod;
  promo: boolean;
  promoMonths: string;
  promoRate: string;
}

const INIT: State = {
  principal: '1.000.000.000',
  term: '20',
  unit: 'year',
  rate: '10',
  method: 'declining',
  promo: false,
  promoMonths: '12',
  promoRate: '7',
};

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [st, setSt] = useStored<State>('loan-calculator:v1', INIT, (raw, init) => {
    const v = { ...init, ...(raw as Partial<State>) };
    return {
      principal: String(v.principal),
      term: String(v.term),
      unit: v.unit === 'month' ? 'month' : 'year',
      rate: String(v.rate),
      method: v.method === 'annuity' ? 'annuity' : 'declining',
      promo: v.promo === true,
      promoMonths: String(v.promoMonths),
      promoRate: String(v.promoRate),
    };
  });
  const set = <K extends keyof State>(k: K, v: State[K]) => setSt((p) => ({ ...p, [k]: v }));
  const [showAll, setShowAll] = useState(false);

  const money = (n: number) => fmtMoney(n, locale);
  const principal = parseNum(st.principal, locale);
  const term = parseNum(st.term, locale);
  const rate = parseNum(st.rate, locale);
  const promoMonths = parseNum(st.promoMonths, locale);
  const promoRate = parseNum(st.promoRate, locale);
  const months = term == null ? NaN : Math.round(st.unit === 'year' ? term * 12 : term);

  const input = {
    principal: principal ?? NaN,
    months,
    rate: rate ?? NaN,
    method: st.method,
    promoMonths: st.promo ? (promoMonths ?? NaN) : 0,
    promoRate: st.promo ? (promoRate ?? NaN) : undefined,
  };
  const ready = principal != null && term != null && rate != null && (!st.promo || (promoMonths != null && promoRate != null));
  const errs = ready ? validateLoan(input) : [];
  const key = ready && errs.length === 0 ? JSON.stringify(input) : '';
  const result = useMemo(() => (key ? buildSchedule(JSON.parse(key) as typeof input) : null), [key]);

  const exportCsv = () => {
    if (!result) return;
    downloadCsv(
      [
        [s.cMonth, `${s.cRate} (%)`, s.cOpening, s.cPrincipal, s.cInterest, s.cPayment, s.cClosing],
        ...result.rows.map((r) => [r.month, r.rate, r.opening, r.principal, r.interest, r.payment, r.closing]),
        [s.total, '', '', result.totalPrincipal, result.totalInterest, result.totalPayment, ''],
      ],
      `${s.file}.csv`,
    );
  };

  const equal = result && result.maxPayment === result.minPayment;
  const rows = result ? (showAll ? result.rows : result.rows.slice(0, 24)) : [];

  return (
    <div class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-2">
        <NumberField
          id="ln-principal"
          label={s.principal}
          value={st.principal}
          onValue={(v) => set('principal', v)}
          locale={locale}
          suffix={locale === 'vi' ? 'đ' : 'VND'}
          integer
          error={errs.includes('principal') ? s.errPrincipal : null}
        />
        <div>
          <NumberField
            id="ln-term"
            label={s.term}
            value={st.term}
            onValue={(v) => set('term', v)}
            locale={locale}
            error={errs.includes('months') ? s.errMonths : null}
          />
          <Seg
            class="mt-2"
            label={s.unit}
            value={st.unit}
            onChange={(v) => set('unit', v)}
            options={[
              { value: 'year', label: s.years },
              { value: 'month', label: s.months },
            ]}
          />
        </div>
        <NumberField
          id="ln-rate"
          label={st.promo ? s.rateFloat : s.rate}
          value={st.rate}
          onValue={(v) => set('rate', v)}
          locale={locale}
          suffix="%"
          error={errs.includes('rate') ? s.errRate : null}
        />
        <div>
          <span class="label">{s.method}</span>
          <Seg
            label={s.method}
            value={st.method}
            onChange={(v) => set('method', v)}
            options={[
              { value: 'declining', label: s.declining },
              { value: 'annuity', label: s.annuity },
            ]}
          />
          <p class="hint mt-1">{st.method === 'declining' ? s.decliningHint : s.annuityHint}</p>
        </div>
      </div>

      <fieldset class="card space-y-3 p-4">
        <legend class="sr-only">{s.promo}</legend>
        <label class="check">
          <input type="checkbox" checked={st.promo} onChange={(e) => set('promo', e.currentTarget.checked)} />
          {s.promo}
        </label>
        {st.promo && (
          <div class="grid gap-4 sm:grid-cols-2">
            <NumberField
              id="ln-pm"
              label={s.promoMonths}
              value={st.promoMonths}
              onValue={(v) => set('promoMonths', v)}
              locale={locale}
              integer
              suffix={s.months}
            />
            <NumberField
              id="ln-pr"
              label={s.promoRate}
              value={st.promoRate}
              onValue={(v) => set('promoRate', v)}
              locale={locale}
              suffix="%"
            />
          </div>
        )}
        {errs.includes('promo') && <p class="text-error text-sm" role="alert">{s.errPromo}</p>}
      </fieldset>

      {result && (
        <div class="space-y-5" aria-live="polite">
          <div class="grid gap-3 sm:grid-cols-3">
            <BigStat
              label={equal ? s.monthly : s.first}
              value={money(result.firstPayment)}
              sub={equal ? undefined : fmt(s.range, { min: money(result.minPayment), max: money(result.maxPayment) })}
            />
            <BigStat label={s.totalInterest} value={money(result.totalInterest)} />
            <BigStat label={s.totalPay} value={money(result.totalPayment)} />
          </div>

          <ResultTable title={s.summary}>
            <ResultRow label={s.rowPrincipal} value={money(result.totalPrincipal)} />
            <ResultRow label={s.rowTerm} value={fmt(s.rowTermVal, { n: fmtNum(months, locale) })} />
            <ResultRow label={s.rowInterest} value={money(result.totalInterest)} />
            <ResultRow
              label={s.rowRatio}
              value={`${fmtNum((result.totalInterest / result.totalPrincipal) * 100, locale, 2)}%`}
              muted
            />
            <ResultRow label={s.rowTotal} value={money(result.totalPayment)} highlight />
          </ResultTable>

          <section class="card space-y-3 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-lg font-semibold">{s.schedule}</h2>
              <button type="button" class="btn-secondary btn-sm" onClick={exportCsv}>
                <Icon name="download" />
                {s.csv}
              </button>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full min-w-[40rem] text-sm">
                <thead>
                  <tr class="text-muted text-right">
                    <th scope="col" class="px-2 py-1 text-left">{s.cMonth}</th>
                    <th scope="col" class="px-2 py-1">{s.cRate}</th>
                    <th scope="col" class="px-2 py-1">{s.cOpening}</th>
                    <th scope="col" class="px-2 py-1">{s.cPrincipal}</th>
                    <th scope="col" class="px-2 py-1">{s.cInterest}</th>
                    <th scope="col" class="px-2 py-1">{s.cPayment}</th>
                    <th scope="col" class="px-2 py-1">{s.cClosing}</th>
                  </tr>
                </thead>
                <tbody class="divide-line divide-y font-mono">
                  {rows.map((r) => (
                    <tr key={r.month} class="text-right">
                      <th scope="row" class="px-2 py-1 text-left font-sans font-normal">{r.month}</th>
                      <td class="px-2 py-1">{fmtNum(r.rate, locale, 2)}%</td>
                      <td class="px-2 py-1">{fmtNum(r.opening, locale, 0)}</td>
                      <td class="px-2 py-1">{fmtNum(r.principal, locale, 0)}</td>
                      <td class="px-2 py-1">{fmtNum(r.interest, locale, 0)}</td>
                      <td class="px-2 py-1 font-semibold">{fmtNum(r.payment, locale, 0)}</td>
                      <td class="px-2 py-1">{fmtNum(r.closing, locale, 0)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr class="border-line border-t-2 text-right font-mono font-semibold">
                    <th scope="row" class="px-2 py-2 text-left font-sans">{s.total}</th>
                    <td />
                    <td />
                    <td class="px-2 py-2">{fmtNum(result.totalPrincipal, locale, 0)}</td>
                    <td class="px-2 py-2">{fmtNum(result.totalInterest, locale, 0)}</td>
                    <td class="px-2 py-2">{fmtNum(result.totalPayment, locale, 0)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
            {result.rows.length > 24 && (
              <button type="button" class="btn-ghost btn-sm" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
                <Icon name={showAll ? 'arrow-up' : 'chevron-down'} />
                {showAll
                  ? locale === 'vi'
                    ? 'Thu gọn'
                    : 'Show less'
                  : locale === 'vi'
                    ? `Xem đủ ${result.rows.length} tháng`
                    : `Show all ${result.rows.length} months`}
              </button>
            )}
          </section>
        </div>
      )}

      <p class="hint">{s.note}</p>
      <Note>{s.disclaimer}</Note>
    </div>
  );
}
