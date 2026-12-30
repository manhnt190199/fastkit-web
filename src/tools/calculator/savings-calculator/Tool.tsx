import { useMemo } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { fmt } from '@/i18n';
import { fmtMoney, fmtNum, parseNum } from '@/lib/calc-kit/number';
import { BigStat, Note, NumberField, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { isoToDays, MAX_MONTHS, MAX_TERMS, monthlyPlan, termDeposit, type Rollover } from './logic';
import { DateField as DateInput } from '@/ui/DateField';

const T = {
  vi: {
    mode: 'Hình thức gửi',
    term: 'Gửi có kỳ hạn',
    monthly: 'Gửi góp hằng tháng',
    principal: 'Số tiền gửi',
    rate: 'Lãi suất (%/năm)',
    termMonths: 'Kỳ hạn',
    termOpt: '{n} tháng',
    custom: 'Khác…',
    customMonths: 'Số tháng của kỳ hạn',
    start: 'Ngày gửi',
    terms: 'Số kỳ gửi liên tiếp',
    termsHint: '1 = không tái tục. Ví dụ kỳ hạn 6 tháng, gửi 4 kỳ = 2 năm.',
    rollover: 'Khi đến hạn',
    compound: 'Tái tục cả gốc và lãi',
    principalOnly: 'Tái tục gốc, rút lãi',
    initial: 'Số tiền gửi ban đầu (không bắt buộc)',
    perMonth: 'Số tiền góp mỗi tháng',
    months: 'Số tháng gửi góp',
    monthsUnit: 'tháng',
    monthlyHint:
      'Lần góp đầu vào ngày gửi, các lần sau cách nhau 1 tháng; tất cả đáo hạn cùng lúc sau số tháng đã chọn.',
    errAmount: 'Nhập số tiền lớn hơn 0.',
    errRate: 'Lãi suất phải từ 0 đến 100%/năm.',
    errMonths: `Số tháng phải là số nguyên từ 1 đến ${MAX_MONTHS}.`,
    errTerms: `Số kỳ phải từ 1 đến ${MAX_TERMS}.`,
    errDate: 'Chọn ngày gửi hợp lệ.',
    interest: 'Tiền lãi',
    final: 'Tổng nhận khi tất toán',
    maturity: 'Ngày đáo hạn',
    days: '{n} ngày',
    summary: 'Tóm tắt',
    rDeposit: 'Tổng tiền gốc đã gửi',
    rInterest: 'Tổng tiền lãi',
    rWithdrawn: 'Trong đó lãi đã rút mỗi kỳ',
    rFinal: 'Tổng gốc + lãi',
    rEffective: 'Lợi suất bình quân năm (trên gốc ban đầu)',
    table: 'Chi tiết từng kỳ',
    tableM: 'Chi tiết từng lần gửi',
    cTerm: 'Kỳ',
    cFrom: 'Từ ngày',
    cTo: 'Đến ngày',
    cDays: 'Số ngày',
    cOpening: 'Tiền gốc',
    cInterest: 'Lãi',
    cClosing: 'Số dư cuối kỳ',
    cDate: 'Ngày gửi',
    cAmount: 'Số tiền',
    cIndex: 'Lần',
    formula: 'Tiền lãi = Số tiền gửi × Lãi suất năm × Số ngày thực gửi ÷ 365, làm tròn tới đồng.',
    disclaimer:
      'Kết quả là ước tính tham khảo. Lãi suất, cách tính số ngày, quy định tái tục và lãi rút trước hạn tuỳ từng ngân hàng — hãy đối chiếu với biểu lãi suất và điều khoản của ngân hàng.',
  },
  en: {
    mode: 'Deposit type',
    term: 'Term deposit',
    monthly: 'Monthly savings plan',
    principal: 'Deposit amount',
    rate: 'Interest rate (% per year)',
    termMonths: 'Term',
    termOpt: '{n} months',
    custom: 'Other…',
    customMonths: 'Term length in months',
    start: 'Start date',
    terms: 'Number of consecutive terms',
    termsHint: '1 = no rollover. E.g. a 6-month term rolled 4 times = 2 years.',
    rollover: 'At maturity',
    compound: 'Roll over principal + interest',
    principalOnly: 'Roll over principal, withdraw interest',
    initial: 'Initial deposit (optional)',
    perMonth: 'Monthly contribution',
    months: 'Number of months',
    monthsUnit: 'months',
    monthlyHint:
      'The first contribution is made on the start date, then one every month; everything matures together.',
    errAmount: 'Enter an amount above 0.',
    errRate: 'The rate must be between 0 and 100% per year.',
    errMonths: `Months must be a whole number from 1 to ${MAX_MONTHS}.`,
    errTerms: `Terms must be from 1 to ${MAX_TERMS}.`,
    errDate: 'Choose a valid start date.',
    interest: 'Interest',
    final: 'Total at maturity',
    maturity: 'Maturity date',
    days: '{n} days',
    summary: 'Summary',
    rDeposit: 'Total deposited',
    rInterest: 'Total interest',
    rWithdrawn: 'of which withdrawn each term',
    rFinal: 'Principal + interest',
    rEffective: 'Average annual yield (on the initial deposit)',
    table: 'Term by term',
    tableM: 'Each contribution',
    cTerm: 'Term',
    cFrom: 'From',
    cTo: 'To',
    cDays: 'Days',
    cOpening: 'Principal',
    cInterest: 'Interest',
    cClosing: 'Closing balance',
    cDate: 'Date',
    cAmount: 'Amount',
    cIndex: '#',
    formula: 'Interest = deposit × annual rate × actual days ÷ 365, rounded to the dong.',
    disclaimer:
      'This is an estimate for reference. Rates, day counting, rollover rules and early-withdrawal interest vary by bank — check your bank’s rate sheet and terms.',
  },
} as const;

const TERMS = [1, 3, 6, 9, 12, 18, 24, 36];
const pad = (n: number) => String(n).padStart(2, '0');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

interface State {
  mode: 'term' | 'monthly';
  principal: string;
  rate: string;
  termSel: string;
  customMonths: string;
  start: string;
  terms: string;
  rollover: Rollover;
  initial: string;
  perMonth: string;
  months: string;
}

const INIT: State = {
  mode: 'term',
  principal: '100.000.000',
  rate: '5',
  termSel: '12',
  customMonths: '15',
  start: '',
  terms: '1',
  rollover: 'compound',
  initial: '',
  perMonth: '2.000.000',
  months: '12',
};

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [st, setSt] = useStored<State>('savings-calculator:v1', INIT, (raw, init) => {
    const v = { ...init, ...(raw as Partial<State>) };
    const str = (x: unknown, d: string) => (typeof x === 'string' ? x : d);
    return {
      mode: v.mode === 'monthly' ? 'monthly' : 'term',
      principal: str(v.principal, init.principal),
      rate: str(v.rate, init.rate),
      termSel: str(v.termSel, init.termSel),
      customMonths: str(v.customMonths, init.customMonths),
      start: str(v.start, ''),
      terms: str(v.terms, init.terms),
      rollover: v.rollover === 'principal' ? 'principal' : 'compound',
      initial: str(v.initial, ''),
      perMonth: str(v.perMonth, init.perMonth),
      months: str(v.months, init.months),
    };
  });
  const set = <K extends keyof State>(k: K, v: State[K]) => setSt((p) => ({ ...p, [k]: v }));

  const money = (n: number) => fmtMoney(n, locale);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
      timeZone: 'UTC',
      day: '2-digit',
      month: locale === 'vi' ? '2-digit' : 'short',
      year: 'numeric',
    }).format(new Date(`${iso}T00:00:00Z`));

  const start = st.start || todayIso();
  const startOk = isoToDays(start) != null && start >= '1900-01-01' && start <= '2199-12-31';
  const rate = parseNum(st.rate, locale);
  const rateErr = rate != null && (rate < 0 || rate > 100);
  const okInt = (n: number | null, max: number) => n != null && Number.isInteger(n) && n >= 1 && n <= max;

  // ── Gửi có kỳ hạn ──
  const principal = parseNum(st.principal, locale);
  const termMonths = st.termSel === 'custom' ? parseNum(st.customMonths, locale) : Number(st.termSel);
  const terms = parseNum(st.terms, locale);
  const termKey =
    st.mode === 'term' &&
    startOk &&
    principal != null &&
    principal > 0 &&
    principal <= 1e13 &&
    rate != null &&
    !rateErr &&
    okInt(termMonths, MAX_MONTHS) &&
    okInt(terms, MAX_TERMS) &&
    termMonths! * terms! <= 1200
      ? JSON.stringify({ principal, rate, termMonths, start, terms, rollover: st.rollover })
      : '';
  const termRes = useMemo(() => (termKey ? termDeposit(JSON.parse(termKey)) : null), [termKey]);

  // ── Gửi góp ──
  const initial = st.initial.trim() ? parseNum(st.initial, locale) : 0;
  const perMonth = st.perMonth.trim() ? parseNum(st.perMonth, locale) : 0;
  const months = parseNum(st.months, locale);
  const monthlyKey =
    st.mode === 'monthly' &&
    startOk &&
    initial != null &&
    perMonth != null &&
    initial >= 0 &&
    perMonth >= 0 &&
    initial + perMonth > 0 &&
    initial + perMonth * 600 <= 1e13 &&
    rate != null &&
    !rateErr &&
    okInt(months, MAX_MONTHS)
      ? JSON.stringify({ initial, monthly: perMonth, months, rate, start })
      : '';
  const monthlyRes = useMemo(() => (monthlyKey ? monthlyPlan(JSON.parse(monthlyKey)) : null), [monthlyKey]);

  const termMonthsErr = st.termSel === 'custom' && st.customMonths.trim() && !okInt(termMonths, MAX_MONTHS);

  return (
    <div class="space-y-5">
      <Seg
        label={s.mode}
        value={st.mode}
        onChange={(v) => set('mode', v)}
        options={[
          { value: 'term', label: s.term },
          { value: 'monthly', label: s.monthly },
        ]}
      />

      <div class="grid gap-4 sm:grid-cols-2">
        {st.mode === 'term' ? (
          <>
            <NumberField
              id="sv-principal"
              label={s.principal}
              value={st.principal}
              onValue={(v) => set('principal', v)}
              locale={locale}
              suffix={locale === 'vi' ? 'đ' : 'VND'}
              integer
              error={principal != null && principal <= 0 ? s.errAmount : null}
            />
            <NumberField
              id="sv-rate"
              label={s.rate}
              value={st.rate}
              onValue={(v) => set('rate', v)}
              locale={locale}
              suffix="%"
              error={rateErr ? s.errRate : null}
            />
            <div>
              <label class="label" for="sv-term">
                {s.termMonths}
              </label>
              <select
                id="sv-term"
                class="field"
                value={st.termSel}
                onChange={(e) => set('termSel', e.currentTarget.value)}
              >
                {TERMS.map((n) => (
                  <option key={n} value={String(n)}>
                    {fmt(s.termOpt, { n })}
                  </option>
                ))}
                <option value="custom">{s.custom}</option>
              </select>
              {st.termSel === 'custom' && (
                <NumberField
                  class="mt-2"
                  id="sv-custom"
                  label={s.customMonths}
                  value={st.customMonths}
                  onValue={(v) => set('customMonths', v)}
                  locale={locale}
                  integer
                  suffix={s.monthsUnit}
                  error={termMonthsErr ? s.errMonths : null}
                />
              )}
            </div>
            <DateField
              id="sv-start"
              label={s.start}
              value={start}
              onValue={(v) => set('start', v)}
              error={startOk ? null : s.errDate}
            />
            <NumberField
              id="sv-terms"
              label={s.terms}
              value={st.terms}
              onValue={(v) => set('terms', v)}
              locale={locale}
              integer
              hint={s.termsHint}
              error={terms != null && !okInt(terms, MAX_TERMS) ? s.errTerms : null}
            />
            {terms != null && terms > 1 && (
              <fieldset>
                <legend class="label">{s.rollover}</legend>
                <Seg
                  label={s.rollover}
                  value={st.rollover}
                  onChange={(v) => set('rollover', v)}
                  options={[
                    { value: 'compound', label: s.compound },
                    { value: 'principal', label: s.principalOnly },
                  ]}
                />
              </fieldset>
            )}
          </>
        ) : (
          <>
            <NumberField
              id="sv-per"
              label={s.perMonth}
              value={st.perMonth}
              onValue={(v) => set('perMonth', v)}
              locale={locale}
              suffix={locale === 'vi' ? 'đ' : 'VND'}
              integer
            />
            <NumberField
              id="sv-initial"
              label={s.initial}
              value={st.initial}
              onValue={(v) => set('initial', v)}
              locale={locale}
              suffix={locale === 'vi' ? 'đ' : 'VND'}
              integer
            />
            <NumberField
              id="sv-months"
              label={s.months}
              value={st.months}
              onValue={(v) => set('months', v)}
              locale={locale}
              integer
              suffix={s.monthsUnit}
              error={months != null && !okInt(months, MAX_MONTHS) ? s.errMonths : null}
            />
            <NumberField
              id="sv-rate2"
              label={s.rate}
              value={st.rate}
              onValue={(v) => set('rate', v)}
              locale={locale}
              suffix="%"
              error={rateErr ? s.errRate : null}
            />
            <DateField
              id="sv-start2"
              label={s.start}
              value={start}
              onValue={(v) => set('start', v)}
              error={startOk ? null : s.errDate}
            />
            <p class="hint sm:col-span-2">{s.monthlyHint}</p>
          </>
        )}
      </div>

      {termRes && principal != null && (
        <div class="space-y-5" aria-live="polite">
          <div class="grid gap-3 sm:grid-cols-3">
            <BigStat label={s.interest} value={money(termRes.totalInterest)} />
            <BigStat label={s.final} value={money(termRes.finalAmount)} />
            <BigStat
              label={s.maturity}
              value={date(termRes.maturity)}
              sub={fmt(s.days, { n: fmtNum(termRes.totalDays, locale) })}
            />
          </div>
          <ResultTable title={s.summary}>
            <ResultRow label={s.rDeposit} value={money(principal)} />
            <ResultRow label={s.rInterest} value={money(termRes.totalInterest)} />
            {st.rollover === 'principal' && termRes.rows.length > 1 && (
              <ResultRow label={s.rWithdrawn} value={money(termRes.totalInterest)} muted />
            )}
            {termRes.totalDays > 0 && (
              <ResultRow
                label={s.rEffective}
                value={`${fmtNum((termRes.totalInterest / principal / termRes.totalDays) * 365 * 100, locale, 2)}%`}
                muted
              />
            )}
            <ResultRow label={s.rFinal} value={money(termRes.finalAmount)} highlight />
          </ResultTable>
          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">{s.table}</h2>
            <table class="w-full min-w-[36rem] text-sm">
              <thead>
                <tr class="text-muted text-right">
                  <th scope="col" class="px-2 py-1 text-left">
                    {s.cTerm}
                  </th>
                  <th scope="col" class="px-2 py-1 text-left">
                    {s.cFrom}
                  </th>
                  <th scope="col" class="px-2 py-1 text-left">
                    {s.cTo}
                  </th>
                  <th scope="col" class="px-2 py-1">
                    {s.cDays}
                  </th>
                  <th scope="col" class="px-2 py-1">
                    {s.cOpening}
                  </th>
                  <th scope="col" class="px-2 py-1">
                    {s.cInterest}
                  </th>
                  <th scope="col" class="px-2 py-1">
                    {s.cClosing}
                  </th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {termRes.rows.map((r) => (
                  <tr key={r.index} class="text-right">
                    <th scope="row" class="px-2 py-1 text-left font-normal">
                      {r.index}
                    </th>
                    <td class="px-2 py-1 text-left">{date(r.from)}</td>
                    <td class="px-2 py-1 text-left">{date(r.to)}</td>
                    <td class="px-2 py-1 font-mono">{r.days}</td>
                    <td class="px-2 py-1 font-mono">{fmtNum(r.opening, locale, 0)}</td>
                    <td class="px-2 py-1 font-mono">{fmtNum(r.interest, locale, 0)}</td>
                    <td class="px-2 py-1 font-mono font-semibold">{fmtNum(r.closing, locale, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {monthlyRes && (
        <div class="space-y-5" aria-live="polite">
          <div class="grid gap-3 sm:grid-cols-3">
            <BigStat label={s.interest} value={money(monthlyRes.totalInterest)} />
            <BigStat label={s.final} value={money(monthlyRes.finalAmount)} />
            <BigStat label={s.maturity} value={date(monthlyRes.maturity)} />
          </div>
          <ResultTable title={s.summary}>
            <ResultRow label={s.rDeposit} value={money(monthlyRes.totalDeposit)} />
            <ResultRow label={s.rInterest} value={money(monthlyRes.totalInterest)} />
            <ResultRow label={s.rFinal} value={money(monthlyRes.finalAmount)} highlight />
          </ResultTable>
          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">{s.tableM}</h2>
            <table class="w-full min-w-[28rem] text-sm">
              <thead>
                <tr class="text-muted text-right">
                  <th scope="col" class="px-2 py-1 text-left">
                    {s.cIndex}
                  </th>
                  <th scope="col" class="px-2 py-1 text-left">
                    {s.cDate}
                  </th>
                  <th scope="col" class="px-2 py-1">
                    {s.cAmount}
                  </th>
                  <th scope="col" class="px-2 py-1">
                    {s.cDays}
                  </th>
                  <th scope="col" class="px-2 py-1">
                    {s.cInterest}
                  </th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {monthlyRes.rows.map((r) => (
                  <tr key={r.index} class="text-right">
                    <th scope="row" class="px-2 py-1 text-left font-normal">
                      {r.index}
                    </th>
                    <td class="px-2 py-1 text-left">{date(r.date)}</td>
                    <td class="px-2 py-1 font-mono">{fmtNum(r.amount, locale, 0)}</td>
                    <td class="px-2 py-1 font-mono">{r.days}</td>
                    <td class="px-2 py-1 font-mono">{fmtNum(r.interest, locale, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      <p class="hint">{s.formula}</p>
      <Note>{s.disclaimer}</Note>
    </div>
  );
}

function DateField({
  id,
  label,
  value,
  onValue,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onValue: (v: string) => void;
  error: string | null;
}) {
  return (
    <div>
      <label class="label" for={id}>
        {label}
      </label>
      <DateInput
        id={id}
        min="1900-01-01"
        max="2199-12-31"
        value={value}
        aria-invalid={!!error}
        onValue={onValue}
      />
      {error && (
        <p class="text-error mt-1 text-sm" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
