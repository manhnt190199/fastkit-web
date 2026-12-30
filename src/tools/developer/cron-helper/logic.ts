/**
 * Biểu thức cron 5 trường (phút giờ ngày tháng thứ) theo kiểu Vixie cron / crontab Linux:
 *  - danh sách "a,b", khoảng "a-b", bước "*\/n", "a-b/n", "a/n"; tên tháng JAN–DEC, thứ SUN–SAT;
 *  - thứ 0 và 7 đều là Chủ nhật; "?" được hiểu như "*";
 *  - nếu CẢ trường ngày và trường thứ đều bị giới hạn (không bắt đầu bằng "*") thì chạy khi KHỚP MỘT TRONG HAI.
 * Tính các lần chạy tiếp theo theo giờ địa phương của múi giờ IANA bất kỳ (Intl.DateTimeFormat).
 */

export type FieldKey = 'minute' | 'hour' | 'dom' | 'month' | 'dow';
export const FIELDS: FieldKey[] = ['minute', 'hour', 'dom', 'month', 'dow'];

const RANGE: Record<FieldKey, [number, number]> = {
  minute: [0, 59],
  hour: [0, 23],
  dom: [1, 31],
  month: [1, 12],
  dow: [0, 7],
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

/** Một phần tử của trường: khoảng [from, to] với bước `step`; `star` nếu viết bằng "*". */
export interface CronItem {
  from: number;
  to: number;
  step: number;
  star: boolean;
}

export interface CronField {
  raw: string;
  items: CronItem[];
  /** Tập giá trị đã khai triển (đã sắp xếp, thứ 7 → 0). */
  values: number[];
  /** Bao trùm toàn bộ miền giá trị. */
  all: boolean;
  /** Trường bắt đầu bằng "*" (quy tắc ngày/thứ của Vixie cron). */
  starStart: boolean;
}

export interface CronExpr {
  source: string;
  /** Biểu thức 5 trường sau khi thay macro (@daily…). */
  expanded: string;
  macro: string | null;
  minute: CronField;
  hour: CronField;
  dom: CronField;
  month: CronField;
  dow: CronField;
}

export type CronErrorCode =
  | 'empty'
  | 'fieldCount'
  | 'seconds'
  | 'reboot'
  | 'unknownMacro'
  | 'badValue'
  | 'outOfRange'
  | 'badRange'
  | 'badStep'
  | 'unsupported';

export class CronError extends Error {
  constructor(
    public code: CronErrorCode,
    public field: FieldKey | null = null,
    public value = '',
    public count = 0,
  ) {
    super(code);
  }
}

function parseValue(s: string, key: FieldKey, part: string): number {
  const low = s.toLowerCase();
  let n: number;
  if (key === 'month' && MONTHS.includes(low)) n = MONTHS.indexOf(low) + 1;
  else if (key === 'dow' && DAYS.includes(low)) n = DAYS.indexOf(low);
  else if (/^\d{1,2}$/.test(s)) n = Number(s);
  else if (/[LW#]/i.test(s) && (key === 'dom' || key === 'dow')) throw new CronError('unsupported', key, part);
  else throw new CronError('badValue', key, part);
  const [lo, hi] = RANGE[key];
  if (n < lo || n > hi) throw new CronError('outOfRange', key, part);
  return n;
}

export function parseField(raw: string, key: FieldKey): CronField {
  const [lo, hi] = RANGE[key];
  const items: CronItem[] = [];
  const set = new Set<number>();
  for (const part of raw.split(',')) {
    if (!part) throw new CronError('badValue', key, raw);
    const [base, stepStr, extra] = part.split('/');
    if (extra !== undefined) throw new CronError('badStep', key, part);
    let step = 1;
    if (stepStr !== undefined) {
      if (!/^\d{1,3}$/.test(stepStr) || Number(stepStr) < 1) throw new CronError('badStep', key, part);
      step = Number(stepStr);
    }
    let from: number;
    let to: number;
    let star = false;
    if (base === '*' || base === '?') {
      if (base === '?' && key !== 'dom' && key !== 'dow') throw new CronError('badValue', key, part);
      from = lo;
      to = key === 'dow' ? 6 : hi;
      star = true;
    } else if (base!.includes('-')) {
      const [a, b, more] = base!.split('-');
      if (more !== undefined || !a || !b) throw new CronError('badRange', key, part);
      from = parseValue(a, key, part);
      to = parseValue(b, key, part);
      if (from > to) throw new CronError('badRange', key, part);
    } else {
      from = parseValue(base!, key, part);
      // "a/n" = từ a đến hết miền giá trị, bước n.
      to = stepStr !== undefined ? (key === 'dow' ? 6 : hi) : from;
    }
    if (step > hi - lo + 1) throw new CronError('badStep', key, part);
    items.push({ from, to, step, star });
    for (let v = from; v <= to; v += step) set.add(key === 'dow' && v === 7 ? 0 : v);
  }
  const values = [...set].sort((a, b) => a - b);
  const size = key === 'dow' ? 7 : hi - lo + 1;
  return { raw, items, values, all: values.length === size, starStart: raw.startsWith('*') || raw.startsWith('?') };
}

export function parseCron(input: string): CronExpr {
  const source = input.trim().replace(/\s+/g, ' ');
  if (!source) throw new CronError('empty');
  let expanded = source;
  let macro: string | null = null;
  if (source.startsWith('@')) {
    const m = source.toLowerCase();
    if (m === '@reboot') throw new CronError('reboot');
    if (!MACROS[m]) throw new CronError('unknownMacro', null, source);
    expanded = MACROS[m]!;
    macro = m;
  }
  const parts = expanded.split(' ');
  if (parts.length === 6 || parts.length === 7) throw new CronError('seconds', null, '', parts.length);
  if (parts.length !== 5) throw new CronError('fieldCount', null, '', parts.length);
  const [minute, hour, dom, month, dow] = parts.map((p, i) => parseField(p, FIELDS[i]!)) as [
    CronField,
    CronField,
    CronField,
    CronField,
    CronField,
  ];
  return { source, expanded, macro, minute, hour, dom, month, dow };
}

// ───────────────────────── Lần chạy tiếp theo ─────────────────────────

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: string): Intl.DateTimeFormat {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    fmtCache.set(tz, f);
  }
  return f;
}

export interface Wall {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
}

/** Giờ địa phương (theo múi giờ tz) của thời điểm `ms`. */
export function wallTime(ms: number, tz: string): Wall & { s: number } {
  const p: Record<string, number> = {};
  for (const x of partsFormatter(tz).formatToParts(new Date(ms))) if (x.type !== 'literal') p[x.type] = Number(x.value);
  return { y: p.year!, mo: p.month!, d: p.day!, h: p.hour! % 24, mi: p.minute!, s: p.second! };
}

function offsetAt(ms: number, tz: string): number {
  const w = wallTime(ms, tz);
  return Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s) - Math.floor(ms / 1000) * 1000;
}

