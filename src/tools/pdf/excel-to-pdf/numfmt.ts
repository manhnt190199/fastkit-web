/**
 * Định dạng giá trị ô theo mã định dạng số của Excel (phần thường gặp): General, 0 / 0.00 / #,##0, phần trăm,
 * khoa học (E+), tiền tệ [$₫-42A], màu [Red], nhiều phần (dương;âm;0;chữ), điều kiện [>=100], ngày giờ
 * (yyyy mm dd hh:mm:ss AM/PM, [h]:mm), chữ "…" và \x. Hàm thuần — test được trong Node.
 * Dấu phân cách hàng nghìn / thập phân theo lựa chọn (1.234,5 kiểu Việt Nam hoặc 1,234.5 kiểu Mỹ).
 */
import { LOCALE_DATE, LOCALE_DATETIME, type CellValue, type RGB } from './xlsx';

export interface FormatOptions {
  /** Dấu thập phân và dấu nhóm nghìn khi hiển thị. */
  decimal: string;
  group: string;
  date1904: boolean;
  /** Ngôn ngữ tên tháng/thứ và kiểu ngày ngắn (dd/mm/yyyy hay m/d/yyyy). */
  lang: 'vi' | 'en';
}

export interface Formatted {
  text: string;
  color?: RGB;
  /** Số/ngày → mặc định căn phải. */
  numeric: boolean;
}

const COLORS: Record<string, RGB> = {
  black: [0, 0, 0],
  white: [255, 255, 255],
  red: [255, 0, 0],
  green: [0, 128, 0],
  blue: [0, 0, 255],
  yellow: [255, 255, 0],
  magenta: [255, 0, 255],
  cyan: [0, 255, 255],
};

/** Tách các phần theo ";" (bỏ qua ";" trong "…", sau \ hoặc trong […]). */
export function splitSections(code: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  let br = false;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i]!;
    if (ch === '\\' && !q) {
      cur += ch + (code[i + 1] ?? '');
      i++;
      continue;
    }
    if (ch === '"') q = !q;
    else if (!q && ch === '[') br = true;
    else if (!q && ch === ']') br = false;
    if (ch === ';' && !q && !br) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

type Tok =
  | { k: 'lit'; v: string }
  | { k: 'ph'; v: '0' | '#' | '?' }
  | { k: 'dot' }
  | { k: 'comma' }
  | { k: 'pct' }
  | { k: 'exp'; sign: '+' | '-' }
  | { k: 'at' }
  | { k: 'date'; v: string }
  | { k: 'ampm'; v: string }
  | { k: 'elapsed'; v: string }
  | { k: 'gen' };

interface Section {
  toks: Tok[];
  color?: RGB;
  cond?: { op: string; n: number };
  isDate: boolean;
  vnLocale: boolean;
}

