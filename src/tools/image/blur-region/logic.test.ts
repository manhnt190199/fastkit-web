import { describe, expect, it } from 'vitest';
import { applyEffect, blockSize, blurRadiusFor, clampRegion, rectFromDrag, scaleRect } from './logic';

const noisy = (w: number, h: number) => {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < d.length; i += 4) {
    const v = ((i / 4) * 97) % 256;
    d.set([v, 255 - v, (v * 3) % 256, 255], i);
  }
  return d;
};
const distinct = (d: Uint8ClampedArray) => new Set(Array.from({ length: d.length / 4 }, (_, i) => d[i * 4])).size;

describe('che vùng ảnh', () => {
  it('kéo theo mọi hướng, giữ trong ảnh', () => {
    expect(rectFromDrag(100, 80, 20, 10, 500, 500)).toEqual({ x: 20, y: 10, w: 80, h: 70 });
    expect(rectFromDrag(-10, -10, 900, 50, 500, 400)).toEqual({ x: 0, y: 0, w: 500, h: 50 });
    expect(clampRegion({ x: 480, y: -5, w: 50, h: 1 }, 500, 400)).toEqual({ x: 450, y: 0, w: 50, h: 4 });
  });
  it('tô đen xoá sạch nội dung', () => {
    const d = noisy(10, 10);
    applyEffect(d, 10, 10, 'black', 5);
    expect(d.every((v, i) => (i % 4 === 3 ? v === 255 : v === 0))).toBe(true);
  });
  it('khảm/làm mờ giảm mạnh số giá trị khác nhau', () => {
    const a = noisy(64, 32);
    const before = distinct(a);
    applyEffect(a, 64, 32, 'pixelate', 1);
    expect(distinct(a)).toBeLessThanOrEqual(Math.ceil(64 / 4) * Math.ceil(32 / 4));
    expect(distinct(a)).toBeLessThan(before);
    const b = noisy(64, 32);
    applyEffect(b, 64, 32, 'blur', 5);
    // Sau làm mờ, hai điểm cạnh nhau gần như giống nhau
    expect(Math.abs(b[0]! - b[4]!)).toBeLessThan(20);
  });
  it('ô khảm tối thiểu 1/8 cạnh ngắn; bán kính mờ lớn', () => {
    expect(blockSize(400, 80, 1)).toBe(10);
    expect(blockSize(400, 80, 10)).toBeGreaterThan(30);
    expect(blurRadiusFor(20, 20, 1)).toBeGreaterThanOrEqual(6);
  });
  it('đổi tỉ lệ toạ độ phủ kín vùng', () => {
    expect(scaleRect({ x: 10, y: 10, w: 15, h: 15 }, 0.5)).toEqual({ x: 5, y: 5, w: 8, h: 8 });
  });
});
