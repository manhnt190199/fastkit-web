import { describe, expect, it } from 'vitest';
import { anchorCenter, fontSizeForWidth, rotatedBox, sanitize, tileCenters } from './logic';

describe('vị trí watermark', () => {
  it('lưới 9 ô có lề', () => {
    expect(anchorCenter('tl', 1000, 800, 200, 100, 20)).toEqual({ x: 120, y: 70 });
    expect(anchorCenter('br', 1000, 800, 200, 100, 20)).toEqual({ x: 880, y: 730 });
    expect(anchorCenter('c', 1000, 800, 200, 100, 20)).toEqual({ x: 500, y: 400 });
    expect(anchorCenter('t', 1000, 800, 200, 100, 20)).toEqual({ x: 500, y: 70 });
    expect(anchorCenter('r', 1000, 800, 200, 100, 20)).toEqual({ x: 880, y: 400 });
  });
  it('watermark to hơn ảnh → căn giữa', () => {
    expect(anchorCenter('tl', 100, 100, 300, 50, 10).x).toBe(50);
  });
  it('lát chéo phủ cả bốn góc ảnh', () => {
    const W = 1200;
    const H = 800;
    const w = 200;
    const h = 40;
    const pts = tileCenters(W, H, w, h, 80);
    expect(pts.length).toBeGreaterThan(10);
    // Với góc 0°, mỗi góc ảnh (tính từ tâm) phải nằm trong tầm một ô gần nhất
    for (const [cx, cy] of [
      [-W / 2, -H / 2],
      [W / 2, -H / 2],
      [-W / 2, H / 2],
      [W / 2, H / 2],
    ] as const) {
      const near = pts.some((p) => Math.abs(p.x - cx) <= w * 1.8 && Math.abs(p.y - cy) <= h * 1.8);
      expect(near).toBe(true);
    }
  });
  it('khung bao khi xoay', () => {
    const b = rotatedBox(100, 20, 90);
    expect(b.w).toBeCloseTo(20);
    expect(b.h).toBeCloseTo(100);
  });
  it('cỡ chữ theo bề rộng mong muốn', () => {
    expect(fontSizeForWidth(300, 600)).toBe(50);
    expect(fontSizeForWidth(300, 0)).toBe(100);
  });
  it('làm sạch tuỳ chọn', () => {
    const o = sanitize({ opacity: 500, size: -1, position: 'zz', layout: 'tile', text: 'x'.repeat(500) });
    expect(o.opacity).toBe(100);
    expect(o.size).toBe(2);
    expect(o.position).toBe('br');
    expect(o.layout).toBe('tile');
    expect(o.text.length).toBe(200);
  });
});
