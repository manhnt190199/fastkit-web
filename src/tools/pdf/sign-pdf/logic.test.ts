import { describe, expect, it } from 'vitest';
import { compactImages, initialPlacement, mid } from './logic';
import { removeLightBackground, alphaBounds, rectFromPoints } from '@/lib/pdf-kit/image-logic';

describe('ký tên PDF', () => {
  it('đặt chữ ký giữ tỉ lệ ảnh theo point và nằm trong trang', () => {
    const r = initialPlacement(0.5, 0.5, 400, 100, 600, 800, 0.25);
    expect(r.w).toBeCloseTo(0.25);
    // 0.25 * 600 = 150pt rộng → cao 37.5pt → 37.5/800
    expect(r.h).toBeCloseTo(37.5 / 800);
    expect(r.x).toBeCloseTo(0.375);
    const edge = initialPlacement(0.99, 0.99, 400, 100, 600, 800);
    expect(edge.x + edge.w).toBeLessThanOrEqual(1);
    expect(edge.y + edge.h).toBeLessThanOrEqual(1);
  });
  it('ảnh rất cao bị giới hạn nửa trang', () => {
    const r = initialPlacement(0.5, 0.5, 100, 1000, 600, 800, 0.5);
    expect(r.h).toBeCloseTo(0.5);
  });
  it('mid và compactImages', () => {
    expect(mid({ x: 0, y: 0 }, { x: 2, y: 4 })).toEqual({ x: 1, y: 2 });
    const c = compactImages([3, 1, 3]);
    expect(c.order).toEqual([1, 3]);
    expect(c.map.get(3)).toBe(1);
  });
  it('xoá nền trắng và cắt sát nét', () => {
    // 3×1: trắng, đen, xám nhạt
    const d = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 230, 230, 230, 255]);
    removeLightBackground(d, 240);
    expect(d[3]).toBe(0);
    expect(d[7]).toBe(255);
    expect(d[11]).toBeGreaterThan(0);
    expect(d[11]).toBeLessThan(255);
    expect(alphaBounds(d, 3, 1)).toEqual({ x: 1, y: 0, w: 2, h: 1 });
    expect(alphaBounds(new Uint8ClampedArray(8), 2, 1)).toBeNull();
  });
  it('khung kéo chuột chuẩn hoá', () => {
    expect(rectFromPoints(0.5, 0.6, 0.2, 0.1)).toEqual({ x: 0.2, y: 0.1, w: 0.3, h: 0.5 });
    expect(rectFromPoints(-0.2, 0.5, 1.4, 0.5).w).toBe(1);
  });
});
