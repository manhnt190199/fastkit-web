import { describe, expect, it } from 'vitest';
import { DEFAULT_SORT, shuffle, sortLines, type SortOptions } from './logic';

const run = (text: string, o: Partial<SortOptions> = {}) => sortLines(text, { ...DEFAULT_SORT, ...o }).text;

describe('sort-lines', () => {
  it('thứ tự chữ cái tiếng Việt: a ă â … d đ', () => {
    expect(run('đá\nda\nân\năn\nan\nbê')).toBe('an\năn\nân\nbê\nda\nđá');
    expect(run('Ánh\nAnh\nanh\nÂu', { desc: true }).split('\n')[0]).toBe('Âu');
  });
  it('số tự nhiên', () => {
    expect(run('file10\nfile2\nfile1', { mode: 'natural' })).toBe('file1\nfile2\nfile10');
    expect(run('file10\nfile2\nfile1', { mode: 'alpha' })).toBe('file1\nfile10\nfile2');
  });
  it('theo độ dài, đảo ngược', () => {
    expect(run('ccc\na\nbb', { mode: 'length' })).toBe('a\nbb\nccc');
    expect(run('ccc\na\nbb', { mode: 'length', desc: true })).toBe('ccc\nbb\na');
    expect(run('1\n3\n2', { mode: 'reverse' })).toBe('2\n3\n1');
  });
  it('lọc trùng (không phân biệt hoa thường), dòng trống, trim', () => {
    const r = sortLines(' Hà Nội\nhà nội\n\nHuế\n', { ...DEFAULT_SORT, removeDuplicates: true });
    expect(r).toMatchObject({ text: 'Hà Nội\nHuế', removedDuplicates: 1, removedEmpty: 2 });
    expect(run('a\nA', { removeDuplicates: true, ignoreCase: false })).toBe('A\na');
  });
  it('trộn ngẫu nhiên giữ đủ phần tử', () => {
    const a = Array.from({ length: 50 }, (_, i) => i);
    const s = shuffle(a);
    expect([...s].sort((x, y) => x - y)).toEqual(a);
    // rnd luôn trả 0 → kết quả xác định
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1]);
  });
  it('văn bản rỗng', () => {
    expect(sortLines('', DEFAULT_SORT)).toMatchObject({ text: '', lines: 0 });
  });
});
