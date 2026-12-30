import { describe, expect, it } from 'vitest';
import { findMatches } from '@/lib/textdev-kit/regex';
import { highlightSegments, normalizeFlags, splitLiteral, visible } from './logic';

describe('regex-tester logic', () => {
  it('chuẩn hoá cờ và tách literal /…/flags', () => {
    expect(normalizeFlags('gigmz')).toBe('gim');
    expect(splitLiteral('/\\d+/gi')).toEqual({ pattern: '\\d+', flags: 'gi' });
    expect(splitLiteral('/a\\/b/')).toEqual({ pattern: 'a\\/b', flags: '' });
    expect(splitLiteral('abc')).toBeNull();
    expect(splitLiteral('/abc/xyz')).toBeNull();
  });
  it('chia đoạn tô sáng, bỏ qua kết quả rỗng', () => {
    const text = 'Mã: 12, 345 và 6';
    const r = findMatches({ source: '\\d+', flags: 'g' }, text);
    const seg = highlightSegments(text, r.matches);
    expect(seg.map((s) => s.text).join('')).toBe(text);
    expect(seg.filter((s) => s.match !== undefined).map((s) => s.text)).toEqual(['12', '345', '6']);
    const empty = findMatches({ source: 'x*', flags: 'g' }, 'ab');
    expect(highlightSegments('ab', empty.matches)).toEqual([{ text: 'ab' }]);
  });
  it('giới hạn độ dài tô sáng', () => {
    const text = 'a'.repeat(50);
    const seg = highlightSegments(text, findMatches({ source: 'a+', flags: 'g' }, text).matches, 10);
    expect(seg).toEqual([{ text: 'a'.repeat(10), match: 0 }]);
  });
  it('hiển thị ký tự đặc biệt', () => {
    expect(visible('a\nb\t')).toBe('a↵b⇥');
    expect(visible('')).toBe('∅');
    expect(visible(null)).toBe('—');
  });
});
