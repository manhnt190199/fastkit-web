import { describe, expect, it } from 'vitest';
import { buildFindSpec, escapeRegex, findMatches, replaceAll, RegexSyntaxError, compile } from './regex';

describe('textdev-kit/regex', () => {
  it('tìm chuỗi thường: escape ký tự đặc biệt', () => {
    const spec = buildFindSpec({ find: 'a.b(c)', regex: false, matchCase: true, wholeWord: false });
    expect(findMatches(spec, 'xa.b(c) axb(c) a.b(c)').total).toBe(2);
    expect(escapeRegex('1+1=2?')).toBe('1\\+1=2\\?');
  });
  it('không phân biệt hoa thường, kể cả chữ có dấu', () => {
    const spec = buildFindSpec({ find: 'việt', regex: false, matchCase: false, wholeWord: false });
    expect(findMatches(spec, 'VIỆT Nam, Việt, việt').total).toBe(3);
  });
  it('nguyên từ hiểu chữ có dấu', () => {
    const spec = buildFindSpec({ find: 'an', regex: false, matchCase: false, wholeWord: true });
    expect(findMatches(spec, 'an ăn ản bàn an').total).toBe(2);
    const spec2 = buildFindSpec({ find: 'Hà', regex: false, matchCase: true, wholeWord: true });
    expect(findMatches(spec2, 'Hà Nội, Hàn, Hà').total).toBe(2);
  });
  it('thay thế: $1 với regex, nguyên văn với chuỗi thường', () => {
    const r = buildFindSpec({ find: '(\\w+)@(\\w+)', regex: true, matchCase: true, wholeWord: false });
    expect(replaceAll(r, 'a@b c@d', '$2 at $1')).toEqual({ output: 'b at a d at c', count: 2 });
    const p = buildFindSpec({ find: 'x', regex: false, matchCase: true, wholeWord: false });
    expect(replaceAll(p, 'x-x', '$1$&', true)).toEqual({ output: '$1$&-$1$&', count: 2 });
    const n = { source: '(?<y>\\d{4})-(?<m>\\d\\d)', flags: 'g' };
    expect(replaceAll(n, '2026-12', '$<m>/$<y>').output).toBe('12/2026');
  });
  it('match rỗng không lặp vô hạn, nhóm và nhóm có tên', () => {
    expect(findMatches({ source: 'x*', flags: 'g' }, 'abc').total).toBe(4);
    expect(findMatches({ source: '', flags: 'gu' }, '😀a').total).toBe(3);
    const r = findMatches({ source: '(?<k>\\w)=(\\d)?', flags: 'g' }, 'a=1 b=');
    expect(r.matches[0]).toMatchObject({ index: 0, end: 3, text: 'a=1', groups: ['a', '1'], named: { k: 'a' } });
    expect(r.matches[1]!.groups).toEqual(['b', null]);
  });
  it('giới hạn số kết quả trả về nhưng vẫn đếm đủ', () => {
    const r = findMatches({ source: 'a', flags: 'g' }, 'a'.repeat(50), 10);
    expect(r).toMatchObject({ total: 50, truncated: true });
    expect(r.matches).toHaveLength(10);
  });
  it('báo lỗi cú pháp', () => {
    expect(() => compile({ source: '(', flags: 'g' })).toThrow(RegexSyntaxError);
  });
});
