import { describe, expect, it } from 'vitest';
import { isRightAngle, outputGeometry, rotatedSize, sanitize, totalAngle } from './logic';

describe('xoay ảnh', () => {
  it('góc vuông đổi chiều rộng/cao chính xác', () => {
    expect(rotatedSize(400, 300, 0)).toEqual({ width: 400, height: 300 });
    expect(rotatedSize(400, 300, 90)).toEqual({ width: 300, height: 400 });
    expect(rotatedSize(400, 300, 180)).toEqual({ width: 400, height: 300 });
    expect(rotatedSize(400, 300, 270)).toEqual({ width: 300, height: 400 });
    expect(rotatedSize(400, 300, -90)).toEqual({ width: 300, height: 400 });
  });
  it('góc lẻ mở rộng khung bao', () => {
    const s = rotatedSize(100, 100, 45);
    expect(s.width).toBe(141);
    expect(s.height).toBe(141);
    const t = rotatedSize(200, 100, 30);
    expect(t.width).toBe(Math.round(200 * Math.cos(Math.PI / 6) + 100 * 0.5));
  });
  it('tổng góc chuẩn hoá', () => {
    expect(totalAngle({ quarter: 270, fine: 45 })).toBe(315);
    expect(totalAngle({ quarter: 0, fine: -10 })).toBe(350);
    expect(isRightAngle(totalAngle({ quarter: 90, fine: 0 }))).toBe(true);
    expect(isRightAngle(12.5)).toBe(false);
  });
  it('thu nhỏ khi vượt giới hạn canvas', () => {
    const g = outputGeometry(7000, 7000, 45);
    expect(g.limited).toBe(true);
    expect(g.width * g.height).toBeLessThanOrEqual(50_000_000);
    expect(g.scale).toBeLessThan(1);
  });
  it('làm sạch tuỳ chọn đã lưu', () => {
    expect(sanitize(null).quarter).toBe(90);
    expect(sanitize({ quarter: 45, fine: 99, color: 'red', format: 'gif' })).toMatchObject({
      quarter: 90,
      fine: 45,
      color: '#ffffff',
      format: 'keep',
    });
  });
});
