import { describe, expect, it } from 'vitest';
import { outputSize, scaleFor } from './logic';

describe('SVG sang PNG', () => {
  it('quy đổi chiều rộng / hệ số / DPI', () => {
    expect(scaleFor('width', 1200, 300)).toBe(4);
    expect(scaleFor('scale', 2, 300)).toBe(2);
    expect(scaleFor('dpi', 300, 300)).toBeCloseTo(3.125);
    expect(scaleFor('width', 512, 0)).toBe(0.5); // SVG không khai báo kích thước → mặc định 1024
    expect(scaleFor('scale', -1, 100)).toBe(1);
  });
  it('kích thước đầu ra giữ tỉ lệ và bị giới hạn', () => {
    expect(outputSize('width', 1000, 200, 100)).toMatchObject({ width: 1000, height: 500, limited: false });
    const big = outputSize('scale', 100, 1000, 1000);
    expect(big.limited).toBe(true);
    expect(big.width * big.height).toBeLessThanOrEqual(50_000_000);
  });
});
