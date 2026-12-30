/**
 * JSON ↔ CSV (RFC 4180): làm phẳng đối tượng lồng nhau bằng khoá có dấu chấm, trích dẫn đúng chuẩn,
 * phân tích CSV có ô nhiều dòng, dấu nháy kép "" bên trong, tự nhận dấu phân cách.
 */
import { JsonSyntaxError, lineCol, parseJson } from '@/tools/developer/json-formatter/logic';

export type Delimiter = ',' | ';' | '\t';
export const DELIMITERS: Delimiter[] = [',', ';', '\t'];

// ───────────────────────────── JSON → CSV ─────────────────────────────

export interface ToCsvOptions {
  delimiter: Delimiter;
  /** Làm phẳng đối tượng lồng nhau: {"a":{"b":1}} → cột "a.b". Tắt: ô chứa chuỗi JSON. */
  flatten: boolean;
  /** Xuống dòng CRLF (chuẩn RFC 4180, Excel thích) hay LF. */
  crlf?: boolean;
}

export type CsvErrorCode = 'json' | 'notArray' | 'empty' | 'unclosedQuote' | 'badQuote';

export class ConvertError extends Error {
  constructor(
    public code: CsvErrorCode,
    public line = 0,
    public col = 0,
    public detail = '',
  ) {
    super(code);
  }
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

/** Làm phẳng một đối tượng: khoá lồng nhau nối bằng dấu chấm. Mảng giữ nguyên (ghi thành JSON). */
export function flattenObject(obj: Record<string, unknown>, prefix = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (isPlainObject(v) && Object.keys(v).length) flattenObject(v, key, out);
    else out[key] = v;
  }
  return out;
}

function cellText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint') return String(v);
  return JSON.stringify(v);
}

/** Trích dẫn một ô theo RFC 4180: bọc "…" nếu có dấu phân cách, nháy kép, xuống dòng hoặc khoảng trắng đầu/cuối. */
export function quoteCell(s: string, delimiter: string): string {
  if (s === '') return '';
  const needs =
    s.includes(delimiter) || s.includes('"') || s.includes('\n') || s.includes('\r') || /^\s|\s$/.test(s);
  return needs ? `"${s.replace(/"/g, '""')}"` : s;
}

function parseJsonValue(src: string): unknown {
  try {
    return JSON.parse(src) as unknown;
  } catch {
    // Lấy dòng/cột chính xác từ bộ phân tích của công cụ Định dạng JSON.
    try {
      parseJson(src);
    } catch (e) {
      if (e instanceof JsonSyntaxError) {
        const lc = lineCol(src, e.pos);
        throw new ConvertError('json', lc.line, lc.col, e.code);
      }
    }
    throw new ConvertError('json');
  }
}

export interface CsvResult {
  csv: string;
  rows: number;
  columns: string[];
}

export function jsonToCsv(src: string, o: ToCsvOptions): CsvResult {
  if (!src.trim()) throw new ConvertError('empty');
  const data = parseJsonValue(src);
  const list = Array.isArray(data) ? data : isPlainObject(data) ? [data] : null;
  if (!list) throw new ConvertError('notArray');
  const nl = o.crlf === false ? '\n' : '\r\n';

  // Mảng các mảng: ghi thẳng từng hàng (hàng đầu coi là tiêu đề).
  if (list.length && list.every(Array.isArray)) {
    const rows = (list as unknown[][]).map((r) => r.map((c) => quoteCell(cellText(c), o.delimiter)).join(o.delimiter));
    return { csv: rows.join(nl), rows: Math.max(0, list.length - 1), columns: (list[0] as unknown[]).map(cellText) };
  }

  const columns: string[] = [];
  const seen = new Set<string>();
  const records = list.map((item) => {
    const rec: Record<string, unknown> = isPlainObject(item)
      ? o.flatten
        ? flattenObject(item)
        : item
      : { value: item };
    for (const k of Object.keys(rec)) {
      if (!seen.has(k)) {
        seen.add(k);
        columns.push(k);
      }
    }
    return rec;
  });
  const lines = [columns.map((c) => quoteCell(c, o.delimiter)).join(o.delimiter)];
  for (const r of records) lines.push(columns.map((c) => quoteCell(cellText(r[c]), o.delimiter)).join(o.delimiter));
  return { csv: lines.join(nl), rows: records.length, columns };
}

// ───────────────────────────── CSV → JSON ─────────────────────────────

/** Đoán dấu phân cách từ dòng đầu (bỏ qua phần trong nháy kép). */
export function detectDelimiter(src: string): Delimiter {
  const counts: Record<Delimiter, number> = { ',': 0, ';': 0, '\t': 0 };
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (c === '"') q = !q;
    else if (!q && (c === '\n' || c === '\r')) break;
    else if (!q && (c === ',' || c === ';' || c === '\t')) counts[c]++;
  }
  return DELIMITERS.reduce((best, d) => (counts[d] > counts[best] ? d : best), ',' as Delimiter);
}

