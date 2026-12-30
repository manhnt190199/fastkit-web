import { describe, expect, it } from 'vitest';
import { DEFAULTS, mergeLayout, sanitize, type MergeOptions } from './logic';

const o = (p: Partial<MergeOptions>): MergeOptions => ({ ...DEFAULTS, ...p });

describe('bố cục ghép ảnh', () => {
  it('ngang, cùng chiều cao theo ảnh thấp nhất', () => {
    const l = mergeLayout([{ w: 400, h: 200 }, { w: 100, h: 100 }], o({ direction: 'horizontal', spacing: 10 }));
    expect(l.rects).toEqual([
      { x: 0, y: 0, w: 200, h: 100 },
      { x: 210, y: 0, w: 100, h: 100 },
    ]);
    expect([l.width, l.height]).toEqual([310, 100]);
  });
  it('ngang, giữ kích thước gốc, căn giữa, có lề ngoài', () => {
    const l = mergeLayout(
      [{ w: 100, h: 200 }, { w: 100, h: 100 }],
      o({ direction: 'horizontal', match: false, spacing: 10, outer: true }),
    );
    expect(l.rects[1]).toEqual({ x: 120, y: 60, w: 100, h: 100 });
    expect([l.width, l.height]).toEqual([230, 220]);
  });
  it('dọc, cùng chiều rộng, căn cuối', () => {
    const l = mergeLayout([{ w: 300, h: 300 }, { w: 100, h: 50 }], o({ direction: 'vertical', align: 'end' }));
    expect(l.rects).toEqual([
      { x: 0, y: 0, w: 100, h: 100 },
      { x: 0, y: 100, w: 100, h: 50 },
    ]);
    expect([l.width, l.height]).toEqual([100, 150]);
  });
  it('lưới 2 cột', () => {
    const sizes = [
      { w: 100, h: 100 },
      { w: 100, h: 50 },
      { w: 100, h: 100 },
    ];
    const l = mergeLayout(sizes, o({ direction: 'grid', cols: 2, spacing: 4 }));
    expect([l.width, l.height]).toEqual([204, 204]);
    expect(l.rects[1]).toEqual({ x: 104, y: 25, w: 100, h: 50 });
    expect(l.rects[2]).toEqual({ x: 0, y: 104, w: 100, h: 100 });
  });
  it('thu nhỏ khi vượt giới hạn canvas', () => {
    const l = mergeLayout([{ w: 10000, h: 5000 }, { w: 10000, h: 5000 }], o({ direction: 'horizontal' }), 16384, 50_000_000);
    expect(l.scale).toBeLessThan(1);
    expect(l.width).toBeLessThanOrEqual(16384);
    expect(l.rects[1]!.x).toBeCloseTo(10000 * l.scale);
  });
  it('danh sách rỗng và tuỳ chọn hỏng', () => {
    expect(mergeLayout([], DEFAULTS).rects).toEqual([]);
    expect(sanitize({ cols: 99, direction: 'x', spacing: -5 })).toMatchObject({ cols: 10, direction: 'horizontal', spacing: 0 });
  });
});
