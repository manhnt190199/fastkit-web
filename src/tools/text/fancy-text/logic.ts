/**
 * Chữ kiểu bằng ký tự Unicode (khối Mathematical Alphanumeric Symbols, chữ khoanh tròn, toàn độ rộng,
 * small caps, dấu kết hợp gạch ngang/gạch chân, chữ lộn ngược).
 * Tiếng Việt: tách NFD → đổi chữ cái gốc, GIỮ dấu kết hợp (sắc, huyền, mũ, móc…) đặt sau chữ đã đổi.
 */

export const STYLES = [
  'bold',
  'italic',
  'boldItalic',
  'sans',
  'sansBold',
  'sansItalic',
  'script',
  'boldScript',
  'fraktur',
  'doubleStruck',
  'monospace',
  'smallCaps',
  'circled',
  'fullwidth',
  'strike',
  'underline',
  'upsideDown',
] as const;
export type Style = (typeof STYLES)[number];

interface MathStyle {
  upper: number;
  lower: number;
  digit?: number;
  /** Chữ bị "lỗ" trong khối Mathematical Alphanumeric (đã có sẵn ở khối Letterlike Symbols). */
  holes?: Record<string, number>;
}

const MATH: Partial<Record<Style, MathStyle>> = {
  bold: { upper: 0x1d400, lower: 0x1d41a, digit: 0x1d7ce },
  italic: { upper: 0x1d434, lower: 0x1d44e, holes: { h: 0x210e } },
  boldItalic: { upper: 0x1d468, lower: 0x1d482 },
  script: {
    upper: 0x1d49c,
    lower: 0x1d4b6,
    holes: {
      B: 0x212c,
      E: 0x2130,
      F: 0x2131,
      H: 0x210b,
      I: 0x2110,
      L: 0x2112,
      M: 0x2133,
      R: 0x211b,
      e: 0x212f,
      g: 0x210a,
      o: 0x2134,
    },
  },
  boldScript: { upper: 0x1d4d0, lower: 0x1d4ea },
  fraktur: {
    upper: 0x1d504,
    lower: 0x1d51e,
    holes: { C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 },
  },
  doubleStruck: {
    upper: 0x1d538,
    lower: 0x1d552,
    digit: 0x1d7d8,
    holes: { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 },
  },
  sans: { upper: 0x1d5a0, lower: 0x1d5ba, digit: 0x1d7e2 },
  sansBold: { upper: 0x1d5d4, lower: 0x1d5ee, digit: 0x1d7ec },
  sansItalic: { upper: 0x1d608, lower: 0x1d622 },
  monospace: { upper: 0x1d670, lower: 0x1d68a, digit: 0x1d7f6 },
};

const SMALL_CAPS = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';

const FLIP: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ',
  n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: 'ꓭ', C: 'Ɔ', D: 'ꓷ', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I', J: 'ſ', K: 'ꓘ', L: '⅂', M: 'W',
  N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ꓤ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6', '0': '0',
  '.': '˙', ',': "'", "'": ',', '"': '„', '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[',
  '{': '}', '}': '{', '<': '>', '>': '<', _: '‾', '&': '⅋', ';': '؛',
};

const COMBINING = /\p{M}/u;

function isUpper(ch: string) {
  return ch >= 'A' && ch <= 'Z';
}
function isLower(ch: string) {
  return ch >= 'a' && ch <= 'z';
}
function isDigit(ch: string) {
  return ch >= '0' && ch <= '9';
}

function mapMath(ch: string, m: MathStyle): string {
  const hole = m.holes?.[ch];
  if (hole) return String.fromCodePoint(hole);
  if (isUpper(ch)) return String.fromCodePoint(m.upper + ch.charCodeAt(0) - 65);
  if (isLower(ch)) return String.fromCodePoint(m.lower + ch.charCodeAt(0) - 97);
  if (m.digit !== undefined && isDigit(ch)) return String.fromCodePoint(m.digit + ch.charCodeAt(0) - 48);
  return ch;
}

function mapChar(ch: string, style: Style): string {
  const m = MATH[style];
  if (m) return mapMath(ch, m);
  switch (style) {
    case 'smallCaps':
      if (isLower(ch) || isUpper(ch)) return SMALL_CAPS[ch.toLowerCase().charCodeAt(0) - 97]!;
      return ch;
    case 'circled':
      if (isUpper(ch)) return String.fromCodePoint(0x24b6 + ch.charCodeAt(0) - 65);
      if (isLower(ch)) return String.fromCodePoint(0x24d0 + ch.charCodeAt(0) - 97);
      if (ch === '0') return '⓪';
      if (isDigit(ch)) return String.fromCodePoint(0x2460 + ch.charCodeAt(0) - 49);
      return ch;
    case 'fullwidth': {
      const c = ch.charCodeAt(0);
      if (ch.length === 1 && c >= 0x21 && c <= 0x7e) return String.fromCharCode(c + 0xfee0);
      if (ch === ' ') return '　';
      return ch;
    }
    default:
      return ch;
  }
}

/** Thêm dấu kết hợp (gạch ngang U+0336, gạch chân U+0332) sau mỗi cụm chữ (chữ gốc + dấu của nó). */
function addMark(text: string, mark: string): string {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    out += ch;
    if (ch !== '\n' && ch !== '\r' && !COMBINING.test(ch)) out += mark;
  }
  return out;
}

/** Lộn ngược: bỏ dấu (dấu kết hợp sẽ nằm sai chỗ khi lật), lật từng chữ, đảo thứ tự ký tự và dòng. */
function upsideDown(text: string): string {
  const plain = text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  return plain
    .split(/\r\n|\r|\n/)
    .reverse()
    .map((line) =>
      [...line]
        .map((ch) => FLIP[ch] ?? ch)
        .reverse()
        .join(''),
    )
    .join('\n');
}

export function fancy(text: string, style: Style): string {
  if (style === 'strike') return addMark(text, '̶');
  if (style === 'underline') return addMark(text, '̲');
  if (style === 'upsideDown') return upsideDown(text);
  let out = '';
  // NFD: "ệ" → "e" + dấu nặng + dấu mũ → đổi "e", giữ nguyên dấu.
  for (const ch of text.normalize('NFD')) out += mapChar(ch, style);
  return out;
}