/** Giờ địa phương → thời điểm UTC (ms). null nếu giờ đó không tồn tại (bị nhảy qua khi đổi giờ mùa hè). */
export function wallToUtc(w: Wall, tz: string): number | null {
  const guess = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi);
  let t = guess - offsetAt(guess, tz);
  t = guess - offsetAt(t, tz);
  const back = wallTime(t, tz);
  if (back.y !== w.y || back.mo !== w.mo || back.d !== w.d || back.h !== w.h || back.mi !== w.mi) return null;
  return t;
}

function daysInMonth(y: number, mo: number): number {
  return new Date(Date.UTC(y, mo, 0)).getUTCDate();
}

/** Ngày (theo lịch) có khớp trường ngày/tháng/thứ không. */
export function dayMatches(e: CronExpr, y: number, mo: number, d: number): boolean {
  if (!e.month.values.includes(mo)) return false;
  const domOk = e.dom.values.includes(d);
  const dowOk = e.dow.values.includes(new Date(Date.UTC(y, mo - 1, d)).getUTCDay());
  if (e.dom.starStart || e.dow.starStart) return domOk && dowOk;
  return domOk || dowOk;
}

/** Số ngày tối đa quét tới (đủ để gặp ngày 29/2 kể cả năm nhuận bị bỏ qua như 2100). */
export const MAX_SCAN_DAYS = 366 * 9;

