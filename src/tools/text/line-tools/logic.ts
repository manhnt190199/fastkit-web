/** Thao tác theo dòng: thêm tiền tố/hậu tố, đánh số, nối dòng (kèm nháy — tiện cho SQL IN), tách thành dòng. */

export const splitLinesAll = (s: string): string[] => (s === '' ? [] : s.split(/\r\n|\r|\n/));

/** Hiểu \n, \t, \\ trong ô phân cách (người dùng không gõ được ký tự xuống dòng/tab vào ô một dòng). */
export function unescapeSep(s: string): string {
  return s.replace(/\\(n|t|r|\\)/g, (_, c: string) => (c === 'n' ? '\n' : c === 't' ? '\t' : c === 'r' ? '\r' : '\\'));
}

export interface AffixOptions {
  prefix: string;
  suffix: string;
  /** Bỏ qua dòng trống (không thêm, không đánh số). */
  skipEmpty: boolean;
  number: boolean;
  /** Mẫu số thứ tự, {n} là số. VD "{n}. ", "[{n}] ". */
  numberFormat: string;
  start: number;
  /** Thêm số 0 phía trước để các số cùng độ dài (01, 02 … 10). */
  pad: boolean;
}

export function addAffix(text: string, o: AffixOptions): string {
  const lines = splitLinesAll(text);
  const count = o.skipEmpty ? lines.filter((l) => l.trim() !== '').length : lines.length;
  const width = o.pad ? String(o.start + Math.max(0, count - 1)).length : 0;
  let n = o.start;
  return lines
    .map((l) => {
      if (o.skipEmpty && l.trim() === '') return l;
      let pre = o.prefix;
      if (o.number) {
        const num = String(n++).padStart(width, '0');
        pre = (o.numberFormat.includes('{n}') ? o.numberFormat.replaceAll('{n}', num) : num + o.numberFormat) + pre;
      }
      return pre + l + o.suffix;
    })
    .join('\n');
}

export type Quote = 'none' | 'single' | 'double' | 'backtick';
export const QUOTES: Quote[] = ['none', 'single', 'double', 'backtick'];
const QUOTE_CHAR: Record<Quote, string> = { none: '', single: "'", double: '"', backtick: '`' };

export interface JoinOptions {
  separator: string;
  quote: Quote;
  /** Nhân đôi dấu nháy bên trong giá trị (chuẩn SQL: O'Brien → 'O''Brien'). */
  escapeQuotes: boolean;
  trim: boolean;
  skipEmpty: boolean;
  /** Chuỗi bao ngoài toàn bộ kết quả, VD "(" và ")". */
  open: string;
  close: string;
}

export function joinLines(text: string, o: JoinOptions): string {
  let lines = splitLinesAll(text);
  if (o.trim) lines = lines.map((l) => l.trim());
  if (o.skipEmpty) lines = lines.filter((l) => l.trim() !== '');
  const q = QUOTE_CHAR[o.quote];
  const items = lines.map((l) => (q ? q + (o.escapeQuotes ? l.replaceAll(q, q + q) : l) + q : l));
  return unescapeSep(o.open) + items.join(unescapeSep(o.separator)) + unescapeSep(o.close);
}

export interface SplitOptions {
  separator: string;
  trim: boolean;
  skipEmpty: boolean;
}

export function splitToLines(text: string, o: SplitOptions): string {
  const sep = unescapeSep(o.separator);
  let parts = sep ? text.split(sep) : Array.from(text);
  if (o.trim) parts = parts.map((p) => p.trim());
  if (o.skipEmpty) parts = parts.filter((p) => p !== '');
  return parts.join('\n');
}
