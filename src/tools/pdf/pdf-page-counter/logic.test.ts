import { describe, expect, it } from 'vitest';
import { formatTally, mergeTallies, pageSizeLabel, tally, toCsv, toTsv } from './logic';

describe('đếm số trang PDF', () => {
  it('nhãn khổ giấy', () => {
    expect(pageSizeLabel(595, 842, 'ngang')).toBe('A4');
    expect(pageSizeLabel(842, 595, 'ngang')).toBe('A4 ngang');
    expect(pageSizeLabel(500, 500, 'ngang')).toBe('176 × 176 mm');
  });
  it('thống kê và gộp', () => {
    const a = tally(['A4', 'A3', 'A4']);
    expect(a).toEqual([
      ['A4', 2],
      ['A3', 1],
    ]);
    expect(formatTally(a)).toBe('A4 × 2, A3 × 1');
    expect(mergeTallies([a, [['A3', 5]]])).toEqual([
      ['A3', 6],
      ['A4', 2],
    ]);
  });
  it('CSV/TSV an toàn', () => {
    expect(toCsv([['Tên, file', 3], ['=cmd', 'a"b']])).toBe('"Tên, file",3\r\n\'=cmd,"a""b"');
    expect(toTsv([['a\tb', 1]])).toBe('a b\t1');
  });
});
