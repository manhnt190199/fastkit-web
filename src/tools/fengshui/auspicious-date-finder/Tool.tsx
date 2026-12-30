import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { MAX_YEAR, MIN_YEAR, isValidSolar, jdFromDate, jdToDate, type SolarDate } from '@/lib/vn/lunar';
import {
  PURPOSES,
  PURPOSE_RULES,
  VERDICT_NAME,
  findDates,
  formatGio,
  isPurpose,
  type Candidate,
  type Purpose,
} from '@/lib/fengshui/days';
import {
  BirthYearField,
  DISCLAIMER,
  ThanBadge,
  VerdictBadge,
  WEEKDAYS,
  fmtSolar,
  parseBirthYear,
  parseIso,
  toIso,
  todaySolar,
} from '../good-day/ui';
import { DateField } from '@/ui/DateField';

const RANGES = [30, 60, 90, 180, 366];
const PAGE = 20;

const lunarText = (c: Candidate) => {
  const l = c.a.info.lunar;
  return `${l.day}/${l.month}${l.leap ? ' nhuận' : ''} âm lịch`;
};

function lineOf(c: Candidate, purpose: Purpose): string {
  const a = c.a;
  const parts = [
    `${WEEKDAYS[a.info.weekday]}, ${fmtSolar(a.info.solar)}`,
    lunarText(c),
    `ngày ${a.info.canChiDay}`,
    `${a.than.name} (${a.than.good ? 'hoàng đạo' : 'hắc đạo'})`,
    `trực ${a.truc.name}`,
    `sao ${a.xiu.name}`,
    `${VERDICT_NAME[a.verdict]}, ${c.score} điểm`,
    `giờ tốt: ${formatGio(a.gioHoangDao)}`,
  ];
  if (purpose === 'xuat-hanh') parts.push(`Hỷ thần ${a.hyThan}, Tài thần ${a.taiThan}`);
  return parts.join(' · ');
}

