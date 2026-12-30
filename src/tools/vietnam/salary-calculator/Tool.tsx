import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { SALARY_PARAM_SETS, paramsForDate } from '@/config/salary-vn';
import { grossToNet, netToGross, type Region } from '@/lib/vn/salary';
import { moneyUnit, parseMoney } from './logic';

const T = {
  vi: {
    mode: 'Chiều tính',
    g2n: 'Gross → Net',
    n2g: 'Net → Gross',
    gross: 'Lương Gross (đồng/tháng)',
    net: 'Lương Net mong muốn (đồng/tháng)',
    dependents: 'Số người phụ thuộc',
    region: 'Vùng (theo nơi làm việc)',
    regionN: 'Vùng {n}',
    insurance: 'Lương đóng bảo hiểm',
    insSame: 'Bằng lương Gross',
    insCustom: 'Mức khác',
    insAmount: 'Mức lương đóng bảo hiểm (đồng/tháng)',
    period: 'Kỳ áp dụng (bộ tham số)',
    errAmount: 'Hãy nhập số tiền hợp lệ (số nguyên dương).',
    errIns: 'Hãy nhập mức lương đóng bảo hiểm.',
    errNoSolution: 'Không tìm được mức Gross phù hợp với các thông số đã nhập.',
    warnMin: 'Lương đóng bảo hiểm thấp hơn lương tối thiểu vùng {n} ({min} đ) — doanh nghiệp không được đóng thấp hơn mức này.',
    result: 'Kết quả',
    item: 'Khoản',
    amount: 'Số tiền (đ)',
    rowGross: 'Lương Gross',
    rowSi: 'Bảo hiểm xã hội ({r})',
    rowHi: 'Bảo hiểm y tế ({r})',
    rowUi: 'Bảo hiểm thất nghiệp ({r})',
    rowInsBase: 'Lương tính BHXH, BHYT / BHTN (sau khi áp trần)',
    rowPre: 'Thu nhập trước thuế',
    rowPersonal: 'Giảm trừ bản thân',
    rowDep: 'Giảm trừ người phụ thuộc ({n} người)',
    rowTaxable: 'Thu nhập tính thuế',
    rowTax: 'Thuế thu nhập cá nhân',
    rowNet: 'Lương Net (thực nhận)',
    brackets: 'Thuế TNCN theo từng bậc',
    bracket: 'Bậc',
    range: 'Phần thu nhập tính thuế/tháng',
    rate: 'Thuế suất',
    portion: 'Thu nhập ở bậc',
    tax: 'Tiền thuế',
    upTo: 'Đến {to}',
    over: 'Trên {from}',
    between: 'Trên {from} đến {to}',
    mil: '{n} triệu',
    employer: 'Chi phí của người sử dụng lao động',
    eSi: 'BHXH ({r})',
    eOa: 'BH tai nạn lao động – bệnh nghề nghiệp ({r})',
    eHi: 'BHYT ({r})',
    eUi: 'BHTN ({r})',
    eTotal: 'Tổng tiền doanh nghiệp đóng bảo hiểm',
    eCost: 'Tổng chi phí cho người lao động',
    params: 'Tham số đang dùng',
    from: 'Áp dụng từ ngày {d}',
    fromTo: 'Áp dụng từ ngày {d} đến ngày {e}',
    pDeduct: 'Giảm trừ bản thân {p} đ/tháng; người phụ thuộc {d} đ/tháng',
    pBase: 'Lương cơ sở {b} đ → trần BHXH, BHYT {cap} đ',
    pMin: 'Lương tối thiểu vùng I–IV: {list} đ → trần BHTN vùng {n}: {cap} đ',
    pRates: 'Người lao động đóng 10,5% (BHXH 8%, BHYT 1,5%, BHTN 1%); doanh nghiệp đóng 21,5%',
    sources: 'Văn bản pháp luật',
    unverified: 'Bộ tham số này chưa được đối chiếu đầy đủ với văn bản gốc.',
    assumptions:
      'Giả định: người lao động cư trú, hợp đồng từ 3 tháng trở lên, toàn bộ thu nhập là thu nhập chịu thuế (chưa trừ các khoản phụ cấp được miễn thuế), chưa tính đoàn phí công đoàn.',
    disclaimer:
      'Kết quả chỉ mang tính tham khảo. Thông tin cần được kiểm chứng lại trước khi áp dụng chính thức; số liệu chính xác do doanh nghiệp và cơ quan thuế, bảo hiểm xác định.',
  },
  en: {
    mode: 'Direction',
    g2n: 'Gross → Net',
    n2g: 'Net → Gross',
    gross: 'Gross salary (VND/month)',
    net: 'Target net salary (VND/month)',
    dependents: 'Number of dependants',
    region: 'Region (by workplace)',
    regionN: 'Region {n}',
    insurance: 'Salary used for insurance',
    insSame: 'Same as gross',
    insCustom: 'Other amount',
    insAmount: 'Insurance salary (VND/month)',
    period: 'Rule set (period)',
    errAmount: 'Please enter a valid positive whole number.',
    errIns: 'Please enter the insurance salary.',
    errNoSolution: 'No gross salary matches these inputs.',
    warnMin: 'The insurance salary is below the region {n} minimum wage ({min} VND) — employers may not contribute on less than this.',
    result: 'Result',
    item: 'Item',
    amount: 'Amount (VND)',
    rowGross: 'Gross salary',
    rowSi: 'Social insurance ({r})',
    rowHi: 'Health insurance ({r})',
    rowUi: 'Unemployment insurance ({r})',
    rowInsBase: 'Insurance base for SI & HI / UI (after caps)',
    rowPre: 'Income before tax',
    rowPersonal: 'Personal deduction',
    rowDep: 'Dependant deduction ({n})',
    rowTaxable: 'Taxable income',
    rowTax: 'Personal income tax',
    rowNet: 'Net salary (take-home)',
    brackets: 'Income tax by bracket',
    bracket: 'Bracket',
    range: 'Monthly taxable income',
    rate: 'Rate',
    portion: 'Income in bracket',
    tax: 'Tax',
    upTo: 'Up to {to}',
    over: 'Over {from}',
    between: '{from} – {to}',
    mil: '{n}M',
    employer: 'Employer cost',
    eSi: 'Social insurance ({r})',
    eOa: 'Occupational accident & disease insurance ({r})',
    eHi: 'Health insurance ({r})',
    eUi: 'Unemployment insurance ({r})',
    eTotal: 'Total employer contributions',
    eCost: 'Total cost of employment',
    params: 'Parameters in use',
    from: 'Effective from {d}',
    fromTo: 'Effective {d} to {e}',
    pDeduct: 'Personal deduction VND {p}/month; each dependant VND {d}/month',
    pBase: 'Base salary VND {b} → SI & HI cap VND {cap}',
    pMin: 'Regional minimum wages I–IV: VND {list} → UI cap for region {n}: VND {cap}',
    pRates: 'Employee pays 10.5% (SI 8%, HI 1.5%, UI 1%); employer pays 21.5%',
    sources: 'Legal sources (Vietnamese)',
    unverified: 'This rule set has not been fully checked against the original legal texts.',
    assumptions:
      'Assumptions: tax-resident employee, labour contract of 3 months or longer, all income is taxable (no tax-exempt allowances), trade-union fee not included.',
    disclaimer:
      'For reference only. Verify the figures before relying on them officially; the exact amounts are determined by your employer and the tax and social-insurance authorities.',
  },
} as const;

