/**
 * Bộ phân tích JSON tự viết (không dùng eval) để:
 *  - chỉ ra lỗi ĐÚNG vị trí (dòng/cột) với thông báo dễ hiểu, giống nhau trên mọi trình duyệt;
 *  - giữ nguyên số nguyên lớn / số thập phân dài (JSON.parse làm tròn 12345678901234567890 → mất chính xác);
 *  - giữ nguyên chuỗi gốc (escape \uXXXX…), khoá trùng.
 * Sau đó in lại theo độ thụt / rút gọn / sắp xếp khoá.
 */

export type JsonNode =
  | { t: 'obj'; entries: { key: string; raw: string; value: JsonNode }[] }
  | { t: 'arr'; items: JsonNode[] }
  | { t: 'str'; raw: string }
  | { t: 'num'; raw: string }
  | { t: 'lit'; raw: 'true' | 'false' | 'null' };

export type JsonErrorCode =
  | 'empty'
  | 'unexpectedEnd'
  | 'unexpectedChar'
  | 'expectedColon'
  | 'expectedCommaOrBrace'
  | 'expectedCommaOrBracket'
  | 'expectedKey'
  | 'trailingComma'
  | 'singleQuote'
  | 'comment'
  | 'controlChar'
  | 'badEscape'
  | 'badNumber'
  | 'extraData'
  | 'tooDeep';

export class JsonSyntaxError extends Error {
  constructor(
    public code: JsonErrorCode,
    /** Vị trí (chỉ số UTF-16) trong chuỗi đầu vào. */
    public pos: number,
    /** Ký tự gặp phải (nếu có). */
    public found = '',
  ) {
    super(code);
  }
}

export const MAX_DEPTH = 500;

export function parseJson(src: string): JsonNode {
  let i = 0;
  const n = src.length;
  const fail = (code: JsonErrorCode, pos = i): never => {
    throw new JsonSyntaxError(code, pos, pos < n ? String.fromCodePoint(src.codePointAt(pos)!) : '');
  };
  const ws = () => {
    for (;;) {
      const c = src.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13) i++;
      else if (c === 0xfeff && i === 0)
        i++; // BOM đầu chuỗi
      else break;
    }
  };
  const unexpected = (): never => {
    if (i >= n) fail('unexpectedEnd');
    const c = src[i];
    if (c === "'") fail('singleQuote');
    if (c === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) fail('comment');
    return fail('unexpectedChar');
  };

  const parseString = (): string => {
    // src[i] === '"'
    const start = ++i;
    for (;;) {
      if (i >= n) fail('unexpectedEnd');
      const c = src.charCodeAt(i);
      if (c === 34) break; // "
      if (c < 0x20) fail('controlChar');
      if (c === 92) {
        // \
        const e = src[i + 1];
        if (e === undefined) fail('unexpectedEnd', i + 1);
        if (e === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) fail('badEscape', i);
          i += 6;
        } else if ('"\\/bfnrt'.includes(e!)) i += 2;
        else fail('badEscape', i);
        continue;
      }
      i++;
    }
    const raw = src.slice(start, i);
    i++; // bỏ " đóng
    return raw;
  };

  const parseNumber = (): string => {
    const start = i;
    if (src[i] === '-') i++;
    if (src[i] === '0') i++;
    else if (src[i]! >= '1' && src[i]! <= '9') while (src[i]! >= '0' && src[i]! <= '9') i++;
    else fail('badNumber', start);
    if (src[i] === '.') {
      i++;
      if (!(src[i]! >= '0' && src[i]! <= '9')) fail('badNumber', start);
      while (src[i]! >= '0' && src[i]! <= '9') i++;
    }
    if (src[i] === 'e' || src[i] === 'E') {
      i++;
      if (src[i] === '+' || src[i] === '-') i++;
      if (!(src[i]! >= '0' && src[i]! <= '9')) fail('badNumber', start);
      while (src[i]! >= '0' && src[i]! <= '9') i++;
    }
    // Số dính liền chữ (VD 01, 1a) → báo lỗi tại đó
    if (i < n && /[0-9A-Za-z_.]/.test(src[i]!)) fail('badNumber', start);
    return src.slice(start, i);
  };

  const parseValue = (depth: number): JsonNode => {
    if (depth > MAX_DEPTH) fail('tooDeep');
    ws();
    const c = src[i];
    if (c === '{') {
      i++;
      const entries: { key: string; raw: string; value: JsonNode }[] = [];
      ws();
      if (src[i] === '}') {
        i++;
        return { t: 'obj', entries };
      }
      for (;;) {
        ws();
        if (src[i] !== '"') {
          if (src[i] === '}' && entries.length) fail('trailingComma');
          if (i >= n) fail('unexpectedEnd');
          if (src[i] === "'") fail('singleQuote');
          if (src[i] === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) fail('comment');
          fail('expectedKey');
        }
        const raw = parseString();
        ws();
        if (src[i] !== ':') {
          if (i >= n) fail('unexpectedEnd');
          fail('expectedColon');
        }
        i++;
        const value = parseValue(depth + 1);
        entries.push({ key: decodeKey(raw), raw, value });
        ws();
        if (src[i] === ',') {
          i++;
          continue;
        }
        if (src[i] === '}') {
          i++;
          return { t: 'obj', entries };
        }
        if (i >= n) fail('unexpectedEnd');
        if (src[i] === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) fail('comment');
        fail('expectedCommaOrBrace');
      }
    }
    if (c === '[') {
      i++;
      const items: JsonNode[] = [];
      ws();
      if (src[i] === ']') {
        i++;
        return { t: 'arr', items };
      }
      for (;;) {
        ws();
        if (src[i] === ']' && items.length) fail('trailingComma');
        items.push(parseValue(depth + 1));
        ws();
        if (src[i] === ',') {
          i++;
          continue;
        }
        if (src[i] === ']') {
          i++;
          return { t: 'arr', items };
        }
        if (i >= n) fail('unexpectedEnd');
        if (src[i] === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) fail('comment');
        fail('expectedCommaOrBracket');
      }
    }
    if (c === '"') return { t: 'str', raw: parseString() };
    if (c === '-' || (c !== undefined && c >= '0' && c <= '9')) return { t: 'num', raw: parseNumber() };
    for (const lit of ['true', 'false', 'null'] as const) {
      if (src.startsWith(lit, i)) {
        i += lit.length;
        if (i < n && /[A-Za-z0-9_]/.test(src[i]!)) fail('unexpectedChar');
        return { t: 'lit', raw: lit };
      }
    }
    return unexpected();
  };

  ws();
  if (i >= n) fail('empty', 0);
  const root = parseValue(0);
  ws();
  if (i < n) {
    if (src[i] === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) fail('comment');
    fail('extraData');
  }
  return root;
}