/** Phân tích một phần của mã định dạng thành token. */
export function parseSection(src: string): Section {
  const toks: Tok[] = [];
  let color: RGB | undefined;
  let cond: Section['cond'];
  let isDate = false;
  let vnLocale = false;
  const lower = src.toLowerCase();
  let i = 0;
  const lit = (v: string) => {
    const last = toks[toks.length - 1];
    if (last && last.k === 'lit') last.v += v;
    else toks.push({ k: 'lit', v });
  };
  while (i < src.length) {
    const ch = src[i]!;
    const lc = lower[i]!;
    if (ch === '"') {
      const e = src.indexOf('"', i + 1);
      lit(src.slice(i + 1, e < 0 ? src.length : e));
      i = e < 0 ? src.length : e + 1;
    } else if (ch === '\\') {
      lit(src[i + 1] ?? '');
      i += 2;
    } else if (ch === '_') {
      lit(' ');
      i += 2;
    } else if (ch === '*') {
      i += 2; // ký tự lặp lấp đầy ô — bỏ
    } else if (ch === '[') {
      const e = src.indexOf(']', i);
      const inner = src.slice(i + 1, e < 0 ? src.length : e);
      const il = inner.toLowerCase();
      i = e < 0 ? src.length : e + 1;
      if (COLORS[il]) color = COLORS[il];
      else if (/^(h+|m+|s+)$/.test(il)) {
        toks.push({ k: 'elapsed', v: il });
        isDate = true;
      } else if (/^(<=|>=|<>|<|>|=)/.test(inner)) {
        const m = /^(<=|>=|<>|<|>|=)\s*(-?[\d.]+)/.exec(inner);
        if (m) cond = { op: m[1]!, n: Number(m[2]) };
      } else if (inner.startsWith('$')) {
        // [$₫-42A] → ký hiệu "₫"; [$-42A] → chỉ là mã vùng
        const dash = inner.indexOf('-');
        const sym = inner.slice(1, dash < 0 ? undefined : dash);
        const loc = dash < 0 ? '' : inner.slice(dash + 1).toLowerCase();
        if (/(^|[^0-9a-f])42a$|vi/.test(loc)) vnLocale = true;
        if (sym) lit(sym);
      }
    } else if (ch === '0' || ch === '#' || ch === '?') {
      toks.push({ k: 'ph', v: ch });
      i++;
    } else if (ch === '.') {
      // ".0" sau giây là phần lẻ của giây — xử lý như chữ số khi là ngày
      toks.push({ k: 'dot' });
      i++;
    } else if (ch === ',') {
      toks.push({ k: 'comma' });
      i++;
    } else if (ch === '%') {
      toks.push({ k: 'pct' });
      i++;
    } else if (lc === 'e' && (src[i + 1] === '+' || src[i + 1] === '-') && toks.some((t) => t.k === 'ph')) {
      toks.push({ k: 'exp', sign: src[i + 1] as '+' | '-' });
      i += 2;
    } else if (ch === '@') {
      toks.push({ k: 'at' });
      i++;
    } else if (lower.startsWith('general', i)) {
      toks.push({ k: 'gen' });
      i += 7;
    } else if (lower.startsWith('am/pm', i)) {
      toks.push({ k: 'ampm', v: src.slice(i, i + 5) });
      isDate = true;
      i += 5;
    } else if (lower.startsWith('a/p', i)) {
      toks.push({ k: 'ampm', v: src.slice(i, i + 3) });
      isDate = true;
      i += 3;
    } else if ('ymdhs'.includes(lc)) {
      let j = i;
      while (j < src.length && lower[j] === lc) j++;
      toks.push({ k: 'date', v: lower.slice(i, j) });
      isDate = true;
      i = j;
    } else {
      lit(ch);
      i++;
    }
  }
  return { toks, color, cond, isDate, vnLocale };
}

/* ───────────── Số ───────────── */

/** Làm tròn chính xác theo số chữ số thập phân (tránh lỗi 1.005 → 1.00). */
function roundTo(v: number, d: number): number {
  if (d > 15) return v;
  return Number(Math.round(Number(`${v}e${d}`)) + `e-${d}`);
}

