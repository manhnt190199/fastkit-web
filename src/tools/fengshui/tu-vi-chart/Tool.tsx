import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { Note, Seg } from '@/lib/calc-kit/ui';
import { LUNAR_MONTH_NAMES, MAX_YEAR, MIN_YEAR, getLeapMonth } from '@/lib/vn/lunar';
import {
  HOURS,
  computeChart,
  palaceNotes,
  resolveBirth,
  type Gender,
  type TuViChart,
  type TuViError,
  type TuViInput,
} from '@/lib/fengshui/tuvi';
import { BRIGHTNESS_ABBR, ChartCards, ChartGrid, ChartInfo } from './ChartView';
import { DateField } from '@/ui/DateField';

const ERRORS: Record<TuViError, string> = {
  invalidSolar: 'Ngày sinh dương lịch không hợp lệ.',
  range: `Chỉ hỗ trợ năm sinh từ ${MIN_YEAR} đến ${MAX_YEAR}.`,
  leapNotExist: 'Năm âm lịch này không có tháng nhuận đó. Hãy bỏ chọn “Tháng nhuận” hoặc đổi tháng.',
  dayOutOfRange: 'Tháng âm lịch này chỉ có 29 ngày.',
  invalid: 'Ngày sinh không hợp lệ.',
  hour: 'Hãy chọn giờ sinh.',
  viewYear: 'Năm xem hạn không hợp lệ.',
};

const thisYear = () => new Date().getFullYear();

