/**
 * Định dạng XML bằng bộ tách token tự viết (không đụng tới DOM trang):
 * làm đẹp với thụt lề, rút gọn, bỏ chú thích. Kiểm tra cấu trúc thẻ (mở/đóng khớp nhau)
 * và báo dòng/cột. Việc kiểm tra đầy đủ theo chuẩn XML do DOMParser đảm nhận (xem Tool.tsx).
 */

export type TokenType = 'decl' | 'pi' | 'comment' | 'cdata' | 'doctype' | 'open' | 'close' | 'self' | 'text';

export interface Token {
  type: TokenType;
  raw: string;
  /** Tên thẻ (open/close/self). */
  name?: string;
  pos: number;
}

export type XmlErrorCode =
  | 'empty'
  | 'unclosedComment'
  | 'unclosedCdata'
  | 'unclosedTag'
  | 'unclosedPi'
  | 'badTag'
  | 'mismatch'
  | 'unexpectedClose'
  | 'unclosedElement'
  | 'noRoot'
  | 'multipleRoots'
  | 'textOutside';

export class XmlError extends Error {
  constructor(
    public code: XmlErrorCode,
    public pos: number,
    /** Tên thẻ liên quan (nếu có). */
    public tag = '',
    public expected = '',
  ) {
    super(code);
  }
}

const NAME_RE = /^[A-Za-z_:\u00C0-\uFFFF][-A-Za-z0-9_:.\u00B7\u00C0-\uFFFF]*/;

/** Tìm dấu ">" kết thúc thẻ, bỏ qua ">" nằm trong giá trị thuộc tính có nháy. */
function tagEnd(s: string, from: number): number {
  let q = '';
  for (let i = from; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = '';
    } else if (c === '"' || c === "'") q = c;
    else if (c === '>') return i;
    else if (c === '<') return -1;
  }
  return -1;
}

/** Tìm ">" kết thúc DOCTYPE, có thể có phần khai báo nội bộ [ … ]. */
function doctypeEnd(s: string, from: number): number {
  let depth = 0;
  let q = '';
  for (let i = from; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = '';
    } else if (c === '"' || c === "'") q = c;
    else if (c === '[') depth++;
    else if (c === ']') depth--;
    else if (c === '>' && depth <= 0) return i;
  }
  return -1;
}

export function tokenize(s: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const lt = s.indexOf('<', i);
    if (lt < 0) {
      out.push({ type: 'text', raw: s.slice(i), pos: i });
      break;
    }
    if (lt > i) out.push({ type: 'text', raw: s.slice(i, lt), pos: i });
    i = lt;
    if (s.startsWith('<!--', i)) {
      const e = s.indexOf('-->', i + 4);
      if (e < 0) throw new XmlError('unclosedComment', i);
      out.push({ type: 'comment', raw: s.slice(i, e + 3), pos: i });
      i = e + 3;
    } else if (s.startsWith('<![CDATA[', i)) {
      const e = s.indexOf(']]>', i + 9);
      if (e < 0) throw new XmlError('unclosedCdata', i);
      out.push({ type: 'cdata', raw: s.slice(i, e + 3), pos: i });
      i = e + 3;
    } else if (s.startsWith('<?', i)) {
      const e = s.indexOf('?>', i + 2);
      if (e < 0) throw new XmlError('unclosedPi', i);
      const raw = s.slice(i, e + 2);
      out.push({ type: /^<\?xml\s/i.test(raw) ? 'decl' : 'pi', raw, pos: i });
      i = e + 2;
    } else if (/^<!DOCTYPE/i.test(s.slice(i, i + 9))) {
      const e = doctypeEnd(s, i + 9);
      if (e < 0) throw new XmlError('unclosedTag', i, 'DOCTYPE');
      out.push({ type: 'doctype', raw: s.slice(i, e + 1), pos: i });
      i = e + 1;
    } else {
      const e = tagEnd(s, i + 1);
      if (e < 0) throw new XmlError('unclosedTag', i);
      const raw = s.slice(i, e + 1);
      if (raw[1] === '/') {
        const m = NAME_RE.exec(raw.slice(2, -1).trim());
        if (!m || raw.slice(2, -1).trim() !== m[0]) throw new XmlError('badTag', i);
        out.push({ type: 'close', raw: `</${m[0]}>`, name: m[0], pos: i });
      } else {
        const m = NAME_RE.exec(raw.slice(1));
        if (!m) throw new XmlError('badTag', i);
        const self = raw.endsWith('/>');
        out.push({ type: self ? 'self' : 'open', raw: normalizeTag(raw), name: m[0], pos: i });
      }
      i = e + 1;
    }
  }
  return out;
}