/** Phân tích CSV theo RFC 4180 → mảng hàng. Ném ConvertError có dòng/cột khi nháy kép sai. */
export function parseCsv(input: string, delimiter: Delimiter): string[][] {
  const src = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let i = 0;
  let line = 1;
  let lineStart = 0;
  const n = src.length;
  let quoted = false;
  let atCellStart = true;
  while (i < n) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i++;
        // Sau dấu nháy đóng chỉ được là phân cách, xuống dòng hoặc hết.
        const nx = src[i];
        if (nx !== undefined && nx !== delimiter && nx !== '\n' && nx !== '\r')
          throw new ConvertError('badQuote', line, i - lineStart + 1);
        continue;
      }
      if (c === '\n') {
        line++;
        lineStart = i + 1;
      }
      cell += c;
      i++;
      continue;
    }
    if (c === '"' && atCellStart) {
      quoted = true;
      atCellStart = false;
      i++;
      continue;
    }
    if (c === delimiter) {
      row.push(cell);
      cell = '';
      atCellStart = true;
      i++;
      continue;
    }
    if (c === '\r' || c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      atCellStart = true;
      i += c === '\r' && src[i + 1] === '\n' ? 2 : 1;
      line++;
      lineStart = i;
      continue;
    }
    cell += c;
    atCellStart = false;
    i++;
  }
  if (quoted) throw new ConvertError('unclosedQuote', line, i - lineStart + 1);
  if (cell !== '' || row.length || !atCellStart) {
    row.push(cell);
    rows.push(row);
  }
  // Bỏ dòng trống hoàn toàn (thường ở cuối file).
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

/** Đoán kiểu: số (không có số 0 ở đầu như 0912… để giữ số điện thoại), true/false, null. */
export function inferValue(s: string): unknown {
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null') return null;
  if (/^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(s)) return Number(s);
  return s;
}

/** Ghép lại đối tượng từ khoá có dấu chấm ("a.b" → {a:{b}}); khoá xung đột được giữ nguyên dạng phẳng. */
export function unflatten(rec: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(rec)) {
    const parts = key.split('.');
    if (parts.length === 1 || parts.some((p) => p === '' || p === '__proto__')) {
      out[key] = v;
      continue;
    }
    let cur: Record<string, unknown> = out;
    let ok = true;
    for (let k = 0; k < parts.length - 1; k++) {
      const p = parts[k]!;
      if (cur[p] === undefined) cur[p] = {};
      if (!isPlainObject(cur[p])) {
        ok = false;
        break;
      }
      cur = cur[p] as Record<string, unknown>;
    }
    const last = parts[parts.length - 1]!;
    if (ok && !(last in cur)) cur[last] = v;
    else out[key] = v;
  }
  return out;
}

export interface ToJsonOptions {
  delimiter: Delimiter | 'auto';
  /** Hàng đầu là tiêu đề → mảng đối tượng; không → mảng các mảng. */
  header: boolean;
  inferTypes: boolean;
  unflatten: boolean;
  indent: number;
}

export interface JsonResult {
  json: string;
  rows: number;
  delimiter: Delimiter;
  /** Số hàng có số cột khác hàng tiêu đề. */
  ragged: number;
}

export function csvToJson(src: string, o: ToJsonOptions): JsonResult {
  if (!src.trim()) throw new ConvertError('empty');
  const delimiter = o.delimiter === 'auto' ? detectDelimiter(src) : o.delimiter;
  const rows = parseCsv(src, delimiter);
  const conv = (s: string) => (o.inferTypes ? inferValue(s) : s);
  let data: unknown[];
  let ragged = 0;
  if (o.header && rows.length) {
    const head = rows[0]!.map((h, i) => h.trim() || `cot_${i + 1}`);
    // Tiêu đề trùng → thêm hậu tố _2, _3…
    const used = new Map<string, number>();
    const keys = head.map((h) => {
      const c = (used.get(h) ?? 0) + 1;
      used.set(h, c);
      return c > 1 ? `${h}_${c}` : h;
    });
    data = rows.slice(1).map((r) => {
      if (r.length !== keys.length) ragged++;
      const rec: Record<string, unknown> = {};
      keys.forEach((k, i) => {
        rec[k] = i < r.length ? conv(r[i]!) : null;
      });
      for (let i = keys.length; i < r.length; i++) rec[`cot_${i + 1}`] = conv(r[i]!);
      return o.unflatten ? unflatten(rec) : rec;
    });
  } else {
    data = rows.map((r) => r.map(conv));
  }
  return { json: JSON.stringify(data, null, o.indent || undefined), rows: data.length, delimiter, ragged };
}