export default function Tool(_props: ToolProps) {
  const [name, setName] = useState('');
  const [calendar, setCalendar] = useState<'solar' | 'lunar'>('solar');
  const [solarIso, setSolarIso] = useState('');
  const [lDay, setLDay] = useState(1);
  const [lMonth, setLMonth] = useState(1);
  const [lYear, setLYear] = useState('');
  const [leap, setLeap] = useState(false);
  const [hour, setHour] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [viewYear, setViewYear] = useState(String(thisYear()));

  // Dữ liệu nhập → input cho thư viện, hoặc lời nhắc/lỗi.
  const parsed = useMemo((): { input: TuViInput } | { error: string; empty?: boolean } => {
    let day: number;
    let month: number;
    let year: number;
    if (calendar === 'solar') {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(solarIso);
      if (!m) return { error: '', empty: true };
      [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
    } else {
      if (!lYear.trim()) return { error: '', empty: true };
      if (!/^\d{4}$/.test(lYear.trim())) return { error: 'Năm âm lịch gồm 4 chữ số, ví dụ 1990.' };
      [year, month, day] = [Number(lYear), lMonth, lDay];
    }
    if (hour === '') return { error: '', empty: true };
    const vy = Number(viewYear);
    if (!/^\d{4}$/.test(viewYear.trim()) || vy < MIN_YEAR || vy > MAX_YEAR) return { error: ERRORS.viewYear };
    const input: TuViInput = {
      calendar,
      day,
      month,
      year,
      leap: calendar === 'lunar' && leap,
      hour: Number(hour),
      gender,
      viewYear: vy,
    };
    const r = resolveBirth(input);
    if ('error' in r) return { error: ERRORS[r.error] };
    return { input };
  }, [calendar, solarIso, lDay, lMonth, lYear, leap, hour, gender, viewYear]);

  const [chart, setChart] = useState<TuViChart | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  useEffect(() => {
    if (!('input' in parsed)) {
      setChart(null);
      return;
    }
    let alive = true;
    // iztro mất khoảng 0,1 giây cho mỗi lá số: chờ người dùng ngừng gõ một chút rồi mới tính.
    const timer = setTimeout(() => {
      setBusy(true);
      computeChart(parsed.input)
        .then((r) => {
          if (!alive) return;
          if ('error' in r) {
            setFailure(ERRORS[r.error]);
            setChart(null);
          } else {
            setFailure('');
            setChart(r);
          }
        })
        .catch(() => {
          if (alive) {
            setFailure('Không lập được lá số. Hãy tải lại trang và thử lại.');
            setChart(null);
          }
        })
        .finally(() => alive && setBusy(false));
    }, 150);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [parsed]);

  const yNum = Number(lYear);
  const leapOfYear =
    calendar === 'lunar' && /^\d{4}$/.test(lYear) && yNum >= MIN_YEAR && yNum <= MAX_YEAR
      ? getLeapMonth(yNum)
      : -1;
  const shownName = name.trim().slice(0, 80);
  const error = 'error' in parsed ? parsed.error : failure;

  return (
    <div class="space-y-6">
      <section class="card space-y-4 p-4 sm:p-5 print:hidden" aria-label="Thông tin ngày giờ sinh">
        <div>
          <label class="label" for="tv-name">
            Họ tên <span class="text-muted font-normal">(không bắt buộc)</span>
          </label>
          <input
            id="tv-name"
            class="field"
            type="text"
            maxLength={80}
            autoComplete="off"
            value={name}
            onInput={(e) => setName(e.currentTarget.value)}
            aria-describedby="tv-name-hint"
          />
          <p id="tv-name-hint" class="hint mt-1">
            Chỉ để in lên lá số, không dùng để tính và không được lưu.
          </p>
        </div>

        <div>
          <p class="label">Ngày sinh theo</p>
          <Seg
            label="Ngày sinh theo"
            value={calendar}
            options={[
              { value: 'solar', label: 'Dương lịch' },
              { value: 'lunar', label: 'Âm lịch' },
            ]}
            onChange={setCalendar}
          />
        </div>

        {calendar === 'solar' ? (
          <div>
            <label class="label" for="tv-solar">
              Ngày sinh dương lịch
            </label>
            <DateField
              id="tv-solar"
              class="w-auto"
              min={`${MIN_YEAR}-01-01`}
              max={`${MAX_YEAR}-12-31`}
              value={solarIso}
              onValue={setSolarIso}
            />
          </div>
        ) : (
          <div class="space-y-1">
            <div class="flex flex-wrap items-end gap-3">
              <div>
                <label class="label" for="tv-ld">
                  Ngày âm
                </label>
                <select
                  id="tv-ld"
                  class="field w-auto"
                  value={lDay}
                  onChange={(e) => setLDay(Number(e.currentTarget.value))}
                >
                  {Array.from({ length: 30 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label class="label" for="tv-lm">
                  Tháng âm
                </label>
                <select
                  id="tv-lm"
                  class="field w-auto"
                  value={lMonth}
                  onChange={(e) => setLMonth(Number(e.currentTarget.value))}
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1} ({LUNAR_MONTH_NAMES[i]})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label class="label" for="tv-ly">
                  Năm âm
                </label>
                <input
                  id="tv-ly"
                  class="field w-28"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="1990"
                  value={lYear}
                  onInput={(e) => setLYear(e.currentTarget.value.replace(/\D/g, ''))}
                />
              </div>
              <label class="check">
                <input type="checkbox" checked={leap} onChange={(e) => setLeap(e.currentTarget.checked)} />
                <span>Tháng nhuận</span>
              </label>
            </div>
            {leapOfYear >= 0 && (
              <p class="hint">
                {leapOfYear
                  ? `Năm âm ${yNum} nhuận tháng ${leapOfYear}.`
                  : `Năm âm ${yNum} không có tháng nhuận.`}
              </p>
            )}
          </div>
        )}

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="tv-hour">
              Giờ sinh
            </label>
            <select
              id="tv-hour"
              class="field"
              value={hour}
              onChange={(e) => setHour(e.currentTarget.value)}
              aria-describedby="tv-hour-hint"
            >
              <option value="">— Chọn giờ sinh —</option>
              {HOURS.map((h) => (
                <option key={h.index} value={h.index}>
                  Giờ {h.label} · {h.range}
                </option>
              ))}
            </select>
            <p id="tv-hour-hint" class="hint mt-1">
              Sinh từ 23:00 đến 23:59 chọn “Tý (muộn)”: lá số tính sang ngày hôm sau.
            </p>
          </div>
          <div>
            <p class="label">Giới tính</p>
            <Seg
              label="Giới tính"
              value={gender}
              options={[
                { value: 'male', label: 'Nam' },
                { value: 'female', label: 'Nữ' },
              ]}
              onChange={setGender}
            />
          </div>
        </div>

        <div>
          <label class="label" for="tv-view">
            Năm xem hạn
          </label>
          <input
            id="tv-view"
            class="field w-28"
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={viewYear}
            onInput={(e) => setViewYear(e.currentTarget.value.replace(/\D/g, ''))}
            aria-describedby="tv-view-hint"
          />
          <p id="tv-view-hint" class="hint mt-1">
            Dùng để đánh dấu đại vận, tiểu hạn và lưu niên (tính theo năm âm lịch cùng số).
          </p>
        </div>
      </section>

      <div aria-live="polite" class="space-y-4">
        {error && <ErrorMessage messages={error} />}
        {!chart && !error && (
          <p class="hint print:hidden">
            {busy ? 'Đang lập lá số…' : 'Nhập ngày sinh và chọn giờ sinh để lập lá số.'}
          </p>
        )}
        {chart && !error && (
          <>
            <div class="flex flex-wrap items-center justify-between gap-2 print:hidden">
              <h2 class="text-lg font-semibold">Lá số tử vi{busy ? ' (đang cập nhật…)' : ''}</h2>
              <button type="button" class="btn-secondary" onClick={() => window.print()}>
                <Icon name="file" />
                In lá số
              </button>
            </div>

            {/* Màn hẹp: thông tin chung + thẻ 12 cung. */}
            <section class="card p-4 md:hidden print:hidden" aria-label="Thông tin chung">
              <ChartInfo chart={chart} name={shownName} />
            </section>
            <ChartGrid chart={chart} name={shownName} />
            <ChartCards chart={chart} />

            <p class="hint text-xs print:text-[9px]">
              Độ sáng:{' '}
              {Object.entries(BRIGHTNESS_ABBR)
                .map(([k, v]) => `${v} = ${k}`)
                .join(', ')}
              . Chữ đậm: chính tinh; chữ nhạt: sao hãm hoặc sát tinh. Khung đậm: cung Mệnh; nền tô: đại vận
              đang xét.
              {chart.substituted &&
                ' Ngày âm này không có trong lịch Trung Quốc mà thư viện an sao sử dụng; lá số được an bằng một ngày tương đương có cùng can chi năm, tháng, ngày âm và giờ.'}
            </p>

            <Readings chart={chart} />

            <Note>
              Lá số tử vi là một phần của văn hoá dân gian phương Đông, chỉ để tham khảo và giải trí; không
              nên dùng làm căn cứ cho các quyết định quan trọng về sức khoẻ, tài chính hay các mối quan hệ.
            </Note>
          </>
        )}
      </div>
    </div>
  );
}

function Readings({ chart }: { chart: TuViChart }) {
  const soul = chart.palaces[chart.soulBranch]!;
  const body = chart.palaces[chart.bodyBranch]!;
  const sameAsSoul = chart.soulBranch === chart.bodyBranch;
  const blocks = [
    {
      key: 'soul',
      title: `Cung Mệnh (${soul.stem} ${soul.branch})`,
      notes: palaceNotes(chart, chart.soulBranch),
    },
    ...(sameAsSoul
      ? []
      : [
          {
            key: 'body',
            title: `Cung Thân — cư ${body.name} (${body.stem} ${body.branch})`,
            notes: palaceNotes(chart, chart.bodyBranch),
          },
        ]),
  ];
  return (
    <section class="card space-y-4 p-4 sm:p-5 print:break-before-page">
      <h2 class="text-lg font-semibold">Luận giải ngắn</h2>
      {sameAsSoul && <p class="hint">Thân cư Mệnh: cung Thân trùng với cung Mệnh.</p>}
      {blocks.map((b) => (
        <div key={b.key}>
          <h3 class="font-semibold">{b.title}</h3>
          <ul class="mt-1 space-y-2">
            {b.notes.map((n) => (
              <li key={n.title}>
                <span class="font-semibold">{n.title}:</span> {n.text}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p class="hint">
        Đây là mô tả khái quát về tính chất từng chính tinh theo quan niệm dân gian, chưa xét đến phụ tinh, tứ
        hóa và các cung tam hợp, xung chiếu. Chỉ để tham khảo.
      </p>
    </section>
  );
}