export default function Tool({ variant }: ToolProps) {
  const [purpose, setPurpose] = useState<Purpose>(isPurpose(variant) ? variant : 'cuoi-hoi');
  const [from, setFrom] = useState<SolarDate>(todaySolar);
  const [days, setDays] = useState(90);
  const [birth1, setBirth1] = useState('');
  const [birth2, setBirth2] = useState('');
  const [hoangDaoOnly, setHoangDaoOnly] = useState(true);
  const [weekendOnly, setWeekendOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const rule = PURPOSE_RULES[purpose];
  const wedding = purpose === 'cuoi-hoi';

  const error = !isValidSolar(from.day, from.month, from.year)
    ? 'Ngày bắt đầu không hợp lệ.'
    : from.year < MIN_YEAR ||
        jdFromDate(from.day, from.month, from.year) + days - 1 > jdFromDate(31, 12, MAX_YEAR)
      ? `Chỉ hỗ trợ khoảng ngày trong năm ${MIN_YEAR}–${MAX_YEAR}.`
      : '';

  const years = [parseBirthYear(birth1), parseBirthYear(birth2)].filter((y): y is number => y != null);
  const yearsKey = years.join(',');

  const found = useMemo(
    () => (error ? null : findDates({ purpose, from, days, birthYears: years, hoangDaoOnly, weekendOnly })),
    [purpose, from, days, yearsKey, hoangDaoOnly, weekendOnly, error],
  );

  const endDate = jdToDate(jdFromDate(from.day, from.month, from.year) + days - 1);
  const list = found?.results ?? [];
  const copyText = found
    ? [
        `Ngày tốt để ${rule.name.toLowerCase()} từ ${fmtSolar(from)} đến ${fmtSolar(endDate)}${
          years.length ? ` (tuổi ${years.join(', ')})` : ''
        }:`,
        ...list.map((c, i) => `${i + 1}. ${lineOf(c, purpose)}`),
        DISCLAIMER,
      ].join('\n')
    : '';

  const changePurpose = (p: Purpose) => {
    setPurpose(p);
    setShown(PAGE);
  };

  return (
    <div class="space-y-5">
      <div>
        <p class="label" id="adf-purpose">
          Việc cần xem ngày
        </p>
        <div role="group" aria-labelledby="adf-purpose" class="seg">
          {PURPOSES.map((p) => (
            <button key={p} type="button" aria-pressed={purpose === p} onClick={() => changePurpose(p)}>
              {PURPOSE_RULES[p].name}
            </button>
          ))}
        </div>
        <p class="hint mt-2">
          Trực nên: {rule.good.join(', ')}. Trực kiêng: {rule.avoid.join(', ')}. Luôn tránh ngày Tam Nương,
          Nguyệt Kỵ, Dương Công kỵ nhật và ngày xung tuổi đã nhập.
        </p>
      </div>

      <div class="flex flex-wrap items-start gap-4">
        <div>
          <label class="label" for="adf-from">
            Từ ngày
          </label>
          <div class="flex flex-wrap gap-2">
            <DateField
              id="adf-from"
              class="w-auto"
              min={`${MIN_YEAR}-01-01`}
              max={`${MAX_YEAR}-12-31`}
              value={toIso(from)}
              onValue={(v) => {
                const d = parseIso(v);
                if (d) {
                  setFrom(d);
                  setShown(PAGE);
                }
              }}
            />
            <button type="button" class="btn-secondary" onClick={() => setFrom(todaySolar())}>
              <Icon name="calendar" />
              Hôm nay
            </button>
          </div>
        </div>
        <div>
          <label class="label" for="adf-days">
            Trong khoảng
          </label>
          <select
            id="adf-days"
            class="field w-auto"
            value={days}
            onChange={(e) => {
              setDays(Number(e.currentTarget.value));
              setShown(PAGE);
            }}
          >
            {RANGES.map((n) => (
              <option key={n} value={n}>
                {n === 366 ? '1 năm (366 ngày)' : `${n} ngày`}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div class="flex flex-wrap items-start gap-4">
        <BirthYearField
          id="adf-b1"
          label={wedding ? 'Năm sinh cô dâu (tuỳ chọn)' : 'Năm sinh người chủ việc (tuỳ chọn)'}
          value={birth1}
          onInput={setBirth1}
        />
        <BirthYearField
          id="adf-b2"
          label={wedding ? 'Năm sinh chú rể (tuỳ chọn)' : 'Năm sinh người thứ hai (tuỳ chọn)'}
          value={birth2}
          onInput={setBirth2}
        />
      </div>
      <p class="hint -mt-2">
        {wedding
          ? 'Nên nhập cả năm sinh cô dâu và chú rể để loại ngày xung tuổi. '
          : 'Nhập năm sinh để loại các ngày xung tuổi. '}
        Năm sinh tính theo âm lịch: sinh trước Tết thì lấy năm trước.
      </p>

      <div class="flex flex-wrap gap-x-6">
        <label class="check">
          <input
            type="checkbox"
            checked={hoangDaoOnly}
            onChange={(e) => setHoangDaoOnly(e.currentTarget.checked)}
          />
          <span>Chỉ ngày hoàng đạo</span>
        </label>
        <label class="check">
          <input
            type="checkbox"
            checked={weekendOnly}
            onChange={(e) => setWeekendOnly(e.currentTarget.checked)}
          />
          <span>Chỉ Thứ 7, Chủ nhật</span>
        </label>
      </div>

      {error && <ErrorMessage messages={error} />}

      <div aria-live="polite" class="space-y-3">
        {found && (
          <>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <p class="font-semibold">
                {list.length
                  ? `Có ${list.length} ngày hợp để ${rule.name.toLowerCase()} từ ${fmtSolar(from)} đến ${fmtSolar(endDate)}, xếp theo điểm.`
                  : `Không có ngày nào đạt mọi điều kiện từ ${fmtSolar(from)} đến ${fmtSolar(endDate)}.`}
              </p>
              {list.length > 0 && (
                <CopyButton
                  text={copyText}
                  locale="vi"
                  class="btn-secondary btn-sm"
                  label="Sao chép danh sách"
                />
              )}
            </div>

            {list.length === 0 && (
              <div class="alert-info">
                <Icon name="info" class="mt-0.5 shrink-0" />
                <div>
                  <p>Bạn có thể nới điều kiện:</p>
                  <ul class="mt-1 list-disc space-y-0.5 pl-4">
                    {weekendOnly && <li>Bỏ chọn “Chỉ Thứ 7, Chủ nhật”.</li>}
                    {days < 366 && <li>Chọn khoảng thời gian dài hơn.</li>}
                    {hoangDaoOnly && (
                      <li>Bỏ chọn “Chỉ ngày hoàng đạo” (ngày hắc đạo bị trừ điểm nhưng vẫn được xét).</li>
                    )}
                    {years.length > 0 && (
                      <li>
                        Có {found.rejected.xung} ngày bị loại vì xung tuổi; thử bớt một năm sinh nếu không bắt
                        buộc.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            )}

            <ol class="space-y-2">
              {list.slice(0, shown).map((c) => {
                const a = c.a;
                return (
                  <li key={a.info.jd} class="card p-3 sm:p-4">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p class="font-semibold">
                          {WEEKDAYS[a.info.weekday]}, {fmtSolar(a.info.solar)}
                        </p>
                        <p class="text-muted text-sm">
                          {lunarText(c)} · ngày {a.info.canChiDay}
                        </p>
                      </div>
                      <div class="flex flex-wrap items-center gap-2">
                        <ThanBadge good={a.than.good} name={a.than.name} />
                        <VerdictBadge verdict={a.verdict} prefix={`${c.score} điểm · `} />
                      </div>
                    </div>
                    <p class="mt-2 text-sm">
                      Trực <strong>{a.truc.name}</strong>
                      {c.fitTruc ? ' (hợp việc, +1)' : ''} · Sao <strong>{a.xiu.name}</strong> (
                      {a.xiu.good ? 'tốt' : 'xấu'})
                      {purpose === 'xuat-hanh' && (
                        <>
                          {' '}
                          · Hỷ thần <strong>{a.hyThan}</strong> · Tài thần <strong>{a.taiThan}</strong>
                        </>
                      )}
                    </p>
                    <p class="text-muted mt-1 text-sm">Giờ hoàng đạo: {formatGio(a.gioHoangDao)}</p>
                  </li>
                );
              })}
            </ol>
            {list.length > shown && (
              <button type="button" class="btn-secondary" onClick={() => setShown(list.length)}>
                Hiện tất cả {list.length} ngày
              </button>
            )}
            {list.length > 0 && (
              <p class="hint">
                Điểm = điểm chung của ngày (hoàng đạo ±2, trực ±1, sao ±1) cộng 1 nếu trực hợp việc. Đã loại{' '}
                {found.rejected.truc} ngày trực kiêng, {found.rejected.ky} ngày kỵ
                {hoangDaoOnly ? `, ${found.rejected.hacDao} ngày hắc đạo` : ''}
                {years.length ? `, ${found.rejected.xung} ngày xung tuổi` : ''} (một ngày có thể phạm nhiều
                điều).
              </p>
            )}
            <p class="hint">{DISCLAIMER}</p>
          </>
        )}
      </div>
    </div>
  );
}