/**
 * `count` lần chạy tiếp theo sau thời điểm `fromMs` (không tính đúng phút hiện tại),
 * theo giờ địa phương của `tz`. Trả mảng thời điểm UTC (ms).
 */
export function nextRuns(e: CronExpr, fromMs: number, tz: string, count = 10): number[] {
  const out: number[] = [];
  const start = wallTime(fromMs, tz);
  const startKey = (((start.y * 13 + start.mo) * 32 + start.d) * 24 + start.h) * 60 + start.mi;
  let y = start.y;
  let mo = start.mo;
  let d = start.d;
  for (let day = 0; day < MAX_SCAN_DAYS && out.length < count; day++) {
    if (dayMatches(e, y, mo, d)) {
      const dayKey = ((y * 13 + mo) * 32 + d) * 24;
      for (const h of e.hour.values) {
        if ((dayKey + h) * 60 + 59 <= startKey) continue;
        for (const mi of e.minute.values) {
          if ((dayKey + h) * 60 + mi <= startKey) continue;
          const t = wallToUtc({ y, mo, d, h, mi }, tz);
          if (t != null && t > fromMs && (out.length === 0 || t > out[out.length - 1]!)) out.push(t);
          if (out.length >= count) return out;
        }
      }
    }
    if (++d > daysInMonth(y, mo)) {
      d = 1;
      if (++mo > 12) {
        mo = 1;
        y++;
      }
    }
  }
  return out;
}

// ───────────────────────── Diễn giải bằng lời ─────────────────────────

export type Lang = 'vi' | 'en';

const W = {
  vi: {
    every: 'mỗi',
    everyMinute: 'mỗi phút',
    days: ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
    months: ['tháng 1', 'tháng 2', 'tháng 3', 'tháng 4', 'tháng 5', 'tháng 6', 'tháng 7', 'tháng 8', 'tháng 9', 'tháng 10', 'tháng 11', 'tháng 12'],
    and: ' và ',
    or: ' hoặc ',
    to: ' đến ',
  },
  en: {
    every: 'every',
    everyMinute: 'every minute',
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    and: ' and ',
    or: ' or ',
    to: ' through ',
  },
} as const;

const pad = (n: number) => String(n).padStart(2, '0');

function joinList(xs: string[], lang: Lang): string {
  if (xs.length <= 1) return xs[0] ?? '';
  return xs.slice(0, -1).join(', ') + W[lang].and + xs[xs.length - 1];
}

/** Diễn giải từng phần tử của một trường bằng lời. */
function describeItems(f: CronField, key: FieldKey, lang: Lang, name: (v: number) => string): string {
  const unit = {
    vi: { minute: 'phút', hour: 'giờ', dom: 'ngày', month: 'tháng', dow: 'ngày' },
    en: { minute: 'minutes', hour: 'hours', dom: 'days', month: 'months', dow: 'days' },
  }[lang][key];
  const parts = f.items.map((it) => {
    const range = `${name(it.from)}${W[lang].to}${name(it.to)}`;
    if (it.step === 1) return it.from === it.to ? name(it.from) : range;
    const stepTxt = lang === 'vi' ? `mỗi ${it.step} ${unit}` : `every ${it.step} ${unit}`;
    if (it.star) return stepTxt;
    return lang === 'vi' ? `${stepTxt} từ ${name(it.from)} đến ${name(it.to)}` : `${stepTxt} from ${name(it.from)} through ${name(it.to)}`;
  });
  return joinList(parts, lang);
}

const single = (f: CronField) => f.items.length === 1 && f.items[0]!.step === 1 && f.items[0]!.from === f.items[0]!.to;
const onlyValues = (f: CronField) => f.items.every((it) => it.step === 1 && it.from === it.to);

