import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { usePersisted } from '@/lib/textdev-kit/persist';
import {
  CronError,
  explainCron,
  FIELDS,
  nextRuns,
  parseCron,
  usesOrRule,
  type CronErrorCode,
  type CronExpr,
  type FieldKey,
} from './logic';

const T = {
  vi: {
    expr: 'Biểu thức cron (5 trường)',
    placeholder: '*/15 8-17 * * 1-5',
    examples: 'Ví dụ nhanh',
    meaning: 'Ý nghĩa',
    fields: { minute: 'Phút', hour: 'Giờ', dom: 'Ngày trong tháng', month: 'Tháng', dow: 'Thứ trong tuần' },
    ranges: { minute: '0–59', hour: '0–23', dom: '1–31', month: '1–12 hoặc JAN–DEC', dow: '0–7 (0 và 7 = CN) hoặc SUN–SAT' },
    field: 'Trường',
    value: 'Giá trị',
    allowed: 'Cho phép',
    expands: 'Khai triển',
    all: 'tất cả',
    orRule:
      'Cả “ngày trong tháng” và “thứ” đều được giới hạn nên cron chạy khi KHỚP MỘT TRONG HAI (không phải cả hai). Đây là quy tắc chuẩn của crontab và hay gây nhầm.',
    macro: '{m} tương đương “{e}”.',
    tz: 'Múi giờ',
    next: '{n} lần chạy tiếp theo',
    none: 'Không tìm thấy lần chạy nào trong 9 năm tới (VD ngày 31 của tháng 2 không tồn tại).',
    copy: 'Sao chép biểu thức',
    errors: {
      empty: 'Hãy nhập biểu thức cron, ví dụ: 0 8 * * 1-5',
      fieldCount: 'Cron cần đúng 5 trường cách nhau bởi dấu cách (phút giờ ngày tháng thứ), bạn đang có {count}.',
      seconds:
        'Có {count} trường — có thể đây là cron có giây (Quartz, Spring). Công cụ này dùng cron 5 trường của Linux; hãy bỏ trường giây ở đầu.',
      reboot: '@reboot chạy một lần khi máy khởi động nên không có lịch để tính.',
      unknownMacro: 'Không nhận ra “{value}”. Dùng được: @yearly, @monthly, @weekly, @daily, @hourly.',
      badValue: 'Trường {field}: “{value}” không hợp lệ.',
      outOfRange: 'Trường {field}: “{value}” nằm ngoài khoảng cho phép ({range}).',
      badRange: 'Trường {field}: khoảng “{value}” không hợp lệ (số đầu phải nhỏ hơn hoặc bằng số sau).',
      badStep: 'Trường {field}: bước nhảy trong “{value}” phải là số nguyên dương hợp lý.',
      unsupported: 'Trường {field}: ký hiệu L, W, # trong “{value}” là cú pháp Quartz, crontab chuẩn không hỗ trợ.',
    } satisfies Record<CronErrorCode, string>,
  },
  en: {
    expr: 'Cron expression (5 fields)',
    placeholder: '*/15 8-17 * * 1-5',
    examples: 'Quick examples',
    meaning: 'Meaning',
    fields: { minute: 'Minute', hour: 'Hour', dom: 'Day of month', month: 'Month', dow: 'Day of week' },
    ranges: { minute: '0–59', hour: '0–23', dom: '1–31', month: '1–12 or JAN–DEC', dow: '0–7 (0 and 7 = Sun) or SUN–SAT' },
    field: 'Field',
    value: 'Value',
    allowed: 'Allowed',
    expands: 'Expands to',
    all: 'all',
    orRule:
      'Both “day of month” and “day of week” are restricted, so the job runs when EITHER matches (not both). This is standard crontab behaviour and a common surprise.',
    macro: '{m} is the same as “{e}”.',
    tz: 'Time zone',
    next: 'Next {n} runs',
    none: 'No run found in the next 9 years (e.g. February 31 never exists).',
    copy: 'Copy expression',
    errors: {
      empty: 'Enter a cron expression, e.g. 0 8 * * 1-5',
      fieldCount: 'Cron needs exactly 5 space-separated fields (minute hour day month weekday); you have {count}.',
      seconds:
        'There are {count} fields — this looks like cron with seconds (Quartz, Spring). This tool uses 5-field Linux cron; remove the leading seconds field.',
      reboot: '@reboot runs once at startup, so there is no schedule to compute.',
      unknownMacro: 'Unknown “{value}”. Supported: @yearly, @monthly, @weekly, @daily, @hourly.',
      badValue: '{field} field: “{value}” is not valid.',
      outOfRange: '{field} field: “{value}” is out of range ({range}).',
      badRange: '{field} field: range “{value}” is invalid (the start must not exceed the end).',
      badStep: '{field} field: the step in “{value}” must be a sensible positive integer.',
      unsupported: '{field} field: L, W and # in “{value}” are Quartz syntax, not supported by standard crontab.',
    } satisfies Record<CronErrorCode, string>,
  },
} as const;

const EXAMPLES = ['*/5 * * * *', '0 * * * *', '0 8 * * 1-5', '30 23 * * *', '0 0 1 * *', '0 9 * * 1', '@daily'];
const DEFAULT_TZ = 'Asia/Ho_Chi_Minh';
const FALLBACK_TZ = [DEFAULT_TZ, 'UTC', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Shanghai', 'Australia/Sydney', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Los_Angeles'];

function timeZones(): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone');
    if (list?.length) return [DEFAULT_TZ, 'UTC', ...list.filter((z) => z !== DEFAULT_TZ && z !== 'UTC')];
  } catch {
    /* trình duyệt cũ */
  }
  return FALLBACK_TZ;
}

