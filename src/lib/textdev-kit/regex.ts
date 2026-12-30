/**
 * Thao tác biểu thức chính quy dùng chung cho "Tìm và thay thế" và "Kiểm tra regex".
 * Hàm thuần — chạy được trong Worker (regex.worker.ts) để chống treo trang do backtracking thảm hoạ.
 */

export interface RegexSpec {
  source: string;
  flags: string;
}

export interface FindOptions {
  find: string;
  /** true: `find` là regex; false: tìm chuỗi thường. */
  regex: boolean;
  matchCase: boolean;
  wholeWord: boolean;
}

export interface MatchInfo {
  index: number;
  /** Chỉ số kết thúc (không gồm). */
  end: number;
  text: string;
  groups: (string | null)[];
  named: Record<string, string | null> | null;
}

export interface MatchesResult {
  total: number;
  matches: MatchInfo[];
  /** true nếu số kết quả vượt quá `max` (chỉ trả về `max` kết quả đầu). */
  truncated: boolean;
}

export interface ReplaceResult {
  output: string;
  count: number;
}

export class RegexSyntaxError extends Error {
  code = 'syntax';
}

/** Escape ký tự đặc biệt để tìm chuỗi thường (an toàn cả khi bật cờ u). */
export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

const WORD_BEFORE = '(?<![\\p{L}\\p{N}_])';
const WORD_AFTER = '(?![\\p{L}\\p{N}_])';

/** Ghép regex cho chế độ tìm/thay: chuỗi thường hoặc regex, phân biệt hoa thường, nguyên từ (hiểu chữ có dấu). */
export function buildFindSpec(o: FindOptions): RegexSpec {
  let source = o.regex ? o.find : escapeRegex(o.find);
  let flags = 'g' + (o.matchCase ? '' : 'i');
  if (o.wholeWord) {
    const wrapped = `${WORD_BEFORE}(?:${source})${WORD_AFTER}`;
    try {
      new RegExp(wrapped, flags + 'u');
      source = wrapped;
      flags += 'u';
    } catch {
      // Regex của người dùng không hợp lệ ở chế độ Unicode → dùng \b (chỉ hiểu chữ không dấu).
      source = `\\b(?:${source})\\b`;
    }
  } else if (!o.regex) {
    flags += 'u';
  }
  return { source, flags };
}

/** Tạo RegExp, luôn có cờ g. Ném RegexSyntaxError với thông điệp gốc khi sai cú pháp. */
export function compile(spec: RegexSpec): RegExp {
  const flags = spec.flags.includes('g') ? spec.flags : spec.flags + 'g';
  try {
    return new RegExp(spec.source, flags);
  } catch (e) {
    throw new RegexSyntaxError((e as Error).message);
  }
}

function advance(re: RegExp, text: string): void {
  const i = re.lastIndex;
  const unicode = re.unicode || (re as RegExp & { unicodeSets?: boolean }).unicodeSets === true;
  if (unicode && i < text.length) {
    const c = text.charCodeAt(i);
    re.lastIndex = i + (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length ? 2 : 1);
  } else re.lastIndex = i + 1;
}

/** Liệt kê kết quả khớp (tối đa `max`), vẫn đếm đủ tổng số. */
export function findMatches(spec: RegexSpec, text: string, max = 1000): MatchesResult {
  const re = compile(spec);
  const matches: MatchInfo[] = [];
  let total = 0;
  if (!re.global && !re.sticky) re.lastIndex = 0;
  for (;;) {
    const m = re.exec(text);
    if (!m) break;
    total++;
    if (matches.length < max) {
      matches.push({
        index: m.index,
        end: m.index + m[0].length,
        text: m[0],
        groups: m.slice(1).map((g) => (g === undefined ? null : g)),
        named: m.groups
          ? Object.fromEntries(Object.entries(m.groups).map(([k, v]) => [k, v === undefined ? null : v]))
          : null,
      });
    }
    if (m[0] === '') advance(re, text);
    if (re.lastIndex > text.length) break;
  }
  return { total, matches, truncated: total > matches.length };
}

/**
 * Thay thế. `literal`: chuỗi thay thế dùng nguyên văn (không hiểu $1, $&…).
 * Ngược lại hỗ trợ $1…$99, $<ten>, $&, $`, $', $$ như String.prototype.replace (dùng chính hàm gốc).
 */
export function replaceAll(spec: RegexSpec, text: string, replacement: string, literal = false): ReplaceResult {
  const re = compile(spec);
  let count = 0;
  if (literal) {
    const output = text.replace(re, () => {
      count++;
      return replacement;
    });
    return { output, count };
  }
  const output = text.replace(re, replacement);
  re.lastIndex = 0;
  for (;;) {
    const m = re.exec(text);
    if (!m) break;
    count++;
    if (m[0] === '') advance(re, text);
    if (re.lastIndex > text.length) break;
  }
  return { output, count };
}

// ── Giao thức Worker ──
export type RegexTask =
  | { op: 'matches'; spec: RegexSpec; text: string; max: number }
  | { op: 'replace'; spec: RegexSpec; text: string; replacement: string; literal: boolean; max: number };

export interface RegexTaskResult {
  matches: MatchesResult;
  replaced?: ReplaceResult;
}

export function runRegexTask(t: RegexTask): RegexTaskResult {
  const matches = findMatches(t.spec, t.text, t.max);
  if (t.op === 'matches') return { matches };
  return { matches, replaced: replaceAll(t.spec, t.text, t.replacement, t.literal) };
}
