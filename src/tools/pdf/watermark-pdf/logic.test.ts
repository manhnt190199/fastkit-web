import { describe, expect, it } from 'vitest';
import { diagonalAngle, tileCenters } from './logic';

describe('watermark', () => {
  it('góc chéo trang', () => {
    expect(diagonalAngle(100, 100)).toBeCloseTo(45);
    expect(diagonalAngle(595, 842)).toBeCloseTo(54.75, 1);
  });
  it('lát gạch phủ trang và có giới hạn số ô', () => {
    const t = tileCenters(600, 800, 100, 20, 30);
    expect(t.length).toBeGreaterThan(6);
    expect(t.length).toBeLessThanOrEqual(120);
    expect(t.some((c) => c.y > 700)).toBe(true);
    expect(tileCenters(600, 800, 1, 1, 0, 50).length).toBeLessThanOrEqual(50);
  });
});
