import { describe, expect, it } from 'vitest';
import { planSplit } from './logic';

const base = { mode: 'ranges' as const, ranges: '', mergeRanges: false, every: 2 };

describe('planSplit', () => {
  it('mỗi khoảng một file hoặc gộp', () => {
    expect(planSplit({ ...base, ranges: '1-2, 4' }, 5)).toEqual({ ok: true, groups: [[0, 1], [3]] });
    expect(planSplit({ ...base, ranges: '1-2, 4', mergeRanges: true }, 5)).toEqual({ ok: true, groups: [[0, 1, 3]] });
  });
  it('mỗi trang một file / cứ N trang', () => {
    expect(planSplit({ ...base, mode: 'single' }, 3)).toEqual({ ok: true, groups: [[0], [1], [2]] });
    expect(planSplit({ ...base, mode: 'every', every: 2 }, 5)).toEqual({ ok: true, groups: [[0, 1], [2, 3], [4]] });
  });
  it('lỗi được trả về thay vì ném', () => {
    expect(planSplit({ ...base, ranges: '9' }, 5)).toMatchObject({ ok: false, error: { kind: 'outOfRange' } });
    expect(planSplit({ ...base, mode: 'every', every: 0 }, 5)).toEqual({ ok: false, error: { kind: 'every' } });
    expect(planSplit({ ...base, mode: 'every', every: 6 }, 5)).toEqual({ ok: false, error: { kind: 'every' } });
  });
});