function validTz(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Mô tả khoảng thời gian tương đối: "sau 5 phút", "in 2 hours". */
function relative(ms: number, now: number, locale: 'vi' | 'en'): string {
  const rtf = new Intl.RelativeTimeFormat(locale === 'vi' ? 'vi' : 'en', { numeric: 'auto' });
  const min = Math.round((ms - now) / 60_000);
  if (Math.abs(min) < 60) return rtf.format(min, 'minute');
  const h = Math.round(min / 60);
  if (Math.abs(h) < 48) return rtf.format(h, 'hour');
  const d = Math.round(h / 24);
  if (Math.abs(d) < 60) return rtf.format(d, 'day');
  return rtf.format(Math.round(d / 30), 'month');
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [opts, set] = usePersisted('cron-helper:opts', { expr: '0 8 * * 1-5', tz: DEFAULT_TZ });
  const [text, setText] = useState(opts.expr);
  const tz = validTz(opts.tz) ? opts.tz : DEFAULT_TZ;
  const zones = useMemo(timeZones, []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const parsed = useMemo((): { ok: true; e: CronExpr } | { ok: false; err: CronError } => {
    try {
      return { ok: true, e: parseCron(text) };
    } catch (err) {
      if (err instanceof CronError) return { ok: false, err };
      throw err;
    }
  }, [text]);

  useEffect(() => {
    if (parsed.ok) set('expr', parsed.e.source);
  }, [parsed]);

  const runs = useMemo(() => (parsed.ok ? nextRuns(parsed.e, now, tz, 10) : []), [parsed, now, tz]);
  const dateFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
        timeZone: tz,
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }),
    [locale, tz],
  );

  const errMsg = (e: CronError) =>
    fmt(L.errors[e.code], {
      field: e.field ? L.fields[e.field] : '',
      value: e.value,
      count: e.count,
      range: e.field ? L.ranges[e.field] : '',
    });

  const summary = (k: FieldKey, e: CronExpr) => {
    const f = e[k];
    if (f.all) return L.all;
    const vals = k === 'dow' ? f.values.map((v) => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][v]!) : f.values.map(String);
    const shown = locale === 'en' && k === 'dow' ? f.values.map((v) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][v]!) : vals;
    return shown.length > 16 ? `${shown.slice(0, 16).join(', ')}, …` : shown.join(', ');
  };

  return (
    <div class="space-y-5">
      <div>
        <label for="cron-input" class="label">
          {L.expr}
        </label>
        <div class="flex flex-wrap gap-2">
          <input
            id="cron-input"
            type="text"
            class="field min-w-0 flex-1 basis-60 font-mono text-lg"
            value={text}
            placeholder={L.placeholder}
            autoComplete="off"
            spellcheck={false}
            maxLength={200}
            aria-invalid={!parsed.ok}
            aria-describedby="cron-result"
            onInput={(e) => setText(e.currentTarget.value)}
          />
          <CopyButton text={parsed.ok ? parsed.e.source : ''} locale={locale} label={L.copy} />
        </div>
      </div>

      <div class="space-y-1">
        <p class="text-muted text-sm">{L.examples}</p>
        <div class="flex flex-wrap gap-2">
          {EXAMPLES.map((x) => (
            <button key={x} type="button" class="btn-secondary btn-sm font-mono" onClick={() => setText(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>

      <div id="cron-result" aria-live="polite" class="space-y-3">
        {!parsed.ok && <ErrorMessage messages={errMsg(parsed.err)} />}
        {parsed.ok && (
          <div class="alert-success">
            <Icon name="check" class="mt-0.5 shrink-0" />
            <div>
              <p class="text-base font-semibold">{explainCron(parsed.e, locale)}</p>
              {parsed.e.macro && <p>{fmt(L.macro, { m: parsed.e.macro, e: parsed.e.expanded })}</p>}
            </div>
          </div>
        )}
        {parsed.ok && usesOrRule(parsed.e) && (
          <p class="alert-warning">
            <Icon name="info" class="mt-0.5 shrink-0" />
            <span>{L.orRule}</span>
          </p>
        )}
      </div>

      {parsed.ok && (
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-line border-b">
                <th scope="col" class="py-2 pr-3">{L.field}</th>
                <th scope="col" class="py-2 pr-3">{L.value}</th>
                <th scope="col" class="py-2 pr-3">{L.expands}</th>
                <th scope="col" class="py-2">{L.allowed}</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.map((k) => (
                <tr key={k} class="border-line border-b align-top">
                  <th scope="row" class="py-2 pr-3 whitespace-nowrap">
                    {L.fields[k]}
                  </th>
                  <td class="py-2 pr-3 font-mono">{parsed.e[k].raw}</td>
                  <td class="py-2 pr-3">{summary(k, parsed.e)}</td>
                  <td class="text-muted py-2">{L.ranges[k]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section class="card space-y-3 p-4">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <h2 class="text-lg font-semibold">{fmt(L.next, { n: 10 })}</h2>
          <div class="w-full sm:w-72">
            <label for="cron-tz" class="label">
              {L.tz}
            </label>
            <select id="cron-tz" class="field" value={tz} onChange={(e) => set('tz', e.currentTarget.value)}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
        </div>
        {parsed.ok && runs.length === 0 && <p class="hint">{L.none}</p>}
        {runs.length > 0 && (
          <ol class="space-y-1">
            {runs.map((ms, i) => (
              <li key={ms} class="flex flex-wrap gap-x-3 border-line border-b py-1.5 last:border-0">
                <span class="text-muted w-6 text-right tabular-nums">{i + 1}.</span>
                <span class="font-mono">{dateFmt.format(ms)}</span>
                <span class="text-muted">{relative(ms, now, locale)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
