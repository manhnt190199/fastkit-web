import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import {
  CHI,
  CHI_EN,
  LUNAR_MONTH_NAMES,
  MAX_YEAR,
  MIN_YEAR,
  dayInfo,
  getLeapMonth,
  isValidSolar,
  lunarToSolar,
  monthGrid,
  solarToLunar,
  type LunarDate,
  type SolarDate,
} from '@/lib/vn/lunar';
import { DateField } from '@/ui/DateField';

const T = {
  vi: {
    mode: 'Chiều chuyển đổi',
    s2l: 'Dương → Âm',
    l2s: 'Âm → Dương',
    solarDate: 'Ngày dương lịch',
    today: 'Hôm nay',
    lday: 'Ngày âm',
    lmonth: 'Tháng âm',
    lyear: 'Năm âm',
    leap: 'Tháng nhuận',
    leapInfo: 'Năm {y} nhuận tháng {m}.',
    noLeap: 'Năm {y} không có tháng nhuận.',
    range: `Hỗ trợ từ năm ${MIN_YEAR} đến ${MAX_YEAR}.`,
    errInvalid: 'Ngày không hợp lệ.',
    errRange: `Chỉ hỗ trợ năm ${MIN_YEAR}–${MAX_YEAR}.`,
    errLeap: 'Năm {y} không có tháng {m} nhuận. Hãy bỏ chọn “Tháng nhuận”.',
    errDay: 'Tháng {m} âm lịch năm {y} chỉ có 29 ngày.',
    solar: 'Dương lịch',
    lunar: 'Âm lịch',
    lunarText: 'Ngày {d} tháng {m}{leap} năm {cc}',
    leapMark: ' (nhuận)',
    monthLen: 'Tháng âm này có {n} ngày ({kind}).',
    full: 'tháng đủ',
    short: 'tháng thiếu',
    ccDay: 'Ngày',
    ccMonth: 'Tháng',
    ccYear: 'Năm',
    tiet: 'Tiết khí',
    gio: 'Giờ hoàng đạo',
    weekdays: ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
    wdShort: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
    monthTitle: 'Tháng {m}/{y}',
    prev: 'Tháng trước',
    next: 'Tháng sau',
    pick: 'Chọn ngày {d}/{m}/{y}, âm lịch {ld}/{lm}',
    monthName: (m: number) => `${m} (${LUNAR_MONTH_NAMES[m - 1]})`,
    zodiac: (cc: string) => cc,
  },
  en: {
    mode: 'Direction',
    s2l: 'Solar → Lunar',
    l2s: 'Lunar → Solar',
    solarDate: 'Gregorian date',
    today: 'Today',
    lday: 'Lunar day',
    lmonth: 'Lunar month',
    lyear: 'Lunar year',
    leap: 'Leap month',
    leapInfo: 'Lunar year {y} has a leap month after month {m}.',
    noLeap: 'Lunar year {y} has no leap month.',
    range: `Supports years ${MIN_YEAR} to ${MAX_YEAR}.`,
    errInvalid: 'Invalid date.',
    errRange: `Only years ${MIN_YEAR}–${MAX_YEAR} are supported.`,
    errLeap: 'Lunar year {y} has no leap month {m}. Untick “Leap month”.',
    errDay: 'Lunar month {m} of {y} only has 29 days.',
    solar: 'Gregorian (solar)',
    lunar: 'Vietnamese lunar',
    lunarText: 'Day {d}, month {m}{leap}, year of {cc}',
    leapMark: ' (leap)',
    monthLen: 'This lunar month has {n} days ({kind}).',
    full: 'long month',
    short: 'short month',
    ccDay: 'Day',
    ccMonth: 'Month',
    ccYear: 'Year',
    tiet: 'Solar term',
    gio: 'Auspicious hours',
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    wdShort: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    monthTitle: '{m}/{y}',
    prev: 'Previous month',
    next: 'Next month',
    pick: 'Select {d}/{m}/{y}, lunar {ld}/{lm}',
    monthName: (m: number) => String(m),
    // Tên con giáp tiếng Anh (Việt Nam dùng Mèo thay cho Thỏ).
    zodiac: (cc: string) => `${cc} (${CHI_EN[CHI.indexOf(cc.split(' ')[1] ?? '')] ?? ''})`,
  },
};

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: SolarDate) => `${String(d.year).padStart(4, '0')}-${pad(d.month)}-${pad(d.day)}`;

