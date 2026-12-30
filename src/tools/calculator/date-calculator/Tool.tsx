import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { fmt } from '@/i18n';
import { fmtNum, parseNum } from '@/lib/calc-kit/number';
import { addDays, fmtDateLong, parseIso, toIso, today } from '@/lib/calc-kit/date';
import { BigStat, Note, NumberField, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { addToDate, between, type AddUnit } from './logic';
import { DateField } from '@/ui/DateField';

const UNITS: AddUnit[] = ['days', 'weeks', 'months', 'years', 'workdays'];

const T = {
  vi: {
    mode: 'Chế độ',
    between: 'Khoảng cách 2 ngày',
    add: 'Cộng / trừ ngày',
    start: 'Ngày bắt đầu',
    end: 'Ngày kết thúc',
    base: 'Từ ngày',
    todayBtn: 'Hôm nay',
    inclusive: 'Tính cả ngày bắt đầu (đếm cả hai đầu)',
    saturday: 'Thứ Bảy là ngày làm việc',
    holidays: 'Trừ ngày lễ cố định (1/1, 30/4, 1/5, 2/9, Giỗ Tổ 10/3 âm lịch)',
    op: 'Phép tính',
    plus: 'Cộng (+)',
    minus: 'Trừ (−)',
    amount: 'Số lượng',
    unit: 'Đơn vị',
    units: { days: 'ngày', weeks: 'tuần', months: 'tháng', years: 'năm', workdays: 'ngày làm việc' },
    errDate: 'Hãy chọn ngày hợp lệ.',
    errAmount: 'Hãy nhập số nguyên (tối đa 100.000 ngày làm việc).',
    errRange: 'Kết quả nằm ngoài phạm vi năm 1–9999.',
    daysBetween: 'Số ngày',
    daysValue: '{n} ngày',
    reversed: 'Ngày kết thúc trước ngày bắt đầu — kết quả tính theo chiều ngược lại.',
    details: 'Chi tiết',
    item: 'Mục',
    value: 'Giá trị',
    weeks: 'Quy ra tuần',
    weeksValue: '{w} tuần {d} ngày',
    ymd: 'Quy ra năm, tháng, ngày',
    ymdValue: '{y} năm {m} tháng {d} ngày',
    working: 'Ngày làm việc',
    off: 'Ngày nghỉ (cuối tuần, lễ)',
    from: 'Từ',
    to: 'Đến',
    result: 'Kết quả',
    clamped: 'Tháng đích không có ngày này nên lấy ngày cuối tháng (VD 31/01 + 1 tháng = 28/02 hoặc 29/02).',
    list: 'Cùng số lượng với các đơn vị khác',
    holidayNote:
      'Tết Nguyên đán, ngày nghỉ liền kề Quốc khánh, ngày nghỉ bù và hoán đổi do Chính phủ công bố từng năm nên KHÔNG được trừ tự động — hãy tự trừ thêm nếu cần.',
    workNote: 'Khi không tính ngày bắt đầu, ngày làm việc được đếm từ ngày hôm sau đến hết ngày kết thúc.',
  },
  en: {
    mode: 'Mode',
    between: 'Days between dates',
    add: 'Add / subtract',
    start: 'Start date',
    end: 'End date',
    base: 'Start from',
    todayBtn: 'Today',
    inclusive: 'Include the start date (count both ends)',
    saturday: 'Saturday is a working day',
    holidays: 'Skip fixed Vietnamese public holidays (1 Jan, 30 Apr, 1 May, 2 Sep, Hung Kings day)',
    op: 'Operation',
    plus: 'Add (+)',
    minus: 'Subtract (−)',
    amount: 'Amount',
    unit: 'Unit',
    units: { days: 'days', weeks: 'weeks', months: 'months', years: 'years', workdays: 'working days' },
    errDate: 'Please pick a valid date.',
    errAmount: 'Please enter a whole number (up to 100,000 working days).',
    errRange: 'The result is outside years 1–9999.',
    daysBetween: 'Days',
    daysValue: '{n} days',
    reversed: 'The end date is before the start date — counted in reverse.',
    details: 'Details',
    item: 'Item',
    value: 'Value',
    weeks: 'In weeks',
    weeksValue: '{w} weeks {d} days',
    ymd: 'In years, months, days',
    ymdValue: '{y} years {m} months {d} days',
    working: 'Working days',
    off: 'Days off (weekends, holidays)',
    from: 'From',
    to: 'To',
    result: 'Result',
    clamped:
      'The target month has no such day, so the last day of the month is used (e.g. 31 Jan + 1 month = 28/29 Feb).',
    list: 'Same amount in other units',
    holidayNote:
      'Lunar New Year (Tết), the extra National Day holiday and substitute days off are announced each year and are NOT skipped automatically.',
    workNote:
      'When the start date is not included, working days are counted from the next day through the end date.',
  },
} as const;

interface Opts {
  mode: 'between' | 'add';
  inclusive: boolean;
  saturday: boolean;
  holidays: boolean;
  op: 'plus' | 'minus';
  unit: AddUnit;
}
const DEFAULTS: Opts = {
  mode: 'between',
  inclusive: false,
  saturday: false,
  holidays: false,
  op: 'plus',
  unit: 'days',
};

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const n = (x: number) => fmtNum(x, locale, 0);
  const [opts, setOpts] = useStored<Opts>('date-calculator:opts', DEFAULTS, (raw, init) => {
    const v = { ...init, ...(raw as Partial<Opts>) };
    return {
      mode: v.mode === 'add' ? 'add' : 'between',
      inclusive: v.inclusive === true,
      saturday: v.saturday === true,
      holidays: v.holidays === true,
      op: v.op === 'minus' ? 'minus' : 'plus',
      unit: UNITS.includes(v.unit) ? v.unit : 'days',
    };
  });
  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => setOpts((o) => ({ ...o, [k]: v }));
  const [startText, setStartText] = useState(() => toIso(today()));
  const [endText, setEndText] = useState(() => toIso(addDays(today(), 30)));
  const [amountText, setAmountText] = useState('30');

  const start = parseIso(startText);
  const end = parseIso(endText);
  const work = { saturday: opts.saturday, holidays: opts.holidays };

  const betweenRes = useMemo(
    () => (opts.mode === 'between' && start && end ? between(start, end, opts.inclusive, work) : null),
    [opts, startText, endText],
  );

  const amountRaw = parseNum(amountText, locale);
  const amount =
    amountRaw != null && Number.isInteger(amountRaw) ? (opts.op === 'minus' ? -amountRaw : amountRaw) : null;
  const addRes =
    opts.mode === 'add' && start && amount != null ? addToDate(start, amount, opts.unit, work) : null;

  const errors: string[] = [];
  if (!start || (opts.mode === 'between' && !end)) errors.push(s.errDate);
  if (opts.mode === 'add' && start) {
    if (amountText.trim() && amountRaw != null && amount == null) errors.push(s.errAmount);
    else if (amount != null && !addRes)
      errors.push(opts.unit === 'workdays' && Math.abs(amount) > 100_000 ? s.errAmount : s.errRange);
  }

  const dateInput = (id: string, label: string, value: string, onValue: (v: string) => void) => (
    <div>
      <label class="label" for={id}>
        {label}
      </label>
      <div class="flex gap-2">
        <DateField id={id} value={value} onValue={onValue} />
        <button type="button" class="btn-secondary shrink-0" onClick={() => onValue(toIso(today()))}>
          {s.todayBtn}
        </button>
      </div>
    </div>
  );

  const workOptions = (
    <div class="flex flex-col">
      <label class="check">
        <input
          type="checkbox"
          checked={opts.saturday}
          onChange={(e) => set('saturday', e.currentTarget.checked)}
        />
        {s.saturday}
      </label>
      <label class="check">
        <input
          type="checkbox"
          checked={opts.holidays}
          onChange={(e) => set('holidays', e.currentTarget.checked)}
        />
        {s.holidays}
      </label>
    </div>
  );

  return (
    <div class="space-y-5">
      <Seg
        label={s.mode}
        value={opts.mode}
        onChange={(v) => set('mode', v)}
        options={[
          { value: 'between', label: s.between },
          { value: 'add', label: s.add },
        ]}
      />

      {opts.mode === 'between' ? (
        <div class="space-y-3">
          <div class="grid gap-4 sm:grid-cols-2">
            {dateInput('dc-start', s.start, startText, setStartText)}
            {dateInput('dc-end', s.end, endText, setEndText)}
          </div>
          <label class="check">
            <input
              type="checkbox"
              checked={opts.inclusive}
              onChange={(e) => set('inclusive', e.currentTarget.checked)}
            />
            {s.inclusive}
          </label>
          {workOptions}
        </div>
      ) : (
        <div class="space-y-3">
          <div class="grid gap-4 sm:grid-cols-2">
            {dateInput('dc-base', s.base, startText, setStartText)}
            <div>
              <span class="label">{s.op}</span>
              <Seg
                label={s.op}
                value={opts.op}
                onChange={(v) => set('op', v)}
                options={[
                  { value: 'plus', label: s.plus },
                  { value: 'minus', label: s.minus },
                ]}
              />
            </div>
            <NumberField
              id="dc-amount"
              label={s.amount}
              value={amountText}
              onValue={setAmountText}
              locale={locale}
              integer
            />
            <div>
              <label class="label" for="dc-unit">
                {s.unit}
              </label>
              <select
                id="dc-unit"
                class="field"
                value={opts.unit}
                onChange={(e) => set('unit', e.currentTarget.value as AddUnit)}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {s.units[u]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {opts.unit === 'workdays' && workOptions}
        </div>
      )}

      <ErrorMessage messages={errors} />

      {betweenRes && start && end && (
        <div class="space-y-4" aria-live="polite">
          <BigStat label={s.daysBetween} value={fmt(s.daysValue, { n: n(betweenRes.days) })} />
          {betweenRes.reversed && <Note kind="warning">{s.reversed}</Note>}
          <ResultTable title={s.details} colLabels={[s.item, s.value]}>
            <ResultRow label={s.from} value={fmtDateLong(start, locale)} muted />
            <ResultRow label={s.to} value={fmtDateLong(end, locale)} muted />
            <ResultRow
              label={s.weeks}
              value={fmt(s.weeksValue, { w: n(betweenRes.weeks), d: betweenRes.weekRemainder })}
            />
            <ResultRow
              label={s.ymd}
              value={fmt(s.ymdValue, { y: betweenRes.years, m: betweenRes.months, d: betweenRes.remDays })}
            />
            <ResultRow label={s.working} value={n(betweenRes.workingDays)} strong />
            <ResultRow label={s.off} value={n(betweenRes.offDays)} />
          </ResultTable>
          <p class="hint">{s.workNote}</p>
          {opts.holidays && <Note>{s.holidayNote}</Note>}
        </div>
      )}

      {addRes && start && amount != null && (
        <div class="space-y-4" aria-live="polite">
          <BigStat
            label={s.result}
            value={fmtDateLong(addRes.date, locale)}
            sub={`${fmtDateLong(start, locale)} ${amount < 0 ? '−' : '+'} ${n(Math.abs(amount))} ${s.units[opts.unit]}`}
          />
          {addRes.clamped && <Note>{s.clamped}</Note>}
          <ResultTable title={s.list} colLabels={[s.item, s.value]}>
            {UNITS.map((u) => {
              const r = addToDate(start, amount, u, work);
              return (
                <ResultRow
                  key={u}
                  label={`${amount < 0 ? '−' : '+'} ${n(Math.abs(amount))} ${s.units[u]}`}
                  value={r ? fmtDateLong(r.date, locale) : '—'}
                  strong={u === opts.unit}
                />
              );
            })}
          </ResultTable>
          {opts.unit === 'workdays' && opts.holidays && <Note>{s.holidayNote}</Note>}
        </div>
      )}
    </div>
  );
}
