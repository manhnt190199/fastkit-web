import { describe, expect, it } from 'vitest';
import { clampCount, CLASSIC, countWords, generate, VI_SENTENCES, LIMITS } from './logic';

// Bộ sinh tất định để test
function seq(seed = 1) {
  let x = seed;
  return (max: number) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return (x >>> 8) % max;
  };
}

const base = { lang: 'latin' as const, unit: 'paragraphs' as const, count: 3, startClassic: true, html: false };

describe('lorem-ipsum', () => {
  it('đúng số đoạn, mở đầu cổ điển', () => {
    const out = generate(base, seq());
    expect(out.split('\n\n')).toHaveLength(3);
    expect(out.startsWith(CLASSIC)).toBe(true);
    expect(generate({ ...base, startClassic: false }, seq()).startsWith(CLASSIC)).toBe(false);
  });
  it('đúng số câu và số từ', () => {
    const s = generate({ ...base, unit: 'sentences', count: 7 }, seq(5));
    expect(s.match(/\./g)).toHaveLength(7);
    for (const n of [1, 3, 5, 50]) {
      const w = generate({ ...base, unit: 'words', count: n }, seq(n));
      expect(countWords(w)).toBe(n);
      expect(w.endsWith('.')).toBe(true);
    }
    expect(generate({ ...base, unit: 'words', count: 2 }, seq())).toBe('Lorem ipsum.');
  });
  it('tiếng Việt: dùng câu mẫu, không lặp trong một vòng', () => {
    const s = generate({ ...base, lang: 'vi', unit: 'sentences', count: VI_SENTENCES.length }, seq(9));
    for (const v of VI_SENTENCES) expect(s).toContain(v);
    expect(s).not.toContain('Lorem');
    const w = generate({ ...base, lang: 'vi', unit: 'words', count: 20 }, seq(2));
    expect(countWords(w)).toBe(20);
  });
  it('bọc thẻ <p>', () => {
    const out = generate({ ...base, html: true, count: 2 }, seq());
    expect(out.split('\n')).toHaveLength(2);
    expect(out).toMatch(/^<p>.*<\/p>\n<p>.*<\/p>$/);
  });
  it('giới hạn số lượng', () => {
    expect(clampCount('paragraphs', 1000)).toBe(LIMITS.paragraphs);
    expect(clampCount('words', 0)).toBe(1);
    expect(clampCount('words', NaN)).toBe(1);
  });
  it('dùng crypto mặc định', () => {
    expect(countWords(generate({ ...base, unit: 'words', count: 10, startClassic: false }))).toBe(10);
  });
});
