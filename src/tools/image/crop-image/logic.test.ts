import { describe, expect, it } from 'vitest';
import {
  clampRect,
  fitRatio,
  flipRect,
  initialRect,
  moveRect,
  resizeBy,
  resizeRect,
  rotateRect,
  setRectField,
  type Rect,
} from './logic';

const W = 1000;
const H = 600;
const inside = (r: Rect) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H;
const ratioOf = (r: Rect) => r.w / r.h;

describe('khung cắt', () => {
  it('khung ban đầu: toàn ảnh hoặc lớn nhất đúng tỉ lệ, đặt giữa', () => {
    expect(initialRect(W, H, null)).toEqual({ x: 0, y: 0, w: 1000, h: 600 });
    expect(initialRect(W, H, 1)).toEqual({ x: 200, y: 0, w: 600, h: 600 });
    const r = initialRect(W, H, 16 / 9);
    expect(r.w).toBe(1000);
    expect(r.h).toBe(563);
  });

  it('giới hạn khung trong ảnh', () => {
    expect(clampRect({ x: -50, y: 900, w: 2000, h: 100 }, W, H)).toEqual({ x: 0, y: 500, w: 1000, h: 100 });
    expect(moveRect({ x: 100, y: 100, w: 200, h: 200 }, 5000, -5000, W, H)).toEqual({
      x: 800,
      y: 0,
      w: 200,
      h: 200,
    });
  });

  it('kéo góc khi có tỉ lệ: giữ tỉ lệ, góc đối diện cố định, không ra ngoài ảnh', () => {
    const start = { x: 100, y: 100, w: 300, h: 300 };
    const r = resizeRect(start, 'se', 200, 50, 1, W, H);
    expect(r).toEqual({ x: 100, y: 100, w: 500, h: 500 });
    // kéo quá xa → bị chặn bởi đáy ảnh (600 - 100 = 500)
    const big = resizeRect(start, 'se', 2000, 2000, 1, W, H);
    expect(big).toEqual({ x: 100, y: 100, w: 500, h: 500 });
    const nw = resizeRect(start, 'nw', -500, -500, 4 / 3, W, H);
    expect(inside(nw)).toBe(true);
    expect(nw.x + nw.w).toBe(400);
    expect(nw.y + nw.h).toBe(400);
    expect(ratioOf(nw)).toBeCloseTo(4 / 3, 1);
    // thu nhỏ theo chiều dọc
    const shrink = resizeRect(start, 'se', 0, -200, 1, W, H);
    expect(shrink).toEqual({ x: 100, y: 100, w: 100, h: 100 });
  });

  it('kéo cạnh khi có tỉ lệ: giữ tâm theo chiều kia', () => {
    const start = { x: 400, y: 200, w: 200, h: 200 };
    const r = resizeRect(start, 'e', 100, 0, 1, W, H);
    expect(r).toEqual({ x: 400, y: 150, w: 300, h: 300 });
    const n = resizeRect(start, 'n', 0, -1000, 1, W, H);
    expect(inside(n)).toBe(true);
    expect(n.y + n.h).toBe(400);
    expect(n.w).toBe(n.h);
  });

  it('kéo tự do: không nhỏ hơn tối thiểu, không vượt ảnh', () => {
    const start = { x: 100, y: 100, w: 300, h: 200 };
    expect(resizeRect(start, 'w', 1000, 0, null, W, H)).toMatchObject({ x: 384, w: 16 });
    expect(resizeRect(start, 'ne', 5000, -5000, null, W, H)).toEqual({ x: 100, y: 0, w: 900, h: 300 });
  });

  it('đổi tỉ lệ giữ tâm, nằm trong khung cũ', () => {
    const r = fitRatio({ x: 0, y: 0, w: 1000, h: 600 }, 1, W, H);
    expect(r).toEqual({ x: 200, y: 0, w: 600, h: 600 });
  });

  it('bàn phím + ô nhập số giữ tỉ lệ và giới hạn', () => {
    const r = { x: 100, y: 100, w: 400, h: 300 };
    expect(resizeBy(r, 40, 0, 4 / 3, W, H)).toEqual({ x: 100, y: 100, w: 440, h: 330 });
    expect(resizeBy(r, -10, 5, null, W, H)).toEqual({ x: 100, y: 100, w: 390, h: 305 });
    expect(resizeBy(r, 5000, 0, 4 / 3, W, H)).toMatchObject({ h: 500 });
    expect(setRectField(r, 'w', 800, 4 / 3, W, H)).toEqual({ x: 100, y: 0, w: 800, h: 600 });
    expect(setRectField(r, 'x', 900, null, W, H)).toEqual({ x: 600, y: 100, w: 400, h: 300 });
    expect(setRectField(r, 'h', 5000, null, W, H)).toEqual({ x: 100, y: 0, w: 400, h: 600 });
  });

  it('xoay 90° và lật: khung theo ảnh', () => {
    const r = { x: 100, y: 50, w: 200, h: 100 };
    const cw = rotateRect(r, W, H, 1); // ảnh mới 600×1000
    expect(cw).toEqual({ x: 450, y: 100, w: 100, h: 200 });
    expect(rotateRect(cw, H, W, -1)).toEqual(r);
    expect(flipRect(r, W, H, 'h')).toEqual({ x: 700, y: 50, w: 200, h: 100 });
    expect(flipRect(r, W, H, 'v')).toEqual({ x: 100, y: 450, w: 200, h: 100 });
  });
});