function groupDigits(int: string, sep: string): string {
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/** Định dạng kiểu "General" của Excel (≈ 11 chữ số có nghĩa). */
export function formatGeneral(v: number, o: Pick<FormatOptions, 'decimal'>): string {
  if (!Number.isFinite(v)) return '#NUM!';
  if (v === 0) return '0';
  const a = Math.abs(v);
  let s: string;
  if (a >= 1e11 || a < 1e-5) {
    const [m, e] = v.toExponential(5).split('e');
    const mant = m!.replace(/\.?0+$/, '');
    const ex = Number(e);
    s = `${mant}E${ex < 0 ? '-' : '+'}${String(Math.abs(ex)).padStart(2, '0')}`;
  } else {
    const digits = Math.max(0, 10 - Math.floor(Math.log10(a)));
    s = String(roundTo(v, Math.min(digits, 15)));
    if (/e/i.test(s)) s = v.toFixed(Math.min(digits, 20)).replace(/\.?0+$/, '');
  }
  return s.replace('.', o.decimal);
}

function formatNumberSection(v: number, sec: Section, o: FormatOptions, autoMinus: boolean): string {
  const toks = sec.toks;
  const firstPh = toks.findIndex((t) => t.k === 'ph');
  if (firstPh < 0) {
    // Không có chỗ số: chỉ in chữ (VD phần số 0 là "-") hoặc "General" kèm chữ
    const g = formatGeneral(autoMinus ? v : Math.abs(v), o);
    return toks.map((t) => (t.k === 'lit' ? t.v : t.k === 'pct' ? '%' : t.k === 'gen' ? g : '')).join('');
  }
  let lastPh = -1;
  toks.forEach((t, i) => {
    if (t.k === 'ph') lastPh = i;
  });
  const expIdx = toks.findIndex((t) => t.k === 'exp');
  const numEnd = expIdx >= 0 ? expIdx : lastPh;
  const pctCount = toks.filter((t) => t.k === 'pct').length;

  // Phần số (trước số mũ): chỗ số nguyên, dấu chấm, chỗ số thập phân
  let intZeros = 0;
  let decZeros = 0;
  let decMax = 0;
  let seenDot = false;
  let grouping = false;
  let scale = 0;
  for (let i = firstPh; i <= numEnd; i++) {
    const t = toks[i]!;
    if (t.k === 'dot') seenDot = true;
    else if (t.k === 'ph') {
      if (seenDot) {
        decMax++;
        if (t.v === '0') decZeros++;
      } else if (t.v === '0') intZeros++;
    } else if (t.k === 'comma' && !seenDot) {
      // Dấu phẩy giữa các chỗ số = nhóm nghìn; ngay trước dấu chấm = chia 1000
      let phAfter = false;
      for (let j = i + 1; j <= numEnd; j++) {
        const x = toks[j]!;
        if (x.k === 'dot') break;
        if (x.k === 'ph') {
          phAfter = true;
          break;
        }
      }
      if (phAfter) grouping = true;
      else scale++;
    }
  }
  // Dấu phẩy ngay sau chữ số cuối (trước phần thập phân/hết): chia 1000
  for (let i = numEnd + 1; i < toks.length && toks[i]!.k === 'comma'; i++) scale++;

  let x = (Math.abs(v) * Math.pow(100, pctCount)) / Math.pow(1000, scale);
  let expText = '';
  if (expIdx >= 0) {
    const expDigits = toks.slice(expIdx + 1).filter((t) => t.k === 'ph').length || 1;
    let e = x === 0 ? 0 : Math.floor(Math.log10(x));
    // Kiểu kỹ thuật ##0.0E+0: số mũ là bội của số chỗ số nguyên
    const intPlaces = toks.slice(firstPh, numEnd).filter((t) => t.k === 'ph').length - decMax;
    if (intPlaces > 1 && toks[firstPh]?.k === 'ph' && (toks[firstPh] as { v: string }).v === '#')
      e = Math.floor(e / intPlaces) * intPlaces;
    x = x / Math.pow(10, e);
    if (roundTo(x, decMax) >= 10 && intPlaces <= 1) {
      x /= 10;
      e++;
    }
    const sign = e < 0 ? '-' : (toks[expIdx] as { sign: string }).sign === '+' ? '+' : '';
    expText = `E${sign}${String(Math.abs(e)).padStart(expDigits, '0')}`;
  }

  const r = roundTo(x, decMax);
  let [ip, dp = ''] = r.toFixed(decMax).split('.');
  // Bỏ số 0 cuối phần thập phân với chỗ "#"
  while (dp.length > decZeros && dp.endsWith('0')) dp = dp.slice(0, -1);
  if (ip === '0' && intZeros === 0) ip = '';
  if (ip!.length < intZeros) ip = ip!.padStart(intZeros, '0');
  if (grouping) ip = groupDigits(ip!, o.group);
  let num = ip! + (dp.length ? o.decimal + dp : '');
  if (!num) num = intZeros || decZeros ? '0' : '';
  const negative = v < 0 && autoMinus && r !== 0;

  const prefix = toks
    .slice(0, firstPh)
    .map((t) => (t.k === 'lit' ? t.v : t.k === 'pct' ? '%' : ''))
    .join('');
  const tailStart = expIdx >= 0 ? expIdx + 1 : lastPh + 1;
  const suffix = toks
    .slice(tailStart)
    .map((t) => (t.k === 'lit' ? t.v : t.k === 'pct' ? '%' : ''))
    .join('');
  return (negative ? '-' : '') + prefix + num + expText + suffix;
}

/* ───────────── Ngày giờ ───────────── */

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const DAYS_VI_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export interface DateParts {
  y: number;
  m: number;
  d: number;
  wd: number;
  H: number;
  M: number;
  S: number;
  /** Phần nghìn giây. */
  ms: number;
}

/** Số sê-ri ngày Excel → các thành phần ngày giờ (UTC, không múi giờ). */
export function serialToParts(serial: number, date1904: boolean): DateParts | null {
  if (!Number.isFinite(serial) || serial < 0 || serial > 2_958_466) return null;
  let days = Math.floor(serial);
  let frac = serial - days;
  // Làm tròn đến mili giây để 0.99999999 không thành 23:59:59.999
  let msTotal = Math.round(frac * 86_400_000);
  if (msTotal >= 86_400_000) {
    days++;
    msTotal -= 86_400_000;
  }
  frac = msTotal;
  let epoch: number;
  if (date1904) epoch = Date.UTC(1904, 0, 1);
  else {
    // Excel coi 1900 là năm nhuận (ngày 60 = 29/02/1900 không có thật)
    if (days === 60) return { y: 1900, m: 2, d: 29, wd: 3, H: 0, M: 0, S: 0, ms: 0 };
    if (days < 60) days += 1;
    epoch = Date.UTC(1899, 11, 30);
  }
  const dt = new Date(epoch + days * 86_400_000);
  const H = Math.floor(frac / 3_600_000);
  const M = Math.floor((frac % 3_600_000) / 60_000);
  const S = Math.floor((frac % 60_000) / 1000);
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
    wd: dt.getUTCDay(),
    H,
    M,
    S,
    ms: frac % 1000,
  };
}

