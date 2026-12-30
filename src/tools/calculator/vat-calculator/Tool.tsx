import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { fmt } from '@/i18n';
import { fmtMoney, fmtNum, parseNum } from '@/lib/calc-kit/number';
import { useStored } from '@/lib/calc-kit/storage';
import { NumberField, Note, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { numberToVietnameseWords } from '@/lib/vn/number-to-words';
import { addVat, isValidRate, removeVat, VAT_RATES } from './logic';

const T = {
  vi: {
    mode: 'Chiều tính',
    fwd: 'Giá chưa thuế → Tổng tiền',
    rev: 'Tổng tiền (đã gồm VAT) → Giá chưa thuế',
    base: 'Giá chưa thuế GTGT',
    total: 'Tổng tiền thanh toán (đã gồm VAT)',
    rate: 'Thuế suất',
    custom: 'Khác',
    customRate: 'Thuế suất khác (%)',
    errRate: 'Thuế suất phải từ 0 đến 100%.',
    result: 'Kết quả',
    rowBase: 'Giá chưa thuế',
    rowVat: 'Tiền thuế GTGT ({r})',
    rowTotal: 'Tổng tiền thanh toán',
    words: 'Số tiền bằng chữ',
    copyWords: 'Sao chép chữ',
    copyTotal: 'Sao chép số',
    compare: 'So sánh các mức thuế suất',
    colRate: 'Thuế suất',
    colBase: 'Giá chưa thuế',
    colVat: 'Tiền thuế',
    colTotal: 'Tổng tiền',
    fill: 'Nhập số tiền để xem kết quả.',
    note8:
      'Mức 8% là thuế suất 10% được giảm 2% theo chính sách giảm thuế GTGT của Nhà nước trong từng giai đoạn và không áp dụng cho mọi hàng hoá, dịch vụ. Hãy kiểm tra văn bản đang có hiệu lực cho mặt hàng của bạn.',
    rounding: 'Tiền được làm tròn tới đồng. Khi tính ngược, tiền thuế = tổng − giá chưa thuế nên hai số luôn cộng lại đúng tổng.',
    disclaimer: 'Kết quả chỉ mang tính tham khảo, không thay thế tư vấn thuế.',
  },
  en: {
    mode: 'Direction',
    fwd: 'Net price → Total',
    rev: 'Total (incl. VAT) → Net price',
    base: 'Price before VAT',
    total: 'Total including VAT',
    rate: 'VAT rate',
    custom: 'Other',
    customRate: 'Other rate (%)',
    errRate: 'The rate must be between 0 and 100%.',
    result: 'Result',
    rowBase: 'Price before VAT',
    rowVat: 'VAT ({r})',
    rowTotal: 'Total',
    words: 'Amount in Vietnamese words',
    copyWords: 'Copy words',
    copyTotal: 'Copy amount',
    compare: 'Compare VAT rates',
    colRate: 'Rate',
    colBase: 'Before VAT',
    colVat: 'VAT',
    colTotal: 'Total',
    fill: 'Enter an amount to see the result.',
    note8:
      'In Vietnam, 8% is the standard 10% rate reduced by 2 points under temporary government VAT-cut policies; it does not apply to every product or service. Check the rules in force for your goods.',
    rounding: 'Amounts are rounded to the nearest unit. In reverse mode, VAT = total − net price, so the two always add up to the total.',
    disclaimer: 'For reference only — not tax advice.',
  },
} as const;

const INIT = { mode: 'fwd', amount: '1.000.000', rate: '8', custom: '' };

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [v, setV] = useStored('vat-calculator:v', INIT);
  const set = (k: keyof typeof INIT) => (x: string) => setV((p) => ({ ...p, [k]: x }));
  const mode = v.mode === 'rev' ? 'rev' : 'fwd';
  const isCustom = v.rate === 'custom';
  const rate = isCustom ? parseNum(v.custom, locale) : Number(v.rate);
  const rateOk = rate != null && isValidRate(rate);
  const amount = parseNum(v.amount, locale);
  const calc = (r: number) => (amount == null ? null : mode === 'fwd' ? addVat(amount, r) : removeVat(amount, r));
  const res = rateOk ? calc(rate) : null;
  const money = (x: number) => fmtMoney(x, locale);
  const words = res && res.total >= 0 ? numberToVietnameseWords(BigInt(res.total), { suffix: 'đồng' }) : '';
  const rateLabel = (r: number) => `${fmtNum(r, locale, 2)}%`;

  return (
    <div class="space-y-5">
      <Seg
        label={s.mode}
        value={mode}
        onChange={set('mode')}
        options={[
          { value: 'fwd', label: s.fwd },
          { value: 'rev', label: s.rev },
        ]}
      />
      <div class="grid gap-4 sm:grid-cols-2">
        <NumberField
          id="vat-amount"
          label={mode === 'fwd' ? s.base : s.total}
          suffix={locale === 'vi' ? 'đ' : ''}
          locale={locale}
          value={v.amount}
          onValue={set('amount')}
          inputClass="text-lg"
        />
        <div class="space-y-2">
          <span class="label" id="vat-rate-label">
            {s.rate}
          </span>
          <Seg
            label={s.rate}
            value={v.rate}
            onChange={set('rate')}
            options={[
              ...VAT_RATES.map((r) => ({ value: String(r), label: `${r}%` })),
              { value: 'custom', label: s.custom },
            ]}
          />
          {isCustom && (
            <NumberField
              id="vat-custom"
              label={s.customRate}
              suffix="%"
              locale={locale}
              value={v.custom}
              onValue={set('custom')}
              error={v.custom.trim() && rate != null && !rateOk ? s.errRate : null}
            />
          )}
        </div>
      </div>

      {res ? (
        <>
          <ResultTable title={s.result}>
            <ResultRow label={s.rowBase} value={money(res.base)} strong={mode === 'rev'} />
            <ResultRow label={fmt(s.rowVat, { r: rateLabel(res.rate) })} value={money(res.vat)} />
            <ResultRow label={s.rowTotal} value={money(res.total)} highlight />
          </ResultTable>
          {words && (
            <section class="card space-y-2 p-4">
              <h2 class="text-base font-semibold">{s.words}</h2>
              <p class="text-lg italic">{words}</p>
              <div class="flex flex-wrap gap-2">
                <CopyButton text={words} locale={locale} class="btn-secondary btn-sm" label={s.copyWords} />
                <CopyButton text={String(res.total)} locale={locale} class="btn-ghost btn-sm" label={s.copyTotal} />
              </div>
            </section>
          )}
          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-base font-semibold">{s.compare}</h2>
            <table class="w-full min-w-[28rem] text-sm">
              <thead>
                <tr class="text-muted text-left">
                  <th scope="col" class="px-2 py-1">{s.colRate}</th>
                  <th scope="col" class="px-2 py-1 text-right">{s.colBase}</th>
                  <th scope="col" class="px-2 py-1 text-right">{s.colVat}</th>
                  <th scope="col" class="px-2 py-1 text-right">{s.colTotal}</th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {VAT_RATES.map((r) => {
                  const x = calc(r);
                  return (
                    x && (
                      <tr key={r} class={r === res.rate ? 'bg-primary-soft font-semibold' : ''}>
                        <th scope="row" class="px-2 py-1 text-left">{`${r}%`}</th>
                        <td class="px-2 py-1 text-right font-mono">{fmtNum(x.base, locale, 0)}</td>
                        <td class="px-2 py-1 text-right font-mono">{fmtNum(x.vat, locale, 0)}</td>
                        <td class="px-2 py-1 text-right font-mono">{fmtNum(x.total, locale, 0)}</td>
                      </tr>
                    )
                  );
                })}
              </tbody>
            </table>
          </section>
        </>
      ) : (
        <p class="hint">{s.fill}</p>
      )}

      <Note>
        <p>{s.note8}</p>
        <p class="mt-1">{s.rounding}</p>
        <p class="mt-1">{s.disclaimer}</p>
      </Note>
    </div>
  );
}
