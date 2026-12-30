import { describe, expect, it } from 'vitest';
import {
  IDENTITY,
  applyMatrix,
  boxBlur,
  brightnessMatrix,
  compose,
  contrastMatrix,
  invertMatrix,
  pixelate,
  saturationMatrix,
  sharpen,
  vignette,
} from './pixels';
import { hexToRgb, readableInk, rgbToHex, rgbToHsl } from './color';

const px = (...v: number[]) => new Uint8ClampedArray(v);
const solid = (w: number, h: number, r: number, g: number, b: number, a = 255) => {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < d.length; i += 4) d.set([r, g, b, a], i);
  return d;
};

describe('ma trận màu', () => {
  it('ghép với ma trận đơn vị không đổi', () => {
    const m = brightnessMatrix(20);
    expect(compose(IDENTITY, m)).toEqual(m);
    expect(compose(m, IDENTITY)).toEqual(m);
  });
  it('độ sáng, tương phản, âm bản', () => {
    const d = px(100, 100, 100, 255);
    applyMatrix(d, brightnessMatrix(10));
    expect(d[0]).toBe(115);
    const c = px(200, 128, 50, 255);
    applyMatrix(c, contrastMatrix(-100));
    expect([...c.slice(0, 3)]).toEqual([128, 128, 128]);
    const n = px(0, 100, 255, 7);
    applyMatrix(n, invertMatrix(1));
    expect([...n]).toEqual([255, 155, 0, 7]);
  });
  it('bão hoà 0 → xám', () => {
    const d = px(255, 0, 0, 255);
    applyMatrix(d, saturationMatrix(0));
    expect(d[0]).toBe(d[1]);
    expect(d[1]).toBe(d[2]);
  });
  it('áp nối tiếp = áp ma trận ghép', () => {
    const a = brightnessMatrix(30);
    const b = contrastMatrix(40);
    const d1 = px(10, 90, 200, 255);
    applyMatrix(d1, a);
    applyMatrix(d1, b);
    const d2 = px(10, 90, 200, 255);
    applyMatrix(d2, compose(a, b));
    for (let i = 0; i < 3; i++) expect(Math.abs(d1[i]! - d2[i]!)).toBeLessThanOrEqual(1);
  });
});

describe('làm mờ / làm nét / khảm', () => {
  it('ảnh một màu không đổi khi làm mờ', () => {
    const d = solid(20, 10, 40, 80, 120);
    boxBlur(d, 20, 10, 4);
    expect([...d.slice(0, 4)]).toEqual([40, 80, 120, 255]);
    expect([...d.slice(-4)]).toEqual([40, 80, 120, 255]);
  });
  it('làm mờ trải đều một điểm sáng', () => {
    const w = 21;
    const d = solid(w, w, 0, 0, 0);
    const c = (10 * w + 10) * 4;
    d[c] = 255;
    boxBlur(d, w, w, 3);
    expect(d[c]!).toBeLessThan(255);
    expect(d[c + 4]!).toBeGreaterThan(0);
  });
  it('làm nét giữ nguyên vùng phẳng, tăng độ tương phản ở cạnh', () => {
    const d = solid(5, 5, 100, 100, 100);
    sharpen(d, 5, 5, 1);
    expect(d[0]).toBe(100);
    const e = solid(4, 3, 50, 50, 50);
    for (let y = 0; y < 3; y++) for (let x = 2; x < 4; x++) e.set([200, 200, 200, 255], (y * 4 + x) * 4);
    sharpen(e, 4, 3, 1);
    expect(e[(1 * 4 + 1) * 4]!).toBeLessThan(50);
    expect(e[(1 * 4 + 2) * 4]!).toBeGreaterThan(200);
  });
  it('khảm lấy màu trung bình của ô', () => {
    const d = px(0, 0, 0, 255, 100, 100, 100, 255, 0, 0, 0, 255, 100, 100, 100, 255);
    pixelate(d, 2, 2, 2);
    expect([...d.slice(0, 4)]).toEqual([50, 50, 50, 255]);
    expect([...d.slice(12)]).toEqual([50, 50, 50, 255]);
  });
  it('viền tối: tâm giữ nguyên, góc tối hơn', () => {
    const d = solid(11, 11, 200, 200, 200);
    vignette(d, 11, 11, 1);
    expect(d[(5 * 11 + 5) * 4]).toBe(200);
    expect(d[0]!).toBeLessThan(20);
  });
});

describe('màu', () => {
  it('HEX ↔ RGB', () => {
    expect(rgbToHex({ r: 194, g: 65, b: 12 })).toBe('#C2410C');
    expect(hexToRgb('#c2410c')).toEqual({ r: 194, g: 65, b: 12 });
    expect(hexToRgb('fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb('xyz')).toBeNull();
  });
  it('RGB → HSL', () => {
    expect(rgbToHsl({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 100, l: 50 });
    expect(rgbToHsl({ r: 0, g: 0, b: 255 })).toEqual({ h: 240, s: 100, l: 50 });
    expect(rgbToHsl({ r: 128, g: 128, b: 128 })).toEqual({ h: 0, s: 0, l: 50 });
  });
  it('màu chữ dễ đọc', () => {
    expect(readableInk({ r: 255, g: 255, b: 0 })).toBe('#000000');
    expect(readableInk({ r: 20, g: 20, b: 80 })).toBe('#ffffff');
  });
});
