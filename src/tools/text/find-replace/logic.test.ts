import { describe, expect, it } from 'vitest';
import { highlightSegments } from './logic';
import { buildFindSpec, findMatches, replaceAll } from '@/lib/textdev-kit/regex';

describe('find-replace', () => {
  it('chia đoạn tô sáng', () => {
    const text = 'xin chào chào bạn';
    const m = findMatches({ source: 'chào', flags: 'g' }, text).matches;
    expect(highlightSegments(text, m, 1000)).toEqual([
      { text: 'xin ', mark: false },
      { text: 'chào', mark: true },
      { text: ' ', mark: false },
      { text: 'chào', mark: true },
      { text: ' bạn', mark: false },
    ]);
  });
  it('cắt theo giới hạn hiển thị, bỏ match rỗng', () => {
    expect(highlightSegments('abcdef', [{ index: 2, end: 5 }], 4)).toEqual([
      { text: 'ab', mark: false },
      { text: 'cd', mark: true },
    ]);
    expect(highlightSegments('ab', [{ index: 1, end: 1 }], 10)).toEqual([{ text: 'ab', mark: false }]);
  });
  it('thay thế chuỗi thường không hiểu $ ; regex hiểu $1', () => {
    const plain = buildFindSpec({ find: 'giá', regex: false, matchCase: false, wholeWord: false });
    expect(replaceAll(plain, 'Giá: 10$', '$1', true).output).toBe('$1: 10$');
    const re = buildFindSpec({ find: '(\\d+)k', regex: true, matchCase: true, wholeWord: false });
    expect(replaceAll(re, '50k và 20k', '$1.000đ').output).toBe('50.000đ và 20.000đ');
  });
});
