/**
 * Đọc số thành chữ tiếng Việt (dùng BigInt — không giới hạn độ lớn của Number).
 *
 * Quy tắc đọc (theo cách dùng phổ biến trên hoá đơn, chứng từ kế toán):
 *  - 10–19: "mười …" (11 → mười một, 14 → mười bốn, 15 → mười lăm).
 *  - 20–99: "… mươi …"; hàng đơn vị 1 → "mốt" (21 → hai mươi mốt), 4 → "tư" (24 → hai mươi tư),
 *    5 → "lăm" (25 → hai mươi lăm).
 *  - Hàng chục bằng 0 nhưng hàng đơn vị khác 0 sau hàng trăm: "linh" (hoặc "lẻ"): 105 → một trăm linh năm.
 *  - Nhóm 3 chữ số không phải nhóm đầu được đọc đủ hàng trăm: 1.001 → một nghìn không trăm linh một.
 *  - Nhóm toàn số 0 được bỏ qua: 1.000.005 → một triệu không trăm linh năm (không đọc "không nghìn").
 *  - Từ hàng tỷ trở lên lặp "tỷ": 10^12 → một nghìn tỷ, 10^15 → một triệu tỷ, 10^18 → một tỷ tỷ.
 *  - Phần thập phân đọc sau "phẩy".
 */

export interface ReadOptions {
  /** "linh" (mặc định) hay "lẻ" cho hàng chục bằng 0. */
  zeroTens?: 'linh' | 'lẻ';
  /** "nghìn" (mặc định) hay "ngàn". */
  thousand?: 'nghìn' | 'ngàn';
  /** Hậu tố tiền tệ. */
  suffix?: '' | 'đồng' | 'đồng chẵn';
  /** Viết hoa chữ cái đầu (mặc định true). */
  capitalize?: boolean;
}

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

/** Đọc một nhóm 3 chữ số (0–999). `full` = đọc đủ "không trăm" (nhóm không đứng đầu). */
function readTriple(n: number, full: boolean, zeroTens: string): string[] {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  const w: string[] = [];
  if (h > 0 || full) w.push(DIGITS[h]!, 'trăm');
  if (t === 0) {
    if (u > 0) {
      if (h > 0 || full) w.push(zeroTens);
      w.push(DIGITS[u]!);
    }
  } else if (t === 1) {
    w.push('mười');
    if (u === 5) w.push('lăm');
    else if (u > 0) w.push(DIGITS[u]!);
  } else {
    w.push(DIGITS[t]!, 'mươi');
    if (u === 1) w.push('mốt');
    else if (u === 4) w.push('tư');
    else if (u === 5) w.push('lăm');
    else if (u > 0) w.push(DIGITS[u]!);
  }
  return w;
}

/** Đọc số nguyên không âm (BigInt) thành mảng từ. */
function readInteger(n: bigint, zeroTens: string, thousand: string): string[] {
  if (n === 0n) return ['không'];
  // Tách thành các khối 9 chữ số (mỗi khối nhân thêm một chữ "tỷ").
  const chunks: number[] = [];
  let x = n;
  while (x > 0n) {
    chunks.push(Number(x % 1_000_000_000n));
    x /= 1_000_000_000n;
  }
  const words: string[] = [];
  let leading = true;
  for (let k = chunks.length - 1; k >= 0; k--) {
    const chunk = chunks[k]!;
    if (chunk === 0) continue;
    const groups = [Math.floor(chunk / 1_000_000), Math.floor((chunk % 1_000_000) / 1000), chunk % 1000];
    const units = ['triệu', thousand, ''];
    for (let g = 0; g < 3; g++) {
      const v = groups[g]!;
      if (v === 0) continue;
      words.push(...readTriple(v, !leading, zeroTens));
      if (units[g]) words.push(units[g]!);
      leading = false;
    }
    for (let i = 0; i < k; i++) words.push('tỷ');
  }
  return words;
}

/** Đọc phần thập phân: ≤ 3 chữ số và không bắt đầu bằng 0 → đọc như số; còn lại đọc từng chữ số. */
function readFraction(frac: string, zeroTens: string, thousand: string): string[] {
  if (frac.length <= 3 && frac[0] !== '0') return readInteger(BigInt(frac), zeroTens, thousand);
  return Array.from(frac, (d) => DIGITS[Number(d)]!);
}

export interface ParsedNumber {
  negative: boolean;
  integer: bigint;
  /** Chữ số phần thập phân (đã bỏ số 0 cuối), rỗng nếu là số nguyên. */
  fraction: string;
  /** Gợi ý khi cách viết mơ hồ (VD "1,250" hay "12.5"). */
  notes: string[];
}

export class NumberParseError extends Error {
  constructor(public code: 'empty' | 'invalid' | 'groups' | 'tooLong') {
    super(code);
  }
}

export const MAX_INTEGER_DIGITS = 36;