function formatDateSection(serial: number, sec: Section, o: FormatOptions): string {
  const p = serialToParts(serial, o.date1904);
  if (!p) return '#'.repeat(8);
  const vi = sec.vnLocale || o.lang === 'vi';
  const toks = sec.toks;
  const hasAmPm = toks.some((t) => t.k === 'ampm');
  // Số chữ số phần lẻ của giây (ss.0 / ss.00)
  let out = '';
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]!;
    if (t.k === 'lit') out += t.v;
    else if (t.k === 'ampm') {
      const pm = p.H >= 12;
      out += t.v.length === 3 ? (pm ? 'P' : 'A') : pm ? 'PM' : 'AM';
    } else if (t.k === 'elapsed') {
      const total = serial * 86_400;
      const c = t.v[0];
      const n = c === 'h' ? Math.floor(total / 3600) : c === 'm' ? Math.floor(total / 60) : Math.floor(total);
      out += String(n).padStart(t.v.length, '0');
    } else if (t.k === 'date') {
      const v = t.v;
      const c = v[0];
      if (c === 'y') out += v.length <= 2 ? String(p.y % 100).padStart(2, '0') : String(p.y);
      else if (c === 'd') {
        if (v.length === 1) out += String(p.d);
        else if (v.length === 2) out += String(p.d).padStart(2, '0');
        else if (v.length === 3) out += vi ? DAYS_VI_SHORT[p.wd] : DAYS_EN[p.wd]!.slice(0, 3);
        else out += vi ? DAYS_VI[p.wd] : DAYS_EN[p.wd];
      } else if (c === 'h') {
        const h = hasAmPm ? p.H % 12 || 12 : p.H;
        out += v.length >= 2 ? String(h).padStart(2, '0') : String(h);
      } else if (c === 's') {
        out += v.length >= 2 ? String(p.S).padStart(2, '0') : String(p.S);
        // phần lẻ giây: dấu chấm + các số 0 ngay sau
        if (toks[i + 1]?.k === 'dot') {
          let j = i + 2;
          let n = 0;
          while (toks[j]?.k === 'ph') {
            n++;
            j++;
          }
          if (n) {
            out +=
              o.decimal +
              String(Math.floor(p.ms / Math.pow(10, 3 - Math.min(3, n)))).padStart(Math.min(3, n), '0');
            i = j - 1;
          }
        }
      } else if (c === 'm') {
        // "m" là PHÚT nếu đứng ngay sau giờ hoặc ngay trước giây
        const prev = prevDateTok(toks, i);
        const next = nextDateTok(toks, i);
        const minute = v.length <= 2 && (prev?.[0] === 'h' || next?.[0] === 's' || prev === '[h]');
        if (minute) out += v.length === 2 ? String(p.M).padStart(2, '0') : String(p.M);
        else if (v.length === 1) out += String(p.m);
        else if (v.length === 2) out += String(p.m).padStart(2, '0');
        else if (v.length === 3) out += vi ? `thg ${p.m}` : MONTHS_EN[p.m - 1]!.slice(0, 3);
        else if (v.length === 5) out += vi ? String(p.m) : MONTHS_EN[p.m - 1]![0];
        else out += vi ? `tháng ${p.m}` : MONTHS_EN[p.m - 1];
      }
    } else if (t.k === 'ph') out += t.v === '0' ? '0' : '';
    else if (t.k === 'dot') out += '.';
    else if (t.k === 'comma') out += ',';
    else if (t.k === 'pct') out += '%';
  }
  return out;
}

function prevDateTok(toks: Tok[], i: number): string | undefined {
  for (let j = i - 1; j >= 0; j--) {
    const t = toks[j]!;
    if (t.k === 'date') return t.v;
    if (t.k === 'elapsed') return t.v[0] === 'h' ? '[h]' : t.v;
  }
  return undefined;
}

