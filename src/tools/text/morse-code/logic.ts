/**
 * Mã Morse quốc tế (ITU-R M.1677): chữ ↔ Morse, và lịch phát âm thanh (đơn vị thời gian).
 * Tiếng Việt: bỏ dấu trước (Morse quốc tế không có chữ có dấu).
 */
import { removeAccents } from '@/lib/vn/diacritics';

export const MORSE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  "'": '.----.',
  '!': '-.-.--',
  '/': '-..-.',
  '(': '-.--.',
  ')': '-.--.-',
  '&': '.-...',
  ':': '---...',
  ';': '-.-.-.',
  '=': '-...-',
  '+': '.-.-.',
  '-': '-....-',
  _: '..--.-',
  '"': '.-..-.',
  $: '...-..-',
  '@': '.--.-.',
};

const REVERSE: Record<string, string> = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

export interface EncodeResult {
  morse: string;
  /** Ký tự không có trong bảng Morse (đã bỏ qua). */
  unknown: string[];
  /** true nếu văn bản có chữ tiếng Việt có dấu (đã bỏ dấu). */
  hadAccents: boolean;
}

/** Chữ → Morse: chữ cách nhau 1 dấu cách, từ cách nhau " / ", dòng giữ nguyên. */
export function textToMorse(text: string): EncodeResult {
  const plain = removeAccents(text).toUpperCase();
  const hadAccents = plain !== text.toUpperCase();
  const unknown = new Set<string>();
  const lines = plain.split(/\r\n|\r|\n/).map((line) =>
    line
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => {
        const codes: string[] = [];
        for (const ch of word) {
          const m = MORSE[ch];
          if (m) codes.push(m);
          else unknown.add(ch);
        }
        return codes.join(' ');
      })
      .filter(Boolean)
      .join(' / '),
  );
  return { morse: lines.join('\n'), unknown: [...unknown], hadAccents };
}

export interface DecodeResult {
  text: string;
  /** Mã không nhận ra (hiển thị bằng ký tự thay thế). */
  unknown: string[];
}

/** Chuẩn hoá ký tự chấm/gạch hay gặp khi dán (•, ·, −, –, —, _) về . và -. */
function normalizeMorse(s: string): string {
  return s.replace(/[•·∙⋅]/g, '.').replace(/[−–—_]/g, '-');
}

/** Morse → chữ. Từ cách nhau bằng "/" hoặc "|" hoặc từ 3 dấu cách trở lên. */
export function morseToText(input: string): DecodeResult {
  const unknown = new Set<string>();
  const lines = normalizeMorse(input)
    .split(/\r\n|\r|\n/)
    .map((line) =>
      line
        .trim()
        .split(/\s*[/|]\s*|\s{3,}/)
        .map((word) =>
          word
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((code) => {
              const ch = REVERSE[code];
              if (ch) return ch;
              unknown.add(code);
              return '�';
            })
            .join(''),
        )
        .filter(Boolean)
        .join(' '),
    );
  return { text: lines.join('\n'), unknown: [...unknown] };
}

/** Đầu vào trông giống Morse (chỉ có . - / | khoảng trắng)? */
export function looksLikeMorse(input: string): boolean {
  const s = normalizeMorse(input).trim();
  return s.length > 0 && /^[.\-/|\s]+$/.test(s) && /[.-]/.test(s);
}

export interface Tone {
  /** Bắt đầu, tính bằng đơn vị (1 đơn vị = thời lượng một chấm). */
  start: number;
  length: number;
}

/**
 * Lịch phát: chấm = 1, gạch = 3, giữa các ký hiệu 1, giữa các chữ 3, giữa các từ 7 đơn vị.
 * Trả danh sách tiếng bíp và tổng số đơn vị.
 */
export function schedule(morse: string): { tones: Tone[]; total: number } {
  const tones: Tone[] = [];
  let t = 0;
  const words = normalizeMorse(morse)
    .trim()
    .split(/\s*[/|\n]\s*|\s{3,}/)
    .filter((w) => w.trim());
  words.forEach((word, wi) => {
    if (wi > 0) t += 7;
    const letters = word.trim().split(/\s+/).filter(Boolean);
    letters.forEach((letter, li) => {
      if (li > 0) t += 3;
      [...letter].forEach((sym, si) => {
        if (sym !== '.' && sym !== '-') return;
        if (si > 0) t += 1;
        const len = sym === '.' ? 1 : 3;
        tones.push({ start: t, length: len });
        t += len;
      });
    });
  });
  return { tones, total: t };
}

/** Thời lượng một đơn vị (giây) theo tốc độ từ/phút (chuẩn PARIS: 50 đơn vị/từ). */
export function unitSeconds(wpm: number): number {
  return 1.2 / wpm;
}
