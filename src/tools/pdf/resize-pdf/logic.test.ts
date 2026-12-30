import { describe, expect, it } from 'vitest';
import { placeContent, targetSize } from './logic';
import type { ResizeOpts } from '@/lib/pdf-kit/tasks';

const base: ResizeOpts = { paper: 'a4', customW: 100, customH: 150, orientation: 'auto', mode: 'fit', marginMm: 0 };

describe('đổi khổ giấy', () => {
  it('kích thước đích theo hướng trang gốc', () => {
    const p = targetSize(base, 600, 800)!;
    expect(Math.round(p.width)).toBe(595);
    expect(Math.round(p.height)).toBe(842);
    const l = targetSize(base, 800, 600)!;
    expect(Math.round(l.width)).toBe(842);
    expect(Math.round(targetSize({ ...base, orientation: 'portrait' }, 800, 600)!.width)).toBe(595);
  });
  it('khổ tuỳ chọn', () => {
    const c = targetSize({ ...base, paper: 'custom' }, 600, 800)!;
    expect(Math.round(c.width)).toBe(283);
    expect(targetSize({ ...base, paper: 'custom', customW: 5 }, 1, 1)).toBeNull();
    expect(targetSize({ ...base, paper: 'nope' }, 1, 1)).toBeNull();
  });
  it('vừa khổ có lề, căn giữa', () => {
    const r = placeContent(100, 200, 300, 300, 10, 'fit');
    expect(r.scale).toBeCloseTo(1.4);
    expect(r.ox).toBeCloseTo(80);
    expect(r.oy).toBeCloseTo(10);
    const c = placeContent(100, 200, 300, 300, 10, 'center');
    expect(c).toEqual({ scale: 1, ox: 100, oy: 50 });
  });
});