function describeTime(e: CronExpr, lang: Lang): string {
  const { minute: m, hour: h } = e;
  const vi = lang === 'vi';
  // Giờ cụ thể: "lúc 08:30", "lúc 08:00, 12:00 và 18:00"
  if (onlyValues(m) && onlyValues(h) && m.values.length * h.values.length <= 8) {
    const times = h.values.flatMap((hh) => m.values.map((mm) => `${pad(hh)}:${pad(mm)}`));
    return (vi ? 'lúc ' : 'at ') + joinList(times, lang);
  }
  let minTxt: string;
  if (m.all) minTxt = W[lang].everyMinute;
  else if (m.items.length === 1 && m.items[0]!.star) minTxt = vi ? `mỗi ${m.items[0]!.step} phút` : `every ${m.items[0]!.step} minutes`;
  else if (onlyValues(m)) minTxt = vi ? `vào phút ${joinList(m.values.map(String), lang)}` : `at minute ${joinList(m.values.map(String), lang)}`;
  else minTxt = vi ? `phút: ${describeItems(m, 'minute', lang, String)}` : `minutes: ${describeItems(m, 'minute', lang, String)}`;
  if (h.all) return single(m) ? (vi ? `vào phút ${m.values[0]} của mỗi giờ` : `at minute ${m.values[0]} past every hour`) : minTxt;
  const hourName = (v: number) => (vi ? `${v} giờ` : `${pad(v)}:00`);
  let hourTxt: string;
  if (h.items.length === 1 && h.items[0]!.star) hourTxt = vi ? `mỗi ${h.items[0]!.step} giờ` : `every ${h.items[0]!.step} hours`;
  else if (onlyValues(h)) hourTxt = vi ? `trong khung ${joinList(h.values.map(hourName), lang)}` : `during the ${joinList(h.values.map(hourName), lang)} hour`;
  else
    hourTxt = vi
      ? `trong các giờ ${describeItems(h, 'hour', lang, (v) => String(v))}`
      : `during hours ${describeItems(h, 'hour', lang, (v) => pad(v))}`;
  if (single(m) && h.items.length === 1 && h.items[0]!.star)
    return vi ? `vào phút ${m.values[0]}, ${hourTxt}` : `at minute ${m.values[0]}, ${hourTxt}`;
  return `${minTxt}, ${hourTxt}`;
}

function describeDays(e: CronExpr, lang: Lang): string {
  const vi = lang === 'vi';
  const dayName = (v: number) => W[lang].days[v % 7]!;
  const domRestricted = !e.dom.all;
  const dowRestricted = !e.dow.all;
  const domStep = e.dom.items.length === 1 && e.dom.items[0]!.star ? e.dom.items[0]!.step : 0;
  const domTxt = domStep
    ? vi
      ? `mỗi ${domStep} ngày trong tháng (tính từ ngày 1)`
      : `every ${domStep} days of the month (starting on day 1)`
    : vi
      ? `ngày ${describeItems(e.dom, 'dom', lang, String)} trong tháng`
      : `day ${describeItems(e.dom, 'dom', lang, String)} of the month`;
  const dowTxt = describeItems(e.dow, 'dow', lang, dayName);
  let txt: string;
  if (!domRestricted && !dowRestricted) txt = vi ? 'mỗi ngày' : 'every day';
  else if (domRestricted && !dowRestricted) txt = domStep ? domTxt : vi ? `vào ${domTxt}` : `on ${domTxt}`;
  else if (!domRestricted && dowRestricted) txt = vi ? `vào ${dowTxt}` : `on ${dowTxt}`;
  else if (e.dom.starStart || e.dow.starStart) txt = vi ? `vào ${domTxt}, nếu là ${dowTxt}` : `on ${domTxt}, if it is ${dowTxt}`;
  else txt = vi ? `vào ${domTxt} hoặc vào ${dowTxt}` : `on ${domTxt} or on ${dowTxt}`;
  if (!e.month.all) {
    const monthName = (v: number) => W[lang].months[v - 1]!;
    txt += vi ? `, trong ${describeItems(e.month, 'month', lang, monthName)}` : `, in ${describeItems(e.month, 'month', lang, monthName)}`;
  }
  return txt;
}

/** Câu diễn giải đầy đủ, VD "Lúc 08:30, vào Thứ Hai đến Thứ Sáu." */
export function explainCron(e: CronExpr, lang: Lang): string {
  const s = `${describeTime(e, lang)}, ${describeDays(e, lang)}.`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Cả trường ngày và thứ đều bị giới hạn → quy tắc "hoặc" (dễ gây nhầm). */
export function usesOrRule(e: CronExpr): boolean {
  return !e.dom.starStart && !e.dow.starStart && !e.dom.all && !e.dow.all;
}
