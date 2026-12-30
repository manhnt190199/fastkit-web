import { describe, expect, it } from 'vitest';
import { clampSquare, initialSquare, outputSize, pan, setZoom, zoomOf } from './logic';

describe('khung cắt tròn', () => {
  it('khung ban đầu lớn nhất ở giữa', () => {
    expect(initialSquare(1200, 800)).toEqual({ x: 200, y: 0, s: 800 });
    expect(initialSquare(600, 900)).toEqual({ x: 0, y: 150, s: 600 });
  });
  it('giữ khung trong ảnh', () => {
    expect(clampSquare({ x: -50, y: 900, s: 5000 }, 1000, 800)).toEqual({ x: 0, y: 0, s: 800 });
    expect(clampSquare({ x: 990, y: 0, s: 1 }, 1000, 800)).toEqual({ x: 920, y: 0, s: 80 });
  });
  it('phóng to giữ tâm', () => {
    const q = initialSquare(1000, 1000);
    const z = setZoom(q, 1000, 1000, 2);
    expect(z).toEqual({ x: 250, y: 250, s: 500 });
    expect(zoomOf(z, 1000, 1000)).toBe(2);
    expect(setZoom(z, 1000, 1000, 99).s).toBe(100);
    expect(setZoom(z, 1000, 1000, 0.1).s).toBe(1000);
  });
  it('kéo ảnh theo tỉ lệ khung nhìn', () => {
    const q = { x: 250, y: 250, s: 500 };
    // khung nhìn 250 px → 1 px màn hình = 2 px ảnh
    expect(pan(q, 10, -5, 250, 1000, 1000)).toEqual({ x: 230, y: 260, s: 500 });
    expect(pan(q, 9999, 0, 250, 1000, 1000).x).toBe(0);
  });
  it('kích thước đầu ra', () => {
    expect(outputSize(512, { x: 0, y: 0, s: 100 })).toBe(512);
    expect(outputSize('original', { x: 0, y: 0, s: 333.4 })).toBe(333);
    expect(outputSize('original', { x: 0, y: 0, s: 9000 })).toBe(4096);
  });
});