const pad = (n: number) => String(n).padStart(2, '0');
const isoToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const isoToVi = (iso: string) => iso.split('-').reverse().join('/');

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const n = (x: number) => formatNumber(Math.round(x), locale);
  const pct = (r: number) => `${formatNumber(r * 100, locale, 1)}%`;

  const [mode, setMode] = useState<'g2n' | 'n2g'>('g2n');
  const [amountText, setAmountText] = useState('30.000.000');
  const [dependents, setDependents] = useState(0);
  const [region, setRegion] = useState<Region>(1);
  const [insMode, setInsMode] = useState<'same' | 'custom'>('same');
  const [insText, setInsText] = useState('');
  const [paramId, setParamId] = useState(() => paramsForDate(isoToday()).id);
  const params = SALARY_PARAM_SETS.find((p) => p.id === paramId) ?? paramsForDate(isoToday());

  const amount = parseMoney(amountText, locale);
  const insSalary = insMode === 'custom' ? parseMoney(insText, locale) : null;

  const outcome = useMemo(() => {
    if (amount == null) return { error: amountText.trim() ? s.errAmount : null };
    if (insMode === 'custom' && insSalary == null) return { error: s.errIns };
    const input = { dependents, region, insuranceSalary: insSalary };
    const r = mode === 'g2n' ? grossToNet(amount, input, params) : netToGross(amount, input, params);
    return r ? { r } : { error: s.errNoSolution };
  }, [amount, amountText, insMode, insSalary, dependents, region, mode, params, s]);

  const r = 'r' in outcome ? outcome.r : null;
  const minWage = params.regionalMinimum[region - 1]!;
  const mil = (v: number) => fmt(s.mil, { n: formatNumber(v / 1e6, locale, 1) });

  return (
    <div class="space-y-5">
      <div role="group" aria-label={s.mode} class="seg">
        <button type="button" aria-pressed={mode === 'g2n'} onClick={() => setMode('g2n')}>
          {s.g2n}
        </button>
        <button type="button" aria-pressed={mode === 'n2g'} onClick={() => setMode('n2g')}>
          {s.n2g}
        </button>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="sc-amount">
            {mode === 'g2n' ? s.gross : s.net}
          </label>
          <input
            id="sc-amount"
            class="field font-mono text-lg"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={amountText}
            onInput={(e) => setAmountText(e.currentTarget.value)}
          />
          {amount != null && (
            <p class="hint mt-1">
              {n(amount)} {moneyUnit(locale)}
            </p>
          )}
        </div>
        <div>
          <label class="label" for="sc-period">
            {s.period}
          </label>
          <select id="sc-period" class="field" value={paramId} onChange={(e) => setParamId(e.currentTarget.value)}>
            {SALARY_PARAM_SETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label[locale]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label class="label" for="sc-dep">
            {s.dependents}
          </label>
          <input
            id="sc-dep"
            class="field max-w-32"
            type="number"
            inputMode="numeric"
            min={0}
            max={20}
            value={dependents}
            onInput={(e) => setDependents(Math.min(20, Math.max(0, Math.floor(Number(e.currentTarget.value) || 0))))}
          />
        </div>
        <div>
          <label class="label" for="sc-region">
            {s.region}
          </label>
          <select
            id="sc-region"
            class="field"
            value={region}
            onChange={(e) => setRegion(Number(e.currentTarget.value) as Region)}
          >
            {([1, 2, 3, 4] as const).map((v) => (
              <option key={v} value={v}>
                {fmt(s.regionN, { n: ['I', 'II', 'III', 'IV'][v - 1]! })} — {n(params.regionalMinimum[v - 1]!)} {moneyUnit(locale)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset class="space-y-2">
        <legend class="label">{s.insurance}</legend>
        <div class="seg">
          <label>
            <input type="radio" name="sc-ins" checked={insMode === 'same'} onChange={() => setInsMode('same')} />
            {s.insSame}
          </label>
          <label>
            <input type="radio" name="sc-ins" checked={insMode === 'custom'} onChange={() => setInsMode('custom')} />
            {s.insCustom}
          </label>
        </div>
        {insMode === 'custom' && (
          <div>
            <label class="label" for="sc-ins">
              {s.insAmount}
            </label>
            <input
              id="sc-ins"
              class="field font-mono sm:max-w-xs"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={insText}
              onInput={(e) => setInsText(e.currentTarget.value)}
            />
          </div>
        )}
      </fieldset>

      {'error' in outcome && outcome.error && <ErrorMessage messages={outcome.error} />}

      {r && (
        <div class="space-y-5" aria-live="polite">
          {r.insuranceBase > 0 && r.insuranceBase < minWage && (
            <div class="alert-warning" role="note">
              <Icon name="alert" class="mt-0.5 shrink-0" />
              <p>{fmt(s.warnMin, { n: ['I', 'II', 'III', 'IV'][region - 1]!, min: n(minWage) })}</p>
            </div>
          )}

          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">{s.result}</h2>
            <table class="w-full text-sm">
              <thead class="sr-only">
                <tr>
                  <th scope="col">{s.item}</th>
                  <th scope="col">{s.amount}</th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                <Row label={s.rowGross} value={n(r.gross)} strong />
                <Row label={s.rowInsBase} value={`${n(r.siBase)} / ${n(r.uiBase)}`} muted />
                <Row label={fmt(s.rowSi, { r: pct(params.employee.si) })} value={`−${n(r.si)}`} />
                <Row label={fmt(s.rowHi, { r: pct(params.employee.hi) })} value={`−${n(r.hi)}`} />
                <Row label={fmt(s.rowUi, { r: pct(params.employee.ui) })} value={`−${n(r.ui)}`} />
                <Row label={s.rowPre} value={n(r.preTax)} strong />
                <Row label={s.rowPersonal} value={n(r.personalDeduction)} muted />
                <Row label={fmt(s.rowDep, { n: dependents })} value={n(r.dependentDeduction)} muted />
                <Row label={s.rowTaxable} value={n(r.taxable)} />
                <Row label={s.rowTax} value={`−${n(r.tax)}`} />
                <tr class="bg-primary-soft">
                  <th scope="row" class="px-2 py-3 text-left text-base font-semibold">
                    {s.rowNet}
                  </th>
                  <td class="text-primary px-2 py-3 text-right font-mono text-lg font-semibold">{n(r.net)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">{s.brackets}</h2>
            <table class="w-full min-w-[32rem] text-sm">
              <thead>
                <tr class="text-muted text-left">
                  <th scope="col" class="px-2 py-1">{s.bracket}</th>
                  <th scope="col" class="px-2 py-1">{s.range}</th>
                  <th scope="col" class="px-2 py-1 text-right">{s.rate}</th>
                  <th scope="col" class="px-2 py-1 text-right">{s.portion}</th>
                  <th scope="col" class="px-2 py-1 text-right">{s.tax}</th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {r.brackets.map((b) => (
                  <tr key={b.index} class={b.taxable > 0 ? '' : 'text-muted'}>
                    <td class="px-2 py-1">{b.index}</td>
                    <td class="px-2 py-1">
                      {b.from === 0
                        ? fmt(s.upTo, { to: mil(b.to!) })
                        : b.to == null
                          ? fmt(s.over, { from: mil(b.from) })
                          : fmt(s.between, { from: mil(b.from), to: mil(b.to) })}
                    </td>
                    <td class="px-2 py-1 text-right">{pct(b.rate)}</td>
                    <td class="px-2 py-1 text-right font-mono">{n(b.taxable)}</td>
                    <td class="px-2 py-1 text-right font-mono">{n(b.tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">{s.employer}</h2>
            <table class="w-full text-sm">
              <thead class="sr-only">
                <tr>
                  <th scope="col">{s.item}</th>
                  <th scope="col">{s.amount}</th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                <Row label={s.rowGross} value={n(r.gross)} />
                <Row label={fmt(s.eSi, { r: pct(params.employer.si) })} value={n(r.employer.si)} />
                <Row label={fmt(s.eOa, { r: pct(params.employer.oa) })} value={n(r.employer.oa)} />
                <Row label={fmt(s.eHi, { r: pct(params.employer.hi) })} value={n(r.employer.hi)} />
                <Row label={fmt(s.eUi, { r: pct(params.employer.ui) })} value={n(r.employer.ui)} />
                <Row label={s.eTotal} value={n(r.employer.total)} />
                <Row label={s.eCost} value={n(r.employer.cost)} strong />
              </tbody>
            </table>
          </section>
        </div>
      )}

      <section class="card space-y-2 p-4 text-sm">
        <h2 class="text-base font-semibold">{s.params}</h2>
        <p class="font-semibold">
          {params.effectiveTo
            ? fmt(s.fromTo, { d: isoToVi(params.effectiveFrom), e: isoToVi(params.effectiveTo) })
            : fmt(s.from, { d: isoToVi(params.effectiveFrom) })}
        </p>
        <ul class="list-disc space-y-1 pl-5">
          <li>{fmt(s.pDeduct, { p: n(params.personalDeduction), d: n(params.dependentDeduction) })}</li>
          <li>{fmt(s.pBase, { b: n(params.baseSalary), cap: n(params.baseSalary * params.capMultiplier) })}</li>
          <li>
            {fmt(s.pMin, {
              list: params.regionalMinimum.map(n).join(' / '),
              n: ['I', 'II', 'III', 'IV'][region - 1]!,
              cap: n(minWage * params.capMultiplier),
            })}
          </li>
          <li>{s.pRates}</li>
        </ul>
        {!params.verified && (
          <p class="alert-warning">
            <Icon name="alert" class="mt-0.5 shrink-0" />
            {s.unverified}
          </p>
        )}
        <details>
          <summary class="cursor-pointer font-semibold">{s.sources}</summary>
          <ul class="mt-2 list-disc space-y-1 pl-5">
            {params.sources.map((src) => (
              <li key={src.doc}>
                <a href={src.url} target="_blank" rel="noopener noreferrer nofollow">
                  {src.doc}
                </a>
              </li>
            ))}
          </ul>
        </details>
        <p class="hint">{s.assumptions}</p>
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          {s.disclaimer}
        </p>
      </section>
    </div>
  );
}

function Row({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <tr class={muted ? 'text-muted' : ''}>
      <th scope="row" class={`px-2 py-2 text-left ${strong ? 'font-semibold' : 'font-normal'}`}>
        {label}
      </th>
      <td class={`px-2 py-2 text-right font-mono whitespace-nowrap ${strong ? 'font-semibold' : ''}`}>{value}</td>
    </tr>
  );
}
