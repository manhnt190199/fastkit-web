/**
 * Thống kê văn bản cho công cụ Đếm từ.
 * - Từ: tách theo khoảng trắng Unicode, chỉ tính cụm có chữ cái hoặc chữ số. Với tiếng Việt,
 *   mỗi âm tiết (cách nhau bởi dấu cách) được tính là một từ — đúng cách đếm thông dụng của Word, Google Docs.
 * - Ký tự: đếm theo grapheme (ký tự người đọc nhìn thấy) bằng Intl.Segmenter nếu có, dự phòng Array.from.
 */
import { countLines } from './lines';

export interface TextStats {
  words: number;
  chars: number;
  charsNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  /** Giây đọc thầm ước tính (~200 từ/phút). */
  readingSeconds: number;
  /** Giây đọc thành tiếng ước tính (~130 từ/phút). */
  speakingSeconds: number;
}

export const READING_WPM = 200;
export const SPEAKING_WPM = 130;

const HAS_WORD_CHAR = /[\p{L}\p{N}]/u;
const WS = /\s/u;
// Dải ký tự có thể ghép với ký tự trước thành một grapheme (dấu kết hợp, ZWJ, biến thể emoji,
// cặp surrogate, \r\n, chữ Ấn/Thái/Hangul…). Không có ký tự nào thuộc các dải này → grapheme = code unit.
const COMPLEX_RANGES: [number, number][] = [
  [0x000d, 0x000d],
  [0x0300, 0x036f],
  [0x0483, 0x0489],
  [0x0591, 0x05c7],
  [0x0610, 0x061a],
  [0x064b, 0x065f],
  [0x0900, 0x0dff],
  [0x0e31, 0x0e4e],
  [0x1100, 0x11ff],
  [0x1ab0, 0x1aff],
  [0x1dc0, 0x1dff],
  [0x200c, 0x200d],
  [0x20d0, 0x20ff],
  [0xd800, 0xdfff],
  [0xfe00, 0xfe0f],
  [0xfe20, 0xfe2f],
];

function hasComplex(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x0d || (c > 0x0d && c < 0x0300)) continue;
    for (const [lo, hi] of COMPLEX_RANGES) if (c >= lo && c <= hi) return true;
  }
  return false;
}

type SegmenterCtor = new (
  locale?: string,
  opts?: { granularity: 'grapheme' },
) => {
  segment(s: string): Iterable<{ segment: string }>;
};

function getSegmenter(): SegmenterCtor | null {
  const I = (globalThis as { Intl?: { Segmenter?: SegmenterCtor } }).Intl;
  return I?.Segmenter ?? null;
}

/** Đếm ký tự (grapheme): tổng và không tính khoảng trắng. */
export function countChars(text: string, useSegmenter = true): { total: number; nonSpace: number } {
  if (!text) return { total: 0, nonSpace: 0 };
  // Đường nhanh: văn bản chỉ gồm ký tự đơn (tiếng Việt dựng sẵn NFC thuộc loại này) → grapheme = code unit.
  if (!hasComplex(text)) {
    const spaces = text.match(/\s/gu)?.length ?? 0;
    return { total: text.length, nonSpace: text.length - spaces };
  }
  const Seg = useSegmenter ? getSegmenter() : null;
  let total = 0;
  let spaces = 0;
  if (Seg) {
    for (const { segment } of new Seg('vi', { granularity: 'grapheme' }).segment(text)) {
      total++;
      if (WS.test(segment)) spaces++;
    }
  } else {
    // Dự phòng: đếm theo code point (tổ hợp dấu rời sẽ bị tính riêng).
    for (const ch of text) {
      total++;
      if (WS.test(ch)) spaces++;
    }
  }
  return { total, nonSpace: total - spaces };
}

export function countWords(text: string): number {
  let n = 0;
  for (const tok of text.split(/\s+/u)) if (tok && HAS_WORD_CHAR.test(tok)) n++;
  return n;
}

/**
 * Câu: kết thúc bằng . ! ? … (theo sau là khoảng trắng hoặc hết văn bản), hoặc hết dòng.
 * Chỉ tính đoạn có chữ/số. Không dùng lookbehind để chạy được trên Safari cũ.
 */
export function countSentences(text: string): number {
  let n = 0;
  const marked = text.replace(/([.!?…。！？]+["'”’)\]]*)\s+/g, '$1\n');
  for (const part of marked.split(/\r\n|\r|\n/)) if (HAS_WORD_CHAR.test(part)) n++;
  return n;
}

/** Đoạn văn: mỗi dòng có nội dung (giống cách Word đếm đoạn). */
export function countParagraphs(text: string): number {
  let n = 0;
  for (const line of text.split(/\r\n|\r|\n/)) if (line.trim()) n++;
  return n;
}

export function textStats(text: string): TextStats {
  const words = countWords(text);
  const c = countChars(text);
  return {
    words,
    chars: c.total,
    charsNoSpaces: c.nonSpace,
    sentences: countSentences(text),
    paragraphs: countParagraphs(text),
    lines: countLines(text),
    readingSeconds: Math.round((words / READING_WPM) * 60),
    speakingSeconds: Math.round((words / SPEAKING_WPM) * 60),
  };
}

export interface WordFreq {
  word: string;
  count: number;
}

/**
 * Từ xuất hiện nhiều nhất (không phân biệt hoa/thường). Bỏ qua cụm chỉ có số.
 * @param minLength bỏ qua từ có ít hơn số ký tự này (1 = giữ tất cả)
 */
export function topWords(text: string, minLength = 1, limit = 10): { items: WordFreq[]; distinct: number } {
  const counts = new Map<string, number>();
  const norm = text.normalize('NFC').toLocaleLowerCase('vi');
  for (const raw of norm.split(/[^\p{L}\p{N}\p{M}'’-]+/u)) {
    const w = raw.replace(/^['’-]+|['’-]+$/g, '');
    if (!w || !/\p{L}/u.test(w)) continue;
    if (minLength > 1 && Array.from(w).length < minLength) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const coll = new Intl.Collator('vi');
  const items = [...counts]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || coll.compare(a.word, b.word))
    .slice(0, limit);
  return { items, distinct: counts.size };
}
