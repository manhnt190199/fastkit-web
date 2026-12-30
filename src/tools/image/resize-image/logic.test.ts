import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  isValid,
  linkedDimension,
  planResize,
  resizePlan,
  sanitizeOptions,
  type ResizeOptions,
} from './logic';

const o = (p: Partial<ResizeOptions>): ResizeOptions => ({ ...DEFAULTS, ...p });

describe('đổi kích thước ảnh', () => {
  it('theo chiều rộng hoặc chiều cao → giữ tỉ lệ', () => {
    expect(planResize(4000, 3000, o({ width: 1000, height: null }))).toMatchObject({ outW: 1000, outH: 750 });
    expect(planResize(4000, 3000, o({ width: null, height: 600 }))).toMatchObject({ outW: 800, outH: 600 });
  });

  it('theo phần trăm và cạnh dài', () => {
    expect(planResize(4000, 3000, o({ by: 'percent', percent: 25 }))).toMatchObject({
      outW: 1000,
      outH: 750,
    });
    expect(planResize(3000, 4000, o({ by: 'long', long: 1080 }))).toMatchObject({ outW: 810, outH: 1080 });
  });

  it('khung khác tỉ lệ: vừa khít / cắt / kéo giãn', () => {
    const box = { width: 400, height: 400 };
    expect(planResize(800, 400, o({ ...box, mode: 'fit' }))).toMatchObject({ outW: 400, outH: 200, sw: 800 });
    const cover = planResize(800, 400, o({ ...box, mode: 'cover' }));
    expect(cover).toMatchObject({ outW: 400, outH: 400, sx: 200, sy: 0, sw: 400, sh: 400 });
    expect(planResize(800, 400, o({ ...box, mode: 'stretch' }))).toMatchObject({
      outW: 400,
      outH: 400,
      sw: 800,
      sh: 400,
    });
  });

  it('không phóng to khi bật tuỳ chọn', () => {
    expect(planResize(500, 300, o({ width: 1920, height: null, noEnlarge: true }))).toMatchObject({
      outW: 500,
      outH: 300,
    });
    expect(planResize(500, 300, o({ by: 'percent', percent: 200, noEnlarge: true }))).toMatchObject({
      outW: 500,
    });
    expect(planResize(500, 300, o({ by: 'percent', percent: 200 }))).toMatchObject({ outW: 1000, outH: 600 });
    // cover với ảnh nhỏ: cắt đúng tỉ lệ ở độ phân giải gốc
    expect(
      planResize(500, 300, o({ width: 1000, height: 1000, mode: 'cover', noEnlarge: true })),
    ).toMatchObject({
      outW: 300,
      outH: 300,
    });
  });

  it('không vượt giới hạn canvas', () => {
    const g = planResize(10000, 5000, o({ by: 'percent', percent: 400 }));
    expect(g.limited).toBe(true);
    expect(Math.max(g.outW, g.outH)).toBeLessThanOrEqual(16384);
    expect(g.outW * g.outH).toBeLessThanOrEqual(50_000_000);
  });

  it('khoá tỉ lệ', () => {
    expect(linkedDimension(1920, 4000, 3000, 'width')).toBe(1440);
    expect(linkedDimension(1080, 4000, 3000, 'height')).toBe(1440);
  });

  it('kế hoạch xuất có vùng cắt và tên file', () => {
    const p = resizePlan(
      { kind: 'jpeg', name: 'a.jpg', width: 800, height: 400, size: 1 },
      o({ width: 400, height: 400, mode: 'cover' }),
      true,
    );
    expect(p.spec).toMatchObject({ sx: 200, sw: 400, outW: 400, outH: 400, type: 'image/jpeg' });
    expect(p.filename).toBe('a-400x400.jpg');
  });

  it('kiểm tra hợp lệ + làm sạch tuỳ chọn', () => {
    expect(isValid(o({ width: null, height: null }))).toBe(false);
    expect(isValid(o({ width: null, height: 5 }))).toBe(true);
    expect(sanitizeOptions({ width: -5, height: null, by: 'x', mode: 'y', format: 'gif' })).toMatchObject({
      width: 1920,
      height: null,
      by: 'pixels',
      mode: 'fit',
      format: 'keep',
    });
    expect(sanitizeOptions({ width: 99999 }).width).toBe(16384);
  });
});
