import { describe, expect, it } from 'vitest';
import { alphaFor, autoLevels, contentBounds, DEFAULTS, inkRgb, removeBackground, sanitize, withMargin } from './logic';

/** Ảnh giấy xám nhạt (230) với một nét mực xanh đậm ở (2..3, 1). */
function scan(w = 6, h = 4) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < d.length; i += 4) d.set([230, 228, 225, 255], i);
  for (const x of [2, 3]) d.set([30, 40, 120, 255], (1 * w + x) * 4);
  return d;
}

describe('tách nền chữ ký', () => {
  it('độ đục theo ngưỡng + độ mềm', () => {
    expect(alphaFor(250, 200, 40)).toBe(0);
    expect(alphaFor(200, 200, 40)).toBe(0);
    expect(alphaFor(180, 200, 40)).toBe(0.5);
    expect(alphaFor(100, 200, 40)).toBe(1);
    expect(alphaFor(199, 200, 0)).toBe(1);
  });
  it('giấy thành trong suốt, nét mực giữ lại', () => {
    const d = scan();
    removeBackground(d, { ...DEFAULTS, autoLevels: false }, null);
    expect(d[3]).toBe(0);
    expect(d[(1 * 6 + 2) * 4 + 3]).toBe(255);
    expect([...d.slice((1 * 6 + 2) * 4, (1 * 6 + 2) * 4 + 3)]).toEqual([30, 40, 120]);
  });
  it('cân bằng tự động làm giấy xám thành trắng → trong suốt cả khi ngưỡng cao', () => {
    const d = scan();
    const lv = autoLevels(d);
    expect(lv.hi).toBeGreaterThan(lv.lo);
    removeBackground(d, { ...DEFAULTS, threshold: 240, softness: 10 }, lv);
    expect(d[3]).toBe(0);
    expect(d[(1 * 6 + 3) * 4 + 3]).toBe(255);
  });
  it('đổi màu mực', () => {
    const d = scan();
    removeBackground(d, { ...DEFAULTS, autoLevels: false, ink: 'red' }, null);
    expect([...d.slice((1 * 6 + 2) * 4, (1 * 6 + 2) * 4 + 3)]).toEqual([200, 16, 46]);
    expect(inkRgb({ ink: 'custom', customInk: '#010203' })).toEqual([1, 2, 3]);
    expect(inkRgb({ ink: 'original', customInk: '#000000' })).toBeNull();
  });
  it('khung nội dung + lề', () => {
    const d = scan();
    removeBackground(d, { ...DEFAULTS, autoLevels: false }, null);
    const b = contentBounds(d, 6, 4)!;
    expect(b).toEqual({ x: 2, y: 1, w: 2, h: 1 });
    expect(withMargin(b, 50, 6, 4)).toEqual({ x: 1, y: 0, w: 4, h: 3 });
    expect(contentBounds(new Uint8ClampedArray(16), 2, 2)).toBeNull();
  });
  it('làm sạch tuỳ chọn', () => {
    expect(sanitize({ threshold: 999, ink: 'green' })).toMatchObject({ threshold: 255, ink: 'original' });
  });
});
