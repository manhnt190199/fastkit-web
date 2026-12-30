import { describe, expect, it } from 'vitest';
import { IDENTITY } from '@/lib/image-kit/pixels';
import { applyFilters, blurRadius, buildMatrix, isNeutral, NEUTRAL, presetParams, PRESETS, sanitize } from './logic';

describe('chỉnh màu', () => {
  it('tham số trung tính → ma trận đơn vị, ảnh không đổi', () => {
    expect(buildMatrix(NEUTRAL)).toEqual(IDENTITY);
    const d = new Uint8ClampedArray([12, 34, 56, 255, 200, 100, 0, 128]);
    const copy = new Uint8ClampedArray(d);
    applyFilters(d, 2, 1, NEUTRAL);
    expect([...d]).toEqual([...copy]);
    expect(isNeutral(NEUTRAL)).toBe(true);
  });
  it('trắng đen 100% cho R = G = B', () => {
    const d = new Uint8ClampedArray([200, 30, 90, 255]);
    applyFilters(d, 1, 1, { ...NEUTRAL, grayscale: 100 });
    expect(Math.abs(d[0]! - d[1]!)).toBeLessThanOrEqual(1);
    expect(Math.abs(d[1]! - d[2]!)).toBeLessThanOrEqual(1);
  });
  it('bán kính làm mờ tỉ lệ theo kích thước ảnh', () => {
    expect(blurRadius(10, 1000)).toBe(10);
    expect(blurRadius(10, 4000)).toBe(40);
  });
  it('bộ lọc có sẵn hợp lệ', () => {
    for (const p of PRESETS) expect(sanitize(presetParams(p.id))).toEqual(presetParams(p.id));
    expect(isNeutral(presetParams('none'))).toBe(true);
    expect(isNeutral(presetParams('bw'))).toBe(false);
  });
  it('làm sạch giá trị ngoài khoảng', () => {
    expect(sanitize({ brightness: 999, hue: -999, blur: 'x' })).toMatchObject({ brightness: 100, hue: -180, blur: 0 });
  });
});
