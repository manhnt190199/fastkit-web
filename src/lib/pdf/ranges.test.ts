import { describe, expect, it } from 'vitest';
import { chunkPages, groupLabel, parsePageRanges, rangesToIndices } from './ranges';

describe('parsePageRanges', () => {
  it('phân tích khoảng, trang đơn, khoảng mở', () => {
    expect(parsePageRanges('1-3, 5, 8-10', 12)).toEqual({
      ok: true,
      ranges: [
        { start: 1, end: 3 },
        { start: 5, end: 5 },
        { start: 8, end: 10 },
      ],
    });
    expect(parsePageRanges(' 7- ', 9)).toEqual({ ok: true, ranges: [{ start: 7, end: 9 }] });
    expect(parsePageRanges('-2', 9)).toEqual({ ok: true, ranges: [{ start: 1, end: 2 }] });
    expect(parsePageRanges('2 – 4; 6', 9)).toEqual({
      ok: true,
      ranges: [
        { start: 2, end: 4 },
        { start: 6, end: 6 },
      ],
    });
    expect(parsePageRanges('1,,2,', 3)).toMatchObject({ ok: true });
  });

  it('báo lỗi rỗng, sai cú pháp, vượt số trang, đảo ngược', () => {
    expect(parsePageRanges('  ', 5)).toEqual({ ok: false, error: { kind: 'empty' } });
    expect(parsePageRanges(',', 5)).toEqual({ ok: false, error: { kind: 'empty' } });
    expect(parsePageRanges('1-3, abc', 5)).toEqual({ ok: false, error: { kind: 'syntax', token: 'abc' } });
    expect(parsePageRanges('1-2-3', 5)).toMatchObject({ ok: false, error: { kind: 'syntax' } });
    expect(parsePageRanges('-', 5)).toMatchObject({ ok: false, error: { kind: 'syntax' } });
    expect(parsePageRanges('1.5', 5)).toMatchObject({ ok: false, error: { kind: 'syntax' } });
    expect(parsePageRanges('4-6', 5)).toEqual({ ok: false, error: { kind: 'outOfRange', token: '4-6', max: 5 } });
    expect(parsePageRanges('0', 5)).toMatchObject({ ok: false, error: { kind: 'outOfRange' } });
    expect(parsePageRanges('5-2', 5)).toEqual({ ok: false, error: { kind: 'reversed', token: '5-2' } });
  });
});

describe('rangesToIndices / chunkPages / groupLabel', () => {
  it('chuyển sang chỉ số 0, có thể bỏ trùng', () => {
    const r = [
      { start: 1, end: 3 },
      { start: 2, end: 4 },
    ];
    expect(rangesToIndices(r)).toEqual([0, 1, 2, 1, 2, 3]);
    expect(rangesToIndices(r, true)).toEqual([0, 1, 2, 3]);
  });
  it('chia nhóm N trang', () => {
    expect(chunkPages(5, 2)).toEqual([[0, 1], [2, 3], [4]]);
    expect(chunkPages(3, 1)).toEqual([[0], [1], [2]]);
    expect(chunkPages(3, 0)).toEqual([[0], [1], [2]]);
  });
  it('nhãn tên file', () => {
    expect(groupLabel([0, 1, 2])).toBe('1-3');
    expect(groupLabel([4])).toBe('5');
    expect(groupLabel([0, 1, 4, 7, 8])).toBe('1-2_5_8-9');
    expect(groupLabel(Array.from({ length: 100 }, (_, i) => i * 2)).length).toBeLessThanOrEqual(41);
  });
});