/**
 * Phân tích chuỗi số theo thói quen Việt Nam: dấu chấm phân cách nghìn, dấu phẩy là thập phân.
 * Chấp nhận "1.250.000", "1,250,000", "1250000", "1 250 000", "1.250.000,5", "1,250,000.5".
 */
export function parseVietnameseNumber(input: string): ParsedNumber {
  const notes: string[] = [];
  let s = input.trim().replace(/[\s\u00a0\u2009\u202f_]/g, '');
  if (!s) throw new NumberParseError('empty');
  let negative = false;
  if (/^[-−–]/.test(s)) {
    negative = true;
    s = s.slice(1);
  } else if (s.startsWith('+')) s = s.slice(1);
  if (!/^[0-9.,]+$/.test(s) || !/[0-9]/.test(s)) throw new NumberParseError('invalid');

  let intStr = s;
  let fracStr = '';
  const dots = (s.match(/\./g) ?? []).length;
  const commas = (s.match(/,/g) ?? []).length;
  let thousandSep: '.' | ',' | '' = '';

  if (dots && commas) {
    // Dấu xuất hiện sau cùng là dấu thập phân.
    const decSep = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
    thousandSep = decSep === ',' ? '.' : ',';
    if ((s.match(new RegExp(`\\${decSep}`, 'g')) ?? []).length > 1) throw new NumberParseError('invalid');
    const i = s.lastIndexOf(decSep);
    intStr = s.slice(0, i);
    fracStr = s.slice(i + 1);
    if (decSep === '.') notes.push('commaThousands');
  } else if (dots) {
    if (dots > 1) thousandSep = '.';
    else {
      const [a, b] = s.split('.') as [string, string];
      if (b.length === 3 && /^[1-9]\d{0,2}$/.test(a)) {
        thousandSep = '.';
        notes.push('dotAsThousands');
      } else {
        intStr = a;
        fracStr = b;
        notes.push('dotAsDecimal');
      }
    }
  } else if (commas) {
    if (commas > 1) {
      thousandSep = ',';
      notes.push('commaThousands');
    } else {
      const [a, b] = s.split(',') as [string, string];
      intStr = a;
      fracStr = b;
      if (b.length === 3 && /^[1-9]\d{0,2}$/.test(a)) notes.push('commaAmbiguous');
    }
  }

  if (thousandSep) {
    const groups = intStr.split(thousandSep);
    const ok = groups.every((g, i) => (i === 0 ? /^\d{1,3}$/.test(g) : /^\d{3}$/.test(g)));
    if (!ok) throw new NumberParseError('groups');
    intStr = groups.join('');
  }
  if (!/^\d*$/.test(intStr) || !/^\d*$/.test(fracStr)) throw new NumberParseError('invalid');
  if (!intStr && !fracStr) throw new NumberParseError('invalid');
  intStr = intStr.replace(/^0+(?=\d)/, '') || '0';
  if (intStr.length > MAX_INTEGER_DIGITS) throw new NumberParseError('tooLong');
  fracStr = fracStr.replace(/0+$/, '').slice(0, 12);
  const integer = BigInt(intStr);
  if (integer === 0n && !fracStr) negative = false;
  return { negative, integer, fraction: fracStr, notes };
}

/** Đọc số đã phân tích thành chữ. */
export function readParsed(p: Pick<ParsedNumber, 'negative' | 'integer' | 'fraction'>, opts: ReadOptions = {}): string {
  const zeroTens = opts.zeroTens ?? 'linh';
  const thousand = opts.thousand ?? 'nghìn';
  const words: string[] = [];
  if (p.negative) words.push('âm');
  words.push(...readInteger(p.integer, zeroTens, thousand));
  if (p.fraction) words.push('phẩy', ...readFraction(p.fraction, zeroTens, thousand));
  const suffix = opts.suffix ?? '';
  if (suffix === 'đồng chẵn' && p.fraction) words.push('đồng');
  else if (suffix) words.push(suffix);
  let text = words.join(' ');
  if (opts.capitalize ?? true) text = text.charAt(0).toUpperCase() + text.slice(1);
  return text;
}

/** Tiện ích: đọc trực tiếp từ number | bigint | string. */
export function numberToVietnameseWords(value: number | bigint | string, opts: ReadOptions = {}): string {
  let p: ParsedNumber;
  if (typeof value === 'bigint') p = { negative: value < 0n, integer: value < 0n ? -value : value, fraction: '', notes: [] };
  else if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new NumberParseError('invalid');
    const neg = value < 0;
    const [i, f = ''] = Math.abs(value).toFixed(Number.isInteger(value) ? 0 : 6).split('.');
    p = { negative: neg, integer: BigInt(i!), fraction: f.replace(/0+$/, ''), notes: [] };
  } else p = parseVietnameseNumber(value);
  return readParsed(p, opts);
}

/** Định dạng phần nguyên theo kiểu Việt Nam: 1250000n → "1.250.000". */
export function formatVietnameseInteger(n: bigint): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
