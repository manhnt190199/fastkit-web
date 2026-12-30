import { describe, expect, it } from 'vitest';
import { formatPageNumber, numberAnchor, numberPlan } from './logic';

describe('đánh số trang', () => {
  it('định dạng', () => {
    expect(formatPageNumber('n', 'Trang', 3, 10)).toBe('3');
    expect(formatPageNumber('page-n', 'Trang', 3, 10)).toBe('Trang 3');
    expect(formatPageNumber('n-of', 'Trang', 3, 10)).toBe('3/10');
    expect(formatPageNumber('page-n-of', 'Page', 3, 10)).toBe('Page 3 / 10');
  });
  it('bỏ qua trang đầu, số bắt đầu, phạm vi', () => {
    const p = numberPlan([0, 1, 2, 3, 4], 1, 1);
    expect([...p.map]).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
    ]);
    expect(p.last).toBe(4);
    const q = numberPlan([4, 2, 2], 0, 10);
    expect([...q.map]).toEqual([
      [2, 10],
      [4, 11],
    ]);
    expect(numberPlan([0], 5, 1).map.size).toBe(0);
  });
  it('vị trí 6 góc', () => {
    expect(numberAnchor('bl', 600, 800, 20, 8, 30)).toEqual({ u: 30, v: 30 });
    expect(numberAnchor('tr', 600, 800, 20, 8, 30)).toEqual({ u: 550, v: 762 });
    expect(numberAnchor('bc', 600, 800, 20, 8, 30).u).toBe(290);
  });
});
