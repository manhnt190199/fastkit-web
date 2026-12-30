import { describe, expect, it } from 'vitest';
import { keptPages, markRanges, toggle } from './logic';

describe('xoá trang PDF', () => {
  it('giữ đúng các trang còn lại', () => {
    expect(keptPages(5, new Set([1, 3]))).toEqual([0, 2, 4]);
    expect(keptPages(3, new Set())).toEqual([0, 1, 2]);
  });
  it('đánh dấu theo khoảng trang', () => {
    const r = markRanges('2, 5-7', 10, new Set([1]));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect([...r.set].sort((a, b) => a - b)).toEqual([1, 4, 5, 6]);
      expect(r.added).toBe(3);
    }
    expect(markRanges('11', 10, new Set()).ok).toBe(false);
    expect(markRanges('8-', 10, new Set()).ok && [...(markRanges('8-', 10, new Set()) as { set: Set<number> }).set]).toEqual([7, 8, 9]);
  });
  it('bật/tắt một trang', () => {
    expect([...toggle(new Set([1]), 1)]).toEqual([]);
    expect([...toggle(new Set([1]), 2)]).toEqual([1, 2]);
  });
});