function todaySolar(): SolarDate {
  const now = new Date();
  return { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() };
}

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [mode, setMode] = useState<'s2l' | 'l2s'>('s2l');
  const [solar, setSolar] = useState<SolarDate>(todaySolar);
  const [lunarIn, setLunarIn] = useState<LunarDate>(() => {
    const t0 = todaySolar();
    return solarToLunar(t0.day, t0.month, t0.year);
  });

  const leapOfYear = useMemo(
    () => (lunarIn.year >= MIN_YEAR && lunarIn.year <= MAX_YEAR ? getLeapMonth(lunarIn.year) : 0),
    [lunarIn.year],
  );

  // Kết quả: ngày dương đang được xem + lỗi (nếu có).
  const result = useMemo((): { date: SolarDate } | { error: string } => {
    if (mode === 's2l') {
      if (!isValidSolar(solar.day, solar.month, solar.year)) return { error: s.errInvalid };
      if (solar.year < MIN_YEAR || solar.year > MAX_YEAR) return { error: s.errRange };
      return { date: solar };
    }
    if (lunarIn.year < MIN_YEAR || lunarIn.year > MAX_YEAR) return { error: s.errRange };
    const r = lunarToSolar(lunarIn);
    if (r.ok) return { date: r.date };
    const vars = { y: lunarIn.year, m: lunarIn.month };
    return {
      error: fmt(
        r.error === 'leapNotExist' ? s.errLeap : r.error === 'dayOutOfRange' ? s.errDay : s.errInvalid,
        vars,
      ),
    };
  }, [mode, solar, lunarIn, s]);

  const info = useMemo(() => ('date' in result ? dayInfo(result.date) : null), [result]);

  // Lịch tháng: theo ngày đang xem, có thể lùi/tiến.
  const [view, setView] = useState({ y: solar.year, m: solar.month });
  useEffect(() => {
    if (info) setView({ y: info.solar.year, m: info.solar.month });
  }, [info?.solar.year, info?.solar.month]);
  const grid = useMemo(
    () => (view.y >= MIN_YEAR && view.y <= MAX_YEAR ? monthGrid(view.y, view.m) : []),
    [view.y, view.m],
  );
  const shiftView = (delta: number) => {
    const idx = view.y * 12 + (view.m - 1) + delta;
    const y = Math.floor(idx / 12);
    if (y < MIN_YEAR || y > MAX_YEAR) return;
    setView({ y, m: (idx % 12) + 1 });
  };
  const today = todaySolar();

  const pickSolar = (d: SolarDate) => {
    setMode('s2l');
    setSolar(d);
  };

  return (
    <div class="space-y-5">
      <div role="group" aria-label={s.mode} class="seg">
        <button type="button" aria-pressed={mode === 's2l'} onClick={() => setMode('s2l')}>
          {s.s2l}
        </button>
        <button
          type="button"
          aria-pressed={mode === 'l2s'}
          onClick={() => {
            // Mang ngày đang xem sang ô nhập âm lịch để người dùng chỉnh tiếp.
            if (info) setLunarIn(info.lunar);
            setMode('l2s');
          }}
        >
          {s.l2s}
        </button>
      </div>

      {mode === 's2l' ? (
        <div class="flex flex-wrap items-end gap-3">
          <div>
            <label class="label" for="lc-solar">
              {s.solarDate}
            </label>
            <DateField
              id="lc-solar"
              class="w-auto"
              locale={locale}
              min={`${MIN_YEAR}-01-01`}
              max={`${MAX_YEAR}-12-31`}
              value={toIso(solar)}
              aria-describedby="lc-range"
              onValue={(v) => {
                const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
                if (m) setSolar({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) });
              }}
            />
          </div>
          <button type="button" class="btn-secondary" onClick={() => setSolar(todaySolar())}>
            <Icon name="calendar" />
            {s.today}
          </button>
        </div>
      ) : (
        <div class="space-y-2">
          <div class="flex flex-wrap items-end gap-3">
            <div>
              <label class="label" for="lc-ld">
                {s.lday}
              </label>
              <select
                id="lc-ld"
                class="field w-auto"
                value={lunarIn.day}
                onChange={(e) => setLunarIn({ ...lunarIn, day: Number(e.currentTarget.value) })}
              >
                {Array.from({ length: 30 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label class="label" for="lc-lm">
                {s.lmonth}
              </label>
              <select
                id="lc-lm"
                class="field w-auto"
                value={lunarIn.month}
                onChange={(e) => setLunarIn({ ...lunarIn, month: Number(e.currentTarget.value) })}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {s.monthName(i + 1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label class="label" for="lc-ly">
                {s.lyear}
              </label>
              <input
                id="lc-ly"
                class="field w-28"
                type="number"
                inputMode="numeric"
                min={MIN_YEAR}
                max={MAX_YEAR}
                value={lunarIn.year}
                aria-describedby="lc-range"
                onInput={(e) => {
                  const y = Number(e.currentTarget.value);
                  if (Number.isInteger(y)) setLunarIn({ ...lunarIn, year: y });
                }}
              />
            </div>
            <label class="check">
              <input
                type="checkbox"
                checked={lunarIn.leap}
                onChange={(e) => setLunarIn({ ...lunarIn, leap: e.currentTarget.checked })}
              />
              <span>{s.leap}</span>
            </label>
          </div>
          {lunarIn.year >= MIN_YEAR && lunarIn.year <= MAX_YEAR && (
            <p class="hint">{fmt(leapOfYear ? s.leapInfo : s.noLeap, { y: lunarIn.year, m: leapOfYear })}</p>
          )}
        </div>
      )}
      <p id="lc-range" class="hint">
        {s.range}
      </p>

      {'error' in result && <ErrorMessage messages={result.error} />}

      {info && (
        <section class="card grid gap-4 p-4 sm:grid-cols-2 sm:p-5" aria-live="polite">
          <div>
            <h2 class="text-muted text-sm font-semibold">{s.solar}</h2>
            <p class="text-xl font-semibold">
              {s.weekdays[info.weekday]}, {pad(info.solar.day)}/{pad(info.solar.month)}/{info.solar.year}
            </p>
          </div>
          <div>
            <h2 class="text-muted text-sm font-semibold">{s.lunar}</h2>
            <p class="text-xl font-semibold">
              {pad(info.lunar.day)}/{pad(info.lunar.month)}
              {info.lunar.leap ? s.leapMark : ''}/{info.lunar.year}
            </p>
            <p>
              {fmt(s.lunarText, {
                d: info.lunar.day,
                m: s.monthName(info.lunar.month),
                leap: info.lunar.leap ? s.leapMark : '',
                cc: s.zodiac(info.canChiYear),
              })}
            </p>
            <p class="hint">
              {fmt(s.monthLen, {
                n: info.lunarMonthDays,
                kind: info.lunarMonthDays === 30 ? s.full : s.short,
              })}
            </p>
          </div>
          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm sm:col-span-2">
            <dt class="text-muted">{s.ccDay}</dt>
            <dd class="font-semibold">{info.canChiDay}</dd>
            <dt class="text-muted">{s.ccMonth}</dt>
            <dd class="font-semibold">{info.canChiMonth}</dd>
            <dt class="text-muted">{s.ccYear}</dt>
            <dd class="font-semibold">{s.zodiac(info.canChiYear)}</dd>
            <dt class="text-muted">{s.tiet}</dt>
            <dd class="font-semibold">{info.tietKhi}</dd>
            <dt class="text-muted">{s.gio}</dt>
            <dd>{info.gioHoangDao.map((g) => `${g.chi} (${g.from}–${g.to}h)`).join(', ')}</dd>
          </dl>
        </section>
      )}

      {grid.length > 0 && (
        <section class="card p-3 sm:p-4" aria-label={fmt(s.monthTitle, { m: view.m, y: view.y })}>
          <div class="mb-2 flex items-center justify-between gap-2">
            <button type="button" class="btn-icon" aria-label={s.prev} onClick={() => shiftView(-1)}>
              <Icon name="chevron" class="rotate-180" />
            </button>
            <h2 class="font-semibold">{fmt(s.monthTitle, { m: view.m, y: view.y })}</h2>
            <button type="button" class="btn-icon" aria-label={s.next} onClick={() => shiftView(1)}>
              <Icon name="chevron" />
            </button>
          </div>
          <div class="grid grid-cols-7 gap-1 text-center">
            {s.wdShort.map((w) => (
              <div key={w} class="text-muted py-1 text-xs font-semibold" aria-hidden="true">
                {w}
              </div>
            ))}
            {grid.map((c, i) => {
              if (!c) return <div key={`e${i}`} />;
              const selected =
                info && info.solar.year === view.y && info.solar.month === view.m && info.solar.day === c.day;
              const isToday = today.year === view.y && today.month === view.m && today.day === c.day;
              const firstOfLunar = c.lunar.day === 1;
              return (
                <button
                  key={c.day}
                  type="button"
                  aria-pressed={!!selected}
                  aria-label={fmt(s.pick, {
                    d: c.day,
                    m: view.m,
                    y: view.y,
                    ld: c.lunar.day,
                    lm: c.lunar.month,
                  })}
                  class={`flex min-h-11 flex-col items-center justify-center rounded-lg leading-tight ${
                    selected ? 'bg-primary text-on-primary' : 'hover:bg-surface-2'
                  } ${isToday && !selected ? 'border-primary border-2' : ''}`}
                  onClick={() => pickSolar({ day: c.day, month: view.m, year: view.y })}
                >
                  <span class="font-semibold">{c.day}</span>
                  <span
                    class={`text-xs ${selected ? '' : firstOfLunar ? 'text-accent-ink font-semibold' : 'text-muted'}`}
                  >
                    {firstOfLunar ? `${c.lunar.day}/${c.lunar.month}${c.lunar.leap ? 'N' : ''}` : c.lunar.day}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
