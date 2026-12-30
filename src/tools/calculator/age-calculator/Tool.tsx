import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { fmt } from '@/i18n';
import { fmtNum } from '@/lib/calc-kit/number';
import { fmtDate, fmtDateLong, parseIso, toIso, today, weekdayName } from '@/lib/calc-kit/date';
import { BigStat, Note, ResultRow, ResultTable } from '@/lib/calc-kit/ui';
import { CHI_EN, LUNAR_MONTH_NAMES } from '@/lib/vn/lunar';
import { CHI, computeAge } from './logic';
import { DateField } from '@/ui/DateField';

const ANIMAL_VI = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn'];

const T = {
  vi: {
    birth: 'Ngày sinh (dương lịch)',
    asOf: 'Tính đến ngày',
    todayBtn: 'Hôm nay',
    fill: 'Chọn ngày sinh để xem kết quả.',
    errFuture: 'Ngày sinh phải trước hoặc trùng với ngày tính tuổi.',
    errDate: 'Ngày không hợp lệ.',
    age: 'Tuổi chính xác',
    ageValue: '{y} tuổi {m} tháng {d} ngày',
    details: 'Chi tiết',
    item: 'Mục',
    value: 'Giá trị',
    totalDays: 'Tổng số ngày đã sống',
    totalWeeks: 'Tổng số tuần',
    weeksValue: '{w} tuần {d} ngày',
    totalMonths: 'Tổng số tháng tròn',
    bornOn: 'Sinh vào',
    next: 'Sinh nhật kế tiếp',
    countdown: 'Còn lại',
    countdownValue: '{n} ngày (tròn {t} tuổi)',
    birthdayToday: 'Hôm nay là sinh nhật lần thứ {t}!',
    lunarTitle: 'Theo âm lịch',
    lunarBirth: 'Ngày sinh âm lịch',
    lunarDate: '{d} tháng {m}{leap} năm {cc}',
    leap: ' (nhuận)',
    canChi: 'Năm can chi (con giáp)',
    nominal: 'Tuổi mụ (tuổi âm)',
    nominalValue: '{n} tuổi',
    lunarNote:
      'Năm can chi và tuổi mụ đổi vào ngày Tết Nguyên đán, không phải 01/01. Người sinh trước Tết thuộc năm âm lịch trước. Tuổi mụ = năm âm lịch hiện tại − năm âm lịch sinh + 1.',
    lunarRange: 'Phần âm lịch chỉ tính cho các năm 1900–2199.',
    leapNote: 'Sinh ngày 29/02: năm không nhuận công cụ coi sinh nhật là 28/02 (ngày cuối tháng 2).',
  },
  en: {
    birth: 'Date of birth',
    asOf: 'Age on',
    todayBtn: 'Today',
    fill: 'Pick a date of birth to see the result.',
    errFuture: 'The date of birth must be on or before the “age on” date.',
    errDate: 'Invalid date.',
    age: 'Exact age',
    ageValue: '{y} years {m} months {d} days',
    details: 'Details',
    item: 'Item',
    value: 'Value',
    totalDays: 'Total days lived',
    totalWeeks: 'Total weeks',
    weeksValue: '{w} weeks {d} days',
    totalMonths: 'Total full months',
    bornOn: 'Born on a',
    next: 'Next birthday',
    countdown: 'Days to go',
    countdownValue: '{n} days (turning {t})',
    birthdayToday: 'Today is birthday number {t}!',
    lunarTitle: 'Vietnamese lunar calendar',
    lunarBirth: 'Lunar date of birth',
    lunarDate: 'Day {d}, month {m}{leap}, {cc} year',
    leap: ' (leap)',
    canChi: 'Zodiac year',
    nominal: 'Nominal age (tuổi mụ)',
    nominalValue: '{n}',
    lunarNote:
      'The zodiac year and the traditional Vietnamese “nominal age” change at Lunar New Year (Tết), not on 1 January. Nominal age = current lunar year − lunar birth year + 1.',
    lunarRange: 'Lunar details are available for 1900–2199 only.',
    leapNote:
      'Born on 29 February: in non-leap years the birthday is taken as 28 February (the last day of February).',
  },
} as const;

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const n = (x: number) => fmtNum(x, locale, 0);
  const [birthText, setBirthText] = useState('');
  const [asOfText, setAsOfText] = useState(() => toIso(today()));

  const birth = parseIso(birthText);
  const asOf = parseIso(asOfText);
  const outcome = useMemo(() => (birth && asOf ? computeAge(birth, asOf) : null), [birthText, asOfText]);

  const error =
    (birthText && !birth) || (asOfText && !asOf) ? s.errDate : outcome && !outcome.ok ? s.errFuture : null;
  const r = outcome?.ok ? outcome.r : null;
  const animal = (i: number) => (locale === 'vi' ? `${ANIMAL_VI[i]}` : `${CHI_EN[i]}`);

  return (
    <div class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="ag-birth">
            {s.birth}
          </label>
          <DateField id="ag-birth" locale={locale} value={birthText} onValue={setBirthText} />
        </div>
        <div>
          <label class="label" for="ag-asof">
            {s.asOf}
          </label>
          <div class="flex gap-2">
            <DateField id="ag-asof" locale={locale} value={asOfText} onValue={setAsOfText} />
            <button type="button" class="btn-secondary shrink-0" onClick={() => setAsOfText(toIso(today()))}>
              {s.todayBtn}
            </button>
          </div>
        </div>
      </div>

      <ErrorMessage messages={error} />
      {!birthText && <p class="hint">{s.fill}</p>}

      {r && birth && asOf && (
        <div class="space-y-5" aria-live="polite">
          {r.isBirthday && <Note>{fmt(s.birthdayToday, { t: r.turning })}</Note>}
          <div class="grid gap-3 sm:grid-cols-2">
            <BigStat label={s.age} value={fmt(s.ageValue, { y: r.years, m: r.months, d: r.days })} />
            {r.lunar && (
              <BigStat
                label={s.nominal}
                value={fmt(s.nominalValue, { n: r.lunar.nominalAge })}
                sub={`${r.lunar.canChi} · ${animal(r.lunar.zodiac)}`}
              />
            )}
          </div>

          <ResultTable title={s.details} colLabels={[s.item, s.value]}>
            <ResultRow label={s.totalDays} value={n(r.totalDays)} />
            <ResultRow
              label={s.totalWeeks}
              value={fmt(s.weeksValue, { w: n(r.totalWeeks), d: r.weekRemainderDays })}
            />
            <ResultRow label={s.totalMonths} value={n(r.totalMonths)} />
            <ResultRow label={s.bornOn} value={weekdayName(r.bornWeekday, locale)} />
            <ResultRow label={s.next} value={fmtDateLong(r.nextBirthday, locale)} />
            <ResultRow
              label={s.countdown}
              value={fmt(s.countdownValue, { n: n(r.daysToNext), t: r.turning })}
              strong
            />
          </ResultTable>

          {r.lunar ? (
            <ResultTable title={s.lunarTitle} colLabels={[s.item, s.value]}>
              <ResultRow
                label={s.lunarBirth}
                value={fmt(s.lunarDate, {
                  d: r.lunar.birth.day,
                  m: locale === 'vi' ? LUNAR_MONTH_NAMES[r.lunar.birth.month - 1]! : r.lunar.birth.month,
                  leap: r.lunar.birth.leap ? s.leap : '',
                  cc: r.lunar.canChi,
                })}
              />
              <ResultRow
                label={s.canChi}
                value={`${r.lunar.canChi} (${locale === 'vi' ? `${CHI[r.lunar.zodiac]} – ${animal(r.lunar.zodiac)}` : animal(r.lunar.zodiac)})`}
              />
              <ResultRow label={s.nominal} value={fmt(s.nominalValue, { n: r.lunar.nominalAge })} strong />
            </ResultTable>
          ) : (
            <p class="hint">{s.lunarRange}</p>
          )}

          {r.leapShift && <Note>{s.leapNote}</Note>}
          {r.lunar && <Note>{s.lunarNote}</Note>}
          <p class="hint">
            {fmtDate(birth, locale)} → {fmtDate(asOf, locale)}
          </p>
        </div>
      )}
    </div>
  );
}
