import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { Locale } from '@/tools/registry';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import {
  humanInZone,
  isoInZone,
  isValidTimeZone,
  parseLocalInput,
  parseTimestamp,
  relativeTime,
  TIMEZONES,
  toLocalInput,
  TS_UNITS,
  zonedToUtc,
  type TsUnit,
} from './logic';
import { DateField } from '@/ui/DateField';

const T = {
  vi: {
    now: 'Timestamp hiện tại',
    seconds: 'Giây',
    millis: 'Mili giây',
    tz: 'Múi giờ',
    tzLocal: '(múi giờ máy bạn)',
    toDate: 'Timestamp → Ngày giờ',
    tsInput: 'Unix timestamp',
    unit: 'Đơn vị',
    units: {
      auto: 'Tự nhận',
      s: 'Giây (s)',
      ms: 'Mili giây (ms)',
      us: 'Micro giây (µs)',
      ns: 'Nano giây (ns)',
    },
    detected: 'Nhận là: {u}',
    human: 'Ngày giờ',
    iso: 'ISO 8601 (múi giờ đã chọn)',
    isoUtc: 'ISO 8601 (UTC)',
    relative: 'So với hiện tại',
    useNow: 'Dùng thời điểm hiện tại',
    toTs: 'Ngày giờ → Timestamp',
    dateInput: 'Ngày giờ (theo múi giờ đã chọn)',
    errors: {
      empty: 'Nhập một số timestamp, ví dụ 1735689600.',
      invalid: 'Timestamp chỉ gồm chữ số (có thể có dấu trừ và phần thập phân).',
      range: 'Số quá lớn — vượt giới hạn ngày giờ mà trình duyệt hỗ trợ (khoảng năm 275760).',
      date: 'Ngày giờ không hợp lệ.',
    },
  },
  en: {
    now: 'Current timestamp',
    seconds: 'Seconds',
    millis: 'Milliseconds',
    tz: 'Time zone',
    tzLocal: '(your device)',
    toDate: 'Timestamp → Date',
    tsInput: 'Unix timestamp',
    unit: 'Unit',
    units: {
      auto: 'Auto-detect',
      s: 'Seconds (s)',
      ms: 'Milliseconds (ms)',
      us: 'Microseconds (µs)',
      ns: 'Nanoseconds (ns)',
    },
    detected: 'Read as: {u}',
    human: 'Date and time',
    iso: 'ISO 8601 (selected zone)',
    isoUtc: 'ISO 8601 (UTC)',
    relative: 'Relative to now',
    useNow: 'Use current time',
    toTs: 'Date → Timestamp',
    dateInput: 'Date and time (in the selected zone)',
    errors: {
      empty: 'Enter a timestamp, e.g. 1735689600.',
      invalid: 'A timestamp contains only digits (optionally a minus sign and decimals).',
      range: 'The number is too large for the dates a browser can represent (about year 275760).',
      date: 'Invalid date and time.',
    },
  },
} as const;

type UnitOpt = TsUnit | 'auto';

interface Opts {
  tz: string;
  unit: string;
}
const DEFAULT_TZ = 'Asia/Ho_Chi_Minh';

function localZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TZ;
  } catch {
    return DEFAULT_TZ;
  }
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [opts, set] = usePersisted<Opts>(
    'timestamp-converter:opts',
    { tz: DEFAULT_TZ, unit: 'auto' },
    {
      unit: ['auto', ...TS_UNITS],
    },
  );
  const tz = isValidTimeZone(opts.tz) ? opts.tz : DEFAULT_TZ;
  const unit = opts.unit as UnitOpt;
  const [now, setNow] = useState(() => Date.now());
  const [tsText, setTsText] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [dateText, setDateText] = useState(() => toLocalInput(Date.now(), tz));

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const zones = useMemo(() => {
    const local = localZone();
    const list: string[] = [...TIMEZONES];
    if (!list.includes(local) && isValidTimeZone(local)) list.splice(1, 0, local);
    return { list, local };
  }, []);

  const ts = parseTimestamp(tsText, unit);
  const wall = parseLocalInput(dateText);
  const fromDate = wall ? zonedToUtc(wall, tz) : null;

  return (
    <div class="space-y-6">
      <section class="card space-y-2 p-4" aria-label={L.now}>
        <h2 class="text-lg font-semibold">{L.now}</h2>
        <div class="grid gap-2 sm:grid-cols-2">
          <Row label={L.seconds} value={String(Math.floor(now / 1000))} locale={locale} />
          <Row label={L.millis} value={String(now)} locale={locale} />
        </div>
      </section>

      <div class="max-w-md">
        <label for="ts-tz" class="label">
          {L.tz}
        </label>
        <select id="ts-tz" class="field" value={tz} onChange={(e) => set('tz', e.currentTarget.value)}>
          {zones.list.map((z) => (
            <option key={z} value={z}>
              {z} {z === zones.local ? L.tzLocal : ''}
            </option>
          ))}
        </select>
      </div>

      <section class="card space-y-4 p-4">
        <h2 class="text-lg font-semibold">{L.toDate}</h2>
        <div class="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <label for="ts-input" class="label">
              {L.tsInput}
            </label>
            <input
              id="ts-input"
              class="field font-mono"
              inputMode="numeric"
              value={tsText}
              autoComplete="off"
              spellcheck={false}
              onInput={(e) => setTsText(e.currentTarget.value)}
            />
          </div>
          <div>
            <label for="ts-unit" class="label">
              {L.unit}
            </label>
            <select
              id="ts-unit"
              class="field"
              value={unit}
              onChange={(e) => set('unit', e.currentTarget.value)}
            >
              {(['auto', ...TS_UNITS] as UnitOpt[]).map((u) => (
                <option key={u} value={u}>
                  {L.units[u]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          type="button"
          class="btn-ghost btn-sm"
          onClick={() => setTsText(String(Math.floor(Date.now() / 1000)))}
        >
          <Icon name="clock" size={16} />
          {L.useNow}
        </button>
        <div aria-live="polite" class="space-y-2">
          {ts.ok ? (
            <>
              {unit === 'auto' && <p class="hint">{L.detected.replace('{u}', L.units[ts.unit])}</p>}
              <Row label={L.human} value={humanInZone(ts.ms, tz, locale)} locale={locale} />
              <Row label={L.iso} value={isoInZone(ts.ms, tz)} locale={locale} />
              <Row label={L.isoUtc} value={isoInZone(ts.ms, 'UTC')} locale={locale} />
              <Row label={L.relative} value={relativeTime(ts.ms, now, locale)} locale={locale} />
            </>
          ) : (
            <ErrorMessage messages={L.errors[ts.code]} />
          )}
        </div>
      </section>

      <section class="card space-y-4 p-4">
        <h2 class="text-lg font-semibold">{L.toTs}</h2>
        <div>
          <label for="ts-date" class="label">
            {L.dateInput}
          </label>
          <DateField
            id="ts-date"
            time="second"
            class="max-w-xs"
            locale={locale}
            value={dateText}
            onValue={setDateText}
          />
        </div>
        <button
          type="button"
          class="btn-ghost btn-sm"
          onClick={() => setDateText(toLocalInput(Date.now(), tz))}
        >
          <Icon name="clock" size={16} />
          {L.useNow}
        </button>
        <div aria-live="polite" class="space-y-2">
          {fromDate != null ? (
            <>
              <Row label={L.seconds} value={String(Math.floor(fromDate / 1000))} locale={locale} />
              <Row label={L.millis} value={String(fromDate)} locale={locale} />
              <Row label={L.iso} value={isoInZone(fromDate, tz)} locale={locale} />
              <Row label={L.isoUtc} value={isoInZone(fromDate, 'UTC')} locale={locale} />
            </>
          ) : (
            dateText && <ErrorMessage messages={L.errors.date} />
          )}
        </div>
      </section>
    </div>
  );
}

function Row({ label, value, locale }: { label: string; value: string; locale: Locale }) {
  return (
    <div class="border-line flex flex-wrap items-center gap-x-3 gap-y-1 border-b pb-2">
      <span class="text-muted w-full text-sm sm:w-48">{label}</span>
      <code class="min-w-0 flex-1 font-mono text-sm break-all">{value}</code>
      <CopyButton text={value} locale={locale} class="btn-ghost btn-sm" />
    </div>
  );
}