/** Thu gọn khoảng trắng giữa các thuộc tính (giữ nguyên giá trị trong nháy). */
export function normalizeTag(raw: string): string {
  let out = '';
  let q = '';
  let space = false;
  for (const c of raw) {
    if (q) {
      out += c;
      if (c === q) q = '';
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      space = true;
      continue;
    }
    if (space && c !== '>' && c !== '/' && c !== '=' && !out.endsWith('=')) out += ' ';
    else if (space && c === '/' && raw.endsWith('/>')) out += ' ';
    space = false;
    if (c === '"' || c === "'") q = c;
    out += c;
  }
  return out;
}

/** Kiểm tra thẻ mở/đóng khớp nhau, đúng một phần tử gốc, không có chữ ngoài phần tử gốc. */
export function checkStructure(tokens: Token[]): void {
  const stack: Token[] = [];
  let roots = 0;
  for (const t of tokens) {
    if (t.type === 'open') {
      if (!stack.length && ++roots > 1) throw new XmlError('multipleRoots', t.pos, t.name);
      stack.push(t);
    } else if (t.type === 'self') {
      if (!stack.length && ++roots > 1) throw new XmlError('multipleRoots', t.pos, t.name);
    } else if (t.type === 'close') {
      const top = stack.pop();
      if (!top) throw new XmlError('unexpectedClose', t.pos, t.name);
      if (top.name !== t.name) throw new XmlError('mismatch', t.pos, t.name, top.name);
    } else if ((t.type === 'text' || t.type === 'cdata') && !stack.length && t.raw.trim()) {
      throw new XmlError('textOutside', t.pos + (t.raw.length - t.raw.trimStart().length));
    }
  }
  if (stack.length) throw new XmlError('unclosedElement', stack[stack.length - 1]!.pos, stack[stack.length - 1]!.name);
  if (!roots) throw new XmlError('noRoot', 0);
}

export interface FormatOptions {
  /** null = rút gọn; '\t' hoặc chuỗi dấu cách = làm đẹp. */
  indent: string | null;
  removeComments: boolean;
}

/** Làm đẹp / rút gọn XML. Ném XmlError nếu cấu trúc sai. */
export function formatXml(src: string, o: FormatOptions): string {
  const input = src.replace(/^\uFEFF/, '');
  if (!input.trim()) throw new XmlError('empty', 0);
  const tokens = tokenize(input).filter((t) => !(o.removeComments && t.type === 'comment'));
  checkStructure(tokens);
  // Bỏ đoạn chữ chỉ có khoảng trắng.
  const toks = tokens.filter((t) => t.type !== 'text' || t.raw.trim() !== '');
  if (o.indent == null) {
    return toks.map((t) => t.raw).join('');
  }
  const ind = o.indent;
  const lines: string[] = [];
  let depth = 0;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k]!;
    const pad = ind.repeat(depth);
    if (t.type === 'open') {
      // <a>chữ</a> hoặc <a></a> → giữ trên một dòng.
      const n1 = toks[k + 1];
      const n2 = toks[k + 2];
      if (n1?.type === 'close') {
        lines.push(pad + t.raw + n1.raw);
        k += 1;
        continue;
      }
      if (n1 && (n1.type === 'text' || n1.type === 'cdata') && n2?.type === 'close') {
        lines.push(pad + t.raw + (n1.type === 'text' ? n1.raw.trim() : n1.raw) + n2.raw);
        k += 2;
        continue;
      }
      lines.push(pad + t.raw);
      depth++;
    } else if (t.type === 'close') {
      depth = Math.max(0, depth - 1);
      lines.push(ind.repeat(depth) + t.raw);
    } else if (t.type === 'text') {
      lines.push(pad + t.raw.trim());
    } else {
      lines.push(pad + t.raw);
    }
  }
  return lines.join('\n');
}

/** Vị trí (chỉ số) → dòng, cột (bắt đầu từ 1). */
export function lineCol(s: string, pos: number): { line: number; col: number } {
  let line = 1;
  let last = -1;
  for (let i = 0; i < pos && i < s.length; i++) {
    if (s.charCodeAt(i) === 10) {
      line++;
      last = i;
    }
  }
  return { line, col: pos - last };
}

/**
 * Đọc dòng/cột từ thông báo <parsererror> của trình duyệt.
 * Chrome/Safari: "error on line 3 at column 5: …"; Firefox: "… Line Number 3, Column 5: …".
 */
export function parseBrowserError(msg: string): { line: number | null; col: number | null; message: string } {
  const m = /line(?:\s+number)?\s+(\d+)\D{1,20}?column\s+(\d+)/i.exec(msg);
  let message = msg
    .replace(/^This page contains the following errors:/i, '')
    .replace(/Below is a rendering of the page up to the first error\.?/i, '')
    .replace(/^XML Parsing Error:\s*/i, '')
    .replace(/error on line \d+ at column \d+:\s*/i, '')
    .replace(/Location:.*$/is, '')
    .trim();
  if (!message) message = msg.trim();
  return { line: m ? Number(m[1]) : null, col: m ? Number(m[2]) : null, message: message.slice(0, 300) };
}
