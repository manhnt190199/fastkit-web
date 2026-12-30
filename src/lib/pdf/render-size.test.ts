import { describe, expect, it } from 'vitest';
import { fitRenderSize } from './render-size';

describe('fitRenderSize', () => {
  it('A4 ở 150 DPI không cần hạ', () => {
    const r = fitRenderSize(595.28, 841.89, 150);
    expect(r.reduced).toBe(false);
    expect(r.width).toBe(1240);
    expect(r.height).toBe(1753); // làm tròn xuống
    expect(r.dpi).toBe(150);
  });
  it('trang rất dài bị hạ theo cạnh tối đa', () => {
    const r = fitRenderSize(600, 14_400, 300, 16_384, 50_000_000);
    expect(r.reduced).toBe(true);
    expect(Math.max(r.width, r.height)).toBeLessThanOrEqual(16_384);
    expect(r.width * r.height).toBeLessThanOrEqual(50_000_000);
  });
  it('trang lớn bị hạ theo tổng số pixel', () => {
    const r = fitRenderSize(2384, 3370, 300, 16_384, 50_000_000); // A0
    expect(r.reduced).toBe(true);
    expect(r.width * r.height).toBeLessThanOrEqual(50_000_000);
    expect(r.dpi).toBeLessThan(300);
  });
});
