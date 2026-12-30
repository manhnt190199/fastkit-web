import { describe, expect, it } from 'vitest';
import { interleaveOrder, selectPages } from './logic';

describe('trang chẵn lẻ', () => {
  it('chọn trang lẻ/chẵn/đảo', () => {
    expect(selectPages(5, 'odd')).toEqual([0, 2, 4]);
    expect(selectPages(5, 'even')).toEqual([1, 3]);
    expect(selectPages(6, 'evenReverse')).toEqual([5, 3, 1]);
    expect(selectPages(3, 'reverse')).toEqual([2, 1, 0]);
    expect(selectPages(0, 'odd')).toEqual([]);
  });
  it('xen kẽ mặt trước/mặt sau', () => {
    const s = (o: { src: number; index: number }[]) => o.map((p) => `${p.src ? 'B' : 'F'}${p.index + 1}`).join(' ');
    expect(s(interleaveOrder(3, 3, false))).toBe('F1 B1 F2 B2 F3 B3');
    expect(s(interleaveOrder(3, 3, true))).toBe('F1 B3 F2 B2 F3 B1');
    expect(s(interleaveOrder(3, 1, false))).toBe('F1 B1 F2 F3');
  });
});