/** Giải mã khoá (đã được kiểm tra hợp lệ) để sắp xếp. JSON.parse chỉ phân tích, không thực thi mã. */
function decodeKey(raw: string): string {
  return raw.includes('\\') ? (JSON.parse(`"${raw}"`) as string) : raw;
}

export type Indent = '2' | '4' | 'tab';

export interface PrintOptions {
  /** null = rút gọn (minify). */
  indent: Indent | null;
  sortKeys?: boolean;
}

export function printJson(node: JsonNode, o: PrintOptions): string {
  const unit = o.indent === null ? '' : o.indent === 'tab' ? '\t' : ' '.repeat(Number(o.indent));
  const out: string[] = [];
  const coll = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const walk = (x: JsonNode, pad: string) => {
    switch (x.t) {
      case 'str':
        out.push('"', x.raw, '"');
        return;
      case 'num':
      case 'lit':
        out.push(x.raw);
        return;
      case 'arr': {
        if (!x.items.length) return void out.push('[]');
        const inner = pad + unit;
        out.push('[');
        x.items.forEach((it, k) => {
          if (k) out.push(',');
          if (unit) out.push('\n', inner);
          walk(it, inner);
        });
        if (unit) out.push('\n', pad);
        out.push(']');
        return;
      }
      case 'obj': {
        if (!x.entries.length) return void out.push('{}');
        const inner = pad + unit;
        const entries = o.sortKeys ? x.entries.slice().sort((a, b) => coll(a.key, b.key)) : x.entries;
        out.push('{');
        entries.forEach((e, k) => {
          if (k) out.push(',');
          if (unit) out.push('\n', inner);
          out.push('"', e.raw, '"', unit ? ': ' : ':');
          walk(e.value, inner);
        });
        if (unit) out.push('\n', pad);
        out.push('}');
        return;
      }
    }
  };
  walk(node, '');
  return out.join('');
}

/** Đổi vị trí (chỉ số UTF-16) → dòng/cột (bắt đầu từ 1; cột tính theo ký tự Unicode). */
export function lineCol(src: string, pos: number): { line: number; col: number; lineText: string } {
  let line = 1;
  let lineStart = 0;
  for (let k = 0; k < pos && k < src.length; k++) {
    if (src.charCodeAt(k) === 10) {
      line++;
      lineStart = k + 1;
    }
  }
  let lineEnd = src.indexOf('\n', lineStart);
  if (lineEnd < 0) lineEnd = src.length;
  const col = Array.from(src.slice(lineStart, Math.min(pos, src.length))).length + 1;
  return { line, col, lineText: src.slice(lineStart, lineEnd).replace(/\r$/, '') };
}

export function utf8Bytes(s: string): number {
  return new TextEncoder().encode(s).length;
}

export type FormatResult =
  | { ok: true; output: string }
  | { ok: false; code: JsonErrorCode; line: number; col: number; found: string; lineText: string };

export function formatJson(src: string, o: PrintOptions): FormatResult {
  try {
    return { ok: true, output: printJson(parseJson(src), o) };
  } catch (e) {
    if (!(e instanceof JsonSyntaxError)) throw e;
    const lc = lineCol(src, e.pos);
    return { ok: false, code: e.code, found: e.found, ...lc };
  }
}

/** Cắt đoạn dòng quanh vị trí lỗi (dòng JSON rút gọn có thể dài hàng MB). Trả về đoạn + vị trí dấu ^. */
export function excerpt(lineText: string, col: number, radius = 40): { text: string; caret: number } {
  const chars = Array.from(lineText);
  const idx = col - 1;
  const start = Math.max(0, idx - radius);
  const end = Math.min(chars.length, idx + radius);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < chars.length ? '…' : '';
  return {
    text: prefix + chars.slice(start, end).join('').replace(/\t/g, ' ') + suffix,
    caret: idx - start + prefix.length,
  };
}
