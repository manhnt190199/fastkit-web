import { describe, expect, it } from 'vitest';
import { computePlacement, MARGINS, MAX_PAGE_PT } from './logic';

describe('computePlacement', () => {
  it('A4 tự động: ảnh ngang → trang ngang, căn giữa, giữ tỉ lệ', () => {
    const p = computePlacement(4000, 3000, { size: 'a4', orientation: 'auto', margin: 'none' });
    expect(p.pageW).toBeCloseTo(841.89);
    expect(p.pageH).toBeCloseTo(595.28);
    expect(p.w / p.h).toBeCloseTo(4 / 3);
    expect(p.h).toBeCloseTo(595.28); // bị giới hạn bởi chiều cao
    expect(p.x).toBeCloseTo((p.pageW - p.w) / 2);
    expect(p.y).toBeCloseTo(0);
  });
  it('hướng dọc bắt buộc + lề', () => {
    const p = computePlacement(4000, 3000, { size: 'letter', orientation: 'portrait', margin: 'medium' });
    expect([p.pageW, p.pageH]).toEqual([612, 792]);
    expect(p.w).toBeCloseTo(612 - 2 * MARGINS.medium);
    expect(p.x).toBeCloseTo(MARGINS.medium);
    expect(p.y + p.h / 2).toBeCloseTo(396);
  });
  it('vừa khít ảnh: trang = ảnh (96 DPI) + lề; ảnh khổng lồ bị giới hạn', () => {
    const p = computePlacement(800, 600, { size: 'fit', orientation: 'landscape', margin: 'small' });
    expect(p.w).toBe(600);
    expect(p.h).toBe(450);
    expect(p.pageW).toBe(600 + 2 * MARGINS.small);
    expect(p.x).toBe(MARGINS.small);
    const big = computePlacement(30_000, 1000, { size: 'fit', orientation: 'auto', margin: 'none' });
    expect(big.pageW).toBeLessThanOrEqual(MAX_PAGE_PT);
  });
});
