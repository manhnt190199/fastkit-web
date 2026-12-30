import { describe, expect, it } from 'vitest';
import { countChars, countSentences, countWords, textStats, topWords } from './stats';
import { countLines } from './lines';

describe('stats', () => {
  it('đếm từ tiếng Việt theo âm tiết, bỏ dấu câu đứng riêng', () => {
    expect(countWords('Xin chào   thế giới — FastKit!')).toBe(5);
    expect(countWords('  ')).toBe(0);
    expect(countWords('a\tb\nc d')).toBe(4);
  });

  it('đếm ký tự theo grapheme (dựng sẵn và tổ hợp)', () => {
    const nfc = 'Tiếng Việt';
    const nfd = nfc.normalize('NFD');
    expect(countChars(nfc)).toEqual({ total: 10, nonSpace: 9 });
    expect(countChars(nfd)).toEqual({ total: 10, nonSpace: 9 });
    expect(countChars('👍🏽 ok').total).toBe(4);
    expect(countChars('a\r\nb').total).toBe(3);
  });

  it('dự phòng không có Segmenter vẫn đếm theo code point', () => {
    expect(countChars('😀😀', false).total).toBe(2);
  });

  it('đếm câu, đoạn, dòng', () => {
    const s = 'Câu một. Câu hai! Câu ba?\n\nĐoạn hai… còn nữa\nSố 3.5 không tách';
    expect(countSentences(s)).toBe(6);
    const st = textStats(s);
    expect(st.paragraphs).toBe(3);
    expect(st.lines).toBe(4);
    expect(countLines('')).toBe(0);
    expect(countLines('a\r\nb\rc\n')).toBe(4);
  });

  it('thời gian đọc ~200 từ/phút', () => {
    const s = Array(400).fill('từ').join(' ');
    const st = textStats(s);
    expect(st.words).toBe(400);
    expect(st.readingSeconds).toBe(120);
    expect(st.speakingSeconds).toBe(Math.round((400 / 130) * 60));
  });

  it('từ xuất hiện nhiều nhất, không phân biệt hoa thường, bỏ từ ngắn', () => {
    const r = topWords('Mèo mèo MÈO chó chó a a a a 123', 2, 5);
    expect(r.items[0]).toEqual({ word: 'mèo', count: 3 });
    expect(r.items[1]).toEqual({ word: 'chó', count: 2 });
    expect(r.items.find((x) => x.word === 'a')).toBeUndefined();
    expect(topWords('a a b', 1).items[0]).toEqual({ word: 'a', count: 2 });
  });
});