function nextDateTok(toks: Tok[], i: number): string | undefined {
  for (let j = i + 1; j < toks.length; j++) {
    const t = toks[j]!;
    if (t.k === 'date') return t.v;
    if (t.k === 'elapsed') return t.v;
  }
  return undefined;
}

/* ───────────── Chọn phần + định dạng ───────────── */

const cache = new Map<string, Section[]>();

function sectionsOf(code: string): Section[] {
  let s = cache.get(code);
  if (!s) {
    s = splitSections(code).map(parseSection);
    if (cache.size > 500) cache.clear();
    cache.set(code, s);
  }
  return s;
}

function condOk(c: { op: string; n: number }, v: number): boolean {
  switch (c.op) {
    case '<':
      return v < c.n;
    case '<=':
      return v <= c.n;
    case '>':
      return v > c.n;
    case '>=':
      return v >= c.n;
    case '=':
      return v === c.n;
    case '<>':
      return v !== c.n;
  }
  return false;
}

/** Mã định dạng thực tế (thay mã ngày ngắn theo ngôn ngữ). */
export function resolveCode(code: string, lang: 'vi' | 'en'): string {
  if (code === LOCALE_DATE) return lang === 'vi' ? 'dd/mm/yyyy' : 'm/d/yyyy';
  if (code === LOCALE_DATETIME) return lang === 'vi' ? 'dd/mm/yyyy h:mm' : 'm/d/yyyy h:mm';
  return code;
}

export function formatNumberValue(v: number, rawCode: string, o: FormatOptions): Formatted {
  const code = resolveCode(rawCode, o.lang);
  if (!code || /^general$/i.test(code.trim())) return { text: formatGeneral(v, o), numeric: true };
  const secs = sectionsOf(code);
  let sec: Section;
  let autoMinus = true;
  const hasCond = secs.some((s) => s.cond);
  if (hasCond) {
    if (secs[0]?.cond && condOk(secs[0].cond, v)) sec = secs[0];
    else if (secs[1]?.cond && condOk(secs[1].cond, v)) sec = secs[1];
    else sec = secs[secs[1]?.cond ? 2 : 1] ?? secs[0]!;
    // Phần có điều kiện tự quyết dấu; phần mặc định giữ dấu trừ
    autoMinus = !sec.cond || sec.cond.n >= 0;
  } else if (secs.length === 1 || v > 0) {
    sec = secs[0]!;
  } else if (v < 0) {
    sec = secs[1]!;
    autoMinus = false;
  } else sec = secs[2] ?? secs[0]!;
  // Phần chỉ có "@" hoặc trống → dùng General
  if (sec.toks.length === 0) return { text: '', color: sec.color, numeric: true };
  if (secs.length === 1 && sec.toks.length === 1 && sec.toks[0]!.k === 'gen')
    return { text: formatGeneral(v, o), color: sec.color, numeric: true };
  if (sec.isDate) return { text: formatDateSection(v, sec, o), color: sec.color, numeric: true };
  if (!sec.toks.some((t) => t.k === 'ph') && sec.toks.some((t) => t.k === 'at'))
    return { text: formatGeneral(v, o), color: sec.color, numeric: true };
  return { text: formatNumberSection(v, sec, o, autoMinus), color: sec.color, numeric: true };
}

/** Định dạng chữ theo phần thứ 4 (hoặc phần duy nhất có "@"). */
export function formatTextValue(s: string, rawCode: string): Formatted {
  const code = rawCode;
  if (!code || code.indexOf('@') < 0 || code === '@') return { text: s, numeric: false };
  const secs = sectionsOf(code);
  const sec = secs.length >= 4 ? secs[3]! : secs.find((x) => x.toks.some((t) => t.k === 'at'));
  if (!sec) return { text: s, numeric: false };
  const text = sec.toks.map((t) => (t.k === 'at' ? s : t.k === 'lit' ? t.v : '')).join('');
  return { text, color: sec.color, numeric: false };
}

/** Định dạng một giá trị ô bất kỳ. */
export function formatValue(value: CellValue | undefined, code: string, o: FormatOptions): Formatted {
  if (!value) return { text: '', numeric: false };
  switch (value.t) {
    case 'n':
      return formatNumberValue(value.v, code, o);
    case 's':
      return formatTextValue(value.v, code);
    case 'b':
      return { text: value.v ? 'TRUE' : 'FALSE', numeric: false };
    case 'e':
      return { text: value.v, numeric: false };
  }
}
