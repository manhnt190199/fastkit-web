/**
 * Chuyển kiểu chữ. Dùng toLocaleUpperCase/LowerCase('vi') để đúng với tiếng Việt (kể cả đ/Đ).
 * Các kiểu lập trình (camelCase, snake_case…) bỏ dấu tiếng Việt và xử lý từng dòng riêng.
 */

export type CaseMode =
  'upper' | 'lower' | 'title' | 'sentence' | 'toggle' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant';

export const CASE_MODES: CaseMode[] = [
  'upper',
  'lower',
  'title',
  'sentence',
  'toggle',
  'camel',
  'pascal',
  'snake',
  'kebab',
  'constant',
];

const up = (s: string) => s.toLocaleUpperCase('vi');
const low = (s: string) => s.toLocaleLowerCase('vi');

/** Bỏ dấu tiếng Việt (và dấu kết hợp nói chung), đ → d, Đ → D. */
export function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFC');
}

/** Viết Hoa Chữ Cái Đầu Mỗi Từ (các chữ còn lại viết thường). */
export function toTitleCase(s: string): string {
  return low(s).replace(/(^|[^\p{L}\p{N}\p{M}'’])(\p{L})/gu, (_m, p: string, c: string) => p + up(c));
}

const TERMINATORS = new Set(['.', '!', '?', '…', '。', '！', '？']);
const LETTER = /\p{L}/u;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/** Viết hoa đầu câu: chữ cái đầu văn bản, sau dấu kết câu + khoảng trắng, và sau mỗi lần xuống dòng. */
export function toSentenceCase(s: string): string {
  const out: string[] = [];
  let capNext = true;
  let sawEnd = false;
  for (const ch of low(s)) {
    if (capNext && LETTER.test(ch)) {
      out.push(up(ch));
      capNext = false;
      sawEnd = false;
      continue;
    }
    out.push(ch);
    if (ch === '\n' || ch === '\r') {
      capNext = true;
    } else if (TERMINATORS.has(ch)) {
      sawEnd = true;
    } else if (/\s/u.test(ch)) {
      if (sawEnd) capNext = true;
    } else if (LETTER_OR_DIGIT.test(ch)) {
      capNext = false;
      sawEnd = false;
    }
  }
  return out.join('');
}

/** Đảo hoa/thường từng ký tự. */
export function toggleCase(s: string): string {
  const out: string[] = [];
  for (const ch of s) {
    const u = up(ch);
    out.push(u === ch ? low(ch) : u);
  }
  return out.join('');
}

/** Tách một dòng thành các từ cho kiểu lập trình: theo ký tự không phải chữ/số và ranh giới camelCase. */
export function splitIdentifierWords(line: string): string[] {
  return stripDiacritics(line)
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const cap = (w: string) => up(w.charAt(0)) + low(w.slice(1));

function codeCase(line: string, mode: 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant'): string {
  const words = splitIdentifierWords(line);
  if (!words.length) return '';
  switch (mode) {
    case 'camel':
      return words.map((w, i) => (i === 0 ? low(w) : cap(w))).join('');
    case 'pascal':
      return words.map(cap).join('');
    case 'snake':
      return words.map(low).join('_');
    case 'kebab':
      return words.map(low).join('-');
    case 'constant':
      return words.map(up).join('_');
  }
}

export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case 'upper':
      return up(text);
    case 'lower':
      return low(text);
    case 'title':
      return toTitleCase(text);
    case 'sentence':
      return toSentenceCase(text);
    case 'toggle':
      return toggleCase(text);
    default: {
      // Giữ nguyên kiểu xuống dòng của văn bản gốc.
      const nl = text.includes('\r\n') ? '\r\n' : '\n';
      return text
        .split(/\r\n|\r|\n/)
        .map((l) => codeCase(l, mode))
        .join(nl);
    }
  }
}
