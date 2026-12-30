import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import {
  LUNAR_MONTH_NAMES,
  MAX_YEAR,
  MIN_YEAR,
  isValidSolar,
  monthGrid,
  type SolarDate,
} from '@/lib/vn/lunar';
import {
  KY_NAME,
  KY_NOTE,
  XIU_NOTE_BAD,
  XIU_NOTE_GOOD,
  ageConflict,
  analyzeDay,
  formatGio,
  isHoangDao,
} from '@/lib/fengshui/days';
import {
  BirthYearField,
  DISCLAIMER,
  ThanBadge,
  VerdictBadge,
  WEEKDAYS,
  conflictText,
  fmtSolar,
  parseBirthYear,
  parseIso,
  toIso,
  todaySolar,
} from './ui';
import { DateField } from '@/ui/DateField';

const WD_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export default function Tool(_props: ToolProps) {
  const [solar, setSolar] = useState<SolarDate>(todaySolar);
  const [birth, setBirth] = useState('');

  const error = !isValidSolar(solar.day, solar.month, solar.year)
    ? 'Ngày không hợp lệ.'
    : solar.year < MIN_YEAR || solar.year > MAX_YEAR
      ? `Chỉ hỗ trợ năm ${MIN_YEAR}–${MAX_YEAR}.`
      : '';

  const a = useMemo(() => (error ? null : analyzeDay(solar)), [solar, error]);
  const birthYear = parseBirthYear(birth);
  const conflict = a && birthYear != null ? ageConflict(birthYear, a.dayCan, a.dayChi) : null;

  // Lịch tháng theo ngày đang xem, có thể lùi/tiến.
  const [view, setView] = useState({ y: solar.year, m: solar.month });
  useEffect(() => {
    if (a) setView({ y: a.info.solar.year, m: a.info.solar.month });
  }, [a?.info.solar.year, a?.info.solar.month]);
  const grid = useMemo(() => {
    if (view.y < MIN_YEAR || view.y > MAX_YEAR) return [];
    return monthGrid(view.y, view.m).map((c) =>
      c ? { ...c, good: isHoangDao({ day: c.day, month: view.m, year: view.y }, c.lunar.month) } : null,
    );
  }, [view.y, view.m]);
  const shiftView = (delta: number) => {
    const idx = view.y * 12 + (view.m - 1) + delta;
    const y = Math.floor(idx / 12);
    if (y < MIN_YEAR || y > MAX_YEAR) return;
    setView({ y, m: (idx % 12) + 1 });
  };
  const today = todaySolar();

  return (
    <div class="space-y-5">
      <div class="flex flex-wrap items-start gap-3">
        <div>
          <label class="label" for="gd-date">
            Ngày dương lịch
          </label>
          <div class="flex flex-wrap gap-2">
            <DateField
              id="gd-date"
              class="w-auto"
              min={`${MIN_YEAR}-01-01`}
              max={`${MAX_YEAR}-12-31`}
              value={toIso(solar)}
              onValue={(v) => {
                const d = parseIso(v);
                if (d) setSolar(d);
              }}
            />
            <button type="button" class="btn-secondary" onClick={() => setSolar(todaySolar())}>
              <Icon name="calendar" />
              Hôm nay
            </button>
          </div>
          <p class="hint mt-1">
            Hỗ trợ năm {MIN_YEAR}–{MAX_YEAR}, giờ Việt Nam.
          </p>
        </div>
        <BirthYearField id="gd-birth" label="Năm sinh của bạn (tuỳ chọn)" value={birth} onInput={setBirth} />
      </div>

      {error && <ErrorMessage messages={error} />}

      <div aria-live="polite">
        {a && (
          <section class="card space-y-4 p-4 sm:p-5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="text-xl font-semibold">
                  {WEEKDAYS[a.info.weekday]}, {fmtSolar(a.info.solar)}
                </h2>
                <p>
                  Âm lịch: ngày {a.info.lunar.day} tháng {a.info.lunar.month} (
                  {LUNAR_MONTH_NAMES[a.info.lunar.month - 1]}){a.info.lunar.leap ? ' nhuận' : ''} năm{' '}
                  {a.info.canChiYear}
                </p>
              </div>
              <div class="flex flex-wrap gap-2">
                <ThanBadge good={a.than.good} name={a.than.name} />
                <VerdictBadge verdict={a.verdict} prefix="Đánh giá: " />
              </div>
            </div>

            <dl class="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
              <dt class="text-muted">Can chi</dt>
              <dd>
                Ngày <strong>{a.info.canChiDay}</strong>, tháng <strong>{a.info.canChiMonth}</strong>, năm{' '}
                <strong>{a.info.canChiYear}</strong>
              </dd>
              <dt class="text-muted">Tiết khí</dt>
              <dd class="font-semibold">{a.info.tietKhi}</dd>
              <dt class="text-muted">Thần trực nhật</dt>
              <dd>
                <strong>{a.than.name}</strong> — ngày {a.than.good ? 'hoàng đạo (tốt)' : 'hắc đạo (xấu)'}
              </dd>
              <dt class="text-muted">Trực</dt>
              <dd>
                <strong>{a.truc.name}</strong>: {a.truc.note}
              </dd>
              <dt class="text-muted">Sao (Nhị thập bát tú)</dt>
              <dd>
                <strong>
                  {a.xiu.name} ({a.xiu.good ? 'tốt' : 'xấu'})
                </strong>
                : {a.xiu.good ? XIU_NOTE_GOOD : XIU_NOTE_BAD}
              </dd>
              <dt class="text-muted">Hướng xuất hành</dt>
              <dd>
                Hỷ thần: <strong>{a.hyThan}</strong> · Tài thần: <strong>{a.taiThan}</strong>
              </dd>
              <dt class="text-muted">Giờ hoàng đạo</dt>
              <dd>{formatGio(a.gioHoangDao)}</dd>
              <dt class="text-muted">Giờ hắc đạo</dt>
              <dd>{formatGio(a.gioHacDao)}</dd>
              <dt class="text-muted">Tuổi xung ngày</dt>
              <dd>{a.tuoiXung.map((x) => x.name).join(', ')}</dd>
            </dl>

            {a.ky.length > 0 && (
              <div class="alert-warning">
                <Icon name="alert" class="mt-0.5 shrink-0" />
                <ul class="space-y-1">
                  {a.ky.map((k) => (
                    <li key={k}>
                      <strong>{KY_NAME[k]}</strong>: {KY_NOTE[k]}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {birthYear != null && conflict && (
              <p
                class={
                  conflict === 'none'
                    ? 'alert-success'
                    : conflict === 'xungKhac'
                      ? 'alert-error'
                      : 'alert-warning'
                }
              >
                {conflictText(birthYear, conflict, a.info.canChiDay)}
              </p>
            )}

            <div>
              <h3 class="mb-2 font-semibold">Bảng điểm</h3>
              <table class="w-full text-left text-sm">
                <thead>
                  <tr class="border-line border-b">
                    <th scope="col" class="py-1.5 pr-3 font-semibold">
                      Yếu tố
                    </th>
                    <th scope="col" class="py-1.5 text-right font-semibold">
                      Điểm
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {a.score.map((s) => (
                    <tr key={s.label} class="border-line border-b">
                      <td class="py-1.5 pr-3">{s.label}</td>
                      <td
                        class={`py-1.5 text-right font-mono ${s.points > 0 ? 'text-success' : s.points < 0 ? 'text-error' : ''}`}
                      >
                        {s.points > 0 ? `+${s.points}` : s.points < 0 ? `−${-s.points}` : 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" class="py-2 pr-3 font-semibold">
                      Tổng
                    </th>
                    <td class="py-2 text-right font-mono font-semibold">
                      {a.total < 0 ? `−${-a.total}` : a.total}
                    </td>
                  </tr>
                </tfoot>
              </table>
              <p class="hint mt-2">
                Cách cho điểm: hoàng đạo +2, hắc đạo −2; trực Trừ, Định, Chấp, Nguy, Thành, Khai +1, trực Phá,
                Bế −1; sao tốt +1, sao xấu −1; Tam Nương −2, Nguyệt Kỵ −2, Dương Công −3. Từ 3 điểm: Tốt; 1–2:
                Khá; 0: Trung bình; dưới 0: Xấu.
              </p>
            </div>
            <p class="hint">{DISCLAIMER}</p>
          </section>
        )}
      </div>

      {grid.length > 0 && (
        <section class="card p-3 sm:p-4" aria-label={`Lịch tháng ${view.m}/${view.y}`}>
          <div class="mb-2 flex items-center justify-between gap-2">
            <button type="button" class="btn-icon" aria-label="Tháng trước" onClick={() => shiftView(-1)}>
              <Icon name="chevron" class="rotate-180" />
            </button>
            <h2 class="font-semibold">
              Tháng {view.m}/{view.y}
            </h2>
            <button type="button" class="btn-icon" aria-label="Tháng sau" onClick={() => shiftView(1)}>
              <Icon name="chevron" />
            </button>
          </div>
          <div class="grid grid-cols-7 gap-1 text-center">
            {WD_SHORT.map((w) => (
              <div key={w} class="text-muted py-1 text-xs font-semibold" aria-hidden="true">
                {w}
              </div>
            ))}
            {grid.map((c, i) => {
              if (!c) return <div key={`e${i}`} />;
              const selected =
                a &&
                a.info.solar.year === view.y &&
                a.info.solar.month === view.m &&
                a.info.solar.day === c.day;
              const isToday = today.year === view.y && today.month === view.m && today.day === c.day;
              const firstOfLunar = c.lunar.day === 1;
              return (
                <button
                  key={c.day}
                  type="button"
                  aria-pressed={!!selected}
                  aria-label={`Ngày ${c.day}/${view.m}/${view.y}, âm lịch ${c.lunar.day}/${c.lunar.month}${
                    c.lunar.leap ? ' nhuận' : ''
                  }, ${c.good ? 'hoàng đạo' : 'hắc đạo'}`}
                  class={`relative flex min-h-12 flex-col items-center justify-center rounded-lg leading-tight ${
                    selected
                      ? 'bg-primary text-on-primary'
                      : c.good
                        ? 'bg-success-soft hover:bg-surface-2'
                        : 'hover:bg-surface-2'
                  } ${isToday && !selected ? 'border-primary border-2' : ''}`}
                  onClick={() => setSolar({ day: c.day, month: view.m, year: view.y })}
                >
                  <span class={`font-semibold ${!selected && c.good ? 'text-success' : ''}`}>{c.day}</span>
                  <span
                    class={`text-xs ${selected ? '' : firstOfLunar ? 'text-accent-ink font-semibold' : 'text-muted'}`}
                  >
                    {firstOfLunar ? `${c.lunar.day}/${c.lunar.month}${c.lunar.leap ? 'N' : ''}` : c.lunar.day}
                  </span>
                  {c.good && (
                    <span
                      class={`absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${selected ? 'bg-on-primary' : 'bg-success'}`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <ul class="text-muted mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <li class="flex items-center gap-1.5">
              <span class="bg-success h-2 w-2 rounded-full" aria-hidden="true" />
              Ngày hoàng đạo (nền xanh)
            </li>
            <li class="flex items-center gap-1.5">
              <span class="border-primary h-3 w-3 rounded border-2" aria-hidden="true" />
              Hôm nay
            </li>
            <li>Số nhỏ: ngày âm; “1/11” là mùng 1 tháng âm, “N” là tháng nhuận</li>
          </ul>
          <p class="hint mt-1">Bấm vào một ngày để xem chi tiết. Hoàng đạo tính theo tháng âm lịch.</p>
        </section>
      )}
    </div>
  );
}
