import { describe, expect, it } from 'vitest';
import { DEFAULTS, frameLayout, roundedRectPath, sanitize } from './logic';

describe('bố cục khung ảnh', () => {
  it('chỉ bo góc: canvas bằng ảnh', () => {
    const l = frameLayout(800, 600, { ...DEFAULTS, radius: 10 });
    expect([l.cw, l.ch, l.ix, l.iy]).toEqual([800, 600, 0, 0]);
    expect(l.ri).toBeCloseTo(60);
  });
  it('viền + đệm làm canvas lớn ra', () => {
    const l = frameLayout(1000, 500, { ...DEFAULTS, radius: 0, border: 2, padding: 4 });
    // cạnh ngắn 500 → viền 10, đệm 20
    expect(l.cw).toBe(1000 + 2 * 10 + 2 * 20);
    expect(l.ch).toBe(500 + 2 * 10 + 2 * 20);
    expect(l.ix).toBe(30);
    expect(l.bx).toBe(20);
    expect(l.rb).toBe(0);
  });
  it('bo tròn 50% cho ảnh vuông = hình tròn', () => {
    const l = frameLayout(400, 400, { ...DEFAULTS, radius: 50, border: 5 });
    expect(l.ri).toBe(200);
    expect(l.rb).toBe(l.bw / 2);
  });
  it('bóng đổ có chỗ trống', () => {
    const l = frameLayout(400, 400, { ...DEFAULTS, shadow: true, shadowSize: 5 });
    expect(l.shadowBlur).toBe(20);
    expect(l.cw).toBeGreaterThan(400);
    expect(l.ch).toBeGreaterThan(l.cw - 1);
  });
  it('đường bo góc không vượt nửa cạnh', () => {
    const calls: number[] = [];
    const ctx = {
      beginPath() {},
      closePath() {},
      moveTo(x: number) {
        calls.push(x);
      },
      arcTo(_a: number, _b: number, _c: number, _d: number, r: number) {
        calls.push(r);
      },
    };
    roundedRectPath(ctx, 0, 0, 100, 40, 999);
    expect(calls).toEqual([20, 20, 20, 20, 20]);
  });
  it('làm sạch tuỳ chọn', () => {
    expect(sanitize({ radius: 99, format: 'gif', borderColor: 'red' })).toMatchObject({
      radius: 50,
      format: 'png',
      borderColor: '#ffffff',
    });
  });
});
