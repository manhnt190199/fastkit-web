import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BLACK,
  WHITE,
  binarize,
  normalizeAlpha,
  num,
  pathData,
  pickPalette,
  presetForVariant,
  sanitizeOptions,
  traceParams,
  traceSize,
  tracedToSvg,
} from './logic';
import { traceLayers } from './trace';

/** Ảnh RGBA w×h tô bằng hàm màu. */
function image(w: number, h: number, color: (x: number, y: number) => [number, number, number, number]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) data.set(color(x, y), (y * w + x) * 4);
  return { width: w, height: h, data };
}

describe('tuỳ chọn', () => {
  it('giá trị hỏng → mặc định an toàn, kẹp trong khoảng', () => {
    expect(sanitizeOptions(null)).toMatchObject({ preset: 'logo', colors: 8, detail: 3, smoothing: 2, threshold: 128 });
    expect(sanitizeOptions({ preset: 'x', colors: 999, detail: -3, smoothing: '4', threshold: 0 })).toMatchObject({
      preset: 'logo',
      colors: 64,
      detail: 1,
      smoothing: 4,
      threshold: 1,
    });
  });
  it('biến thể trang chọn sẵn kiểu ảnh', () => {
    expect(presetForVariant('jpg-svg')).toBe('illustration');
    expect(presetForVariant('png-svg')).toBe('logo');
    expect(presetForVariant(undefined)).toBeUndefined();
  });
  it('tham số vẽ đường theo độ chi tiết / độ mượt', () => {
    const lo = traceParams(sanitizeOptions({ detail: 1, smoothing: 5 }));
    const hi = traceParams(sanitizeOptions({ detail: 5, smoothing: 1 }));
    expect(lo.pathomit).toBeGreaterThan(hi.pathomit);
    expect(lo.ltres).toBeGreaterThan(hi.ltres);
    expect(traceParams(sanitizeOptions({ preset: 'lineart' })).colorquantcycles).toBe(1);
  });
  it('thu nhỏ ảnh lớn trước khi vẽ đường, giữ tỉ lệ', () => {
    expect(traceSize(800, 600, 2_000_000)).toEqual({ w: 800, h: 600, scaled: false });
    const s = traceSize(4000, 3000, 2_000_000);
    expect(s.scaled).toBe(true);
    expect(s.w * s.h).toBeLessThanOrEqual(2_000_000);
    expect(s.w / s.h).toBeCloseTo(4 / 3, 2);
  });
});

describe('xử lý điểm ảnh', () => {
  it('nhị phân hoá: tối → đen, sáng/trong suốt → trắng; đảo được', () => {
    const d = new Uint8ClampedArray([10, 10, 10, 255, 240, 240, 240, 255, 0, 0, 0, 0]);
    expect(binarize(d, 128)).toBe(1);
    expect([...d]).toEqual([0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255]);
    const e = new Uint8ClampedArray([10, 10, 10, 255, 240, 240, 240, 255]);
    expect(binarize(e, 128, true)).toBe(1);
    expect([...e]).toEqual([255, 255, 255, 255, 0, 0, 0, 255]);
  });
  it('gom điểm ảnh trong suốt về một màu', () => {
    const d = new Uint8ClampedArray([255, 255, 255, 3, 9, 9, 9, 200]);
    normalizeAlpha(d);
    expect([...d]).toEqual([0, 0, 0, 0, 9, 9, 9, 200]);
  });
  it('bảng màu xác định, không trùng, ưu tiên màu chiếm nhiều diện tích', () => {
    const img = image(40, 40, (x, y) => (x < 30 ? [255, 255, 255, 255] : y < 20 ? [200, 0, 0, 255] : [0, 0, 200, 255]));
    const p1 = pickPalette(img.data, 40, 40, 8);
    const p2 = pickPalette(img.data, 40, 40, 8);
    expect(p1).toEqual(p2);
    expect(p1).toHaveLength(3); // chỉ có 3 màu khác nhau
    expect(p1[0]).toEqual(WHITE);
    expect(p1).toContainEqual({ r: 200, g: 0, b: 0, a: 255 });
  });
});

describe('dựng SVG', () => {
  it('số gọn, không có -0', () => {
    expect(num(1.25, 1)).toBe('1.3');
    expect(num(2, 1)).toBe('2');
    expect(num(-0.04, 1)).toBe('0');
    expect(num(0.5, 3)).toBe('0.5');
  });
  it('dữ liệu path đóng kín, có đường cong bậc 2', () => {
    expect(
      pathData([
        [
          { type: 'L', x1: 0, y1: 0, x2: 10, y2: 0 },
          { type: 'Q', x1: 10, y1: 0, x2: 10, y2: 10, x3: 0, y3: 10 },
          { type: 'L', x1: 0, y1: 10, x2: 0, y2: 0 },
        ],
      ]),
    ).toBe('M0 0L10 0Q10 10 0 10L0 0Z');
  });
  it('bỏ lớp trong suốt, lớp lớn vẽ trước, giữ kích thước hiển thị gốc', () => {
    const sq = [[{ type: 'L' as const, x1: 0, y1: 0, x2: 1, y2: 1 }]];
    const { svg, layers } = tracedToSvg(
      {
        width: 100,
        height: 50,
        layers: [
          { color: { r: 255, g: 0, b: 0, a: 255 }, area: 10, paths: sq },
          { color: { r: 0, g: 0, b: 0, a: 0 }, area: 999, paths: sq },
          { color: { r: 0, g: 0, b: 255, a: 255 }, area: 100, paths: sq },
        ],
      },
      { outW: 1000, outH: 500, stroke: false },
    );
    expect(layers).toBe(2);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="1000" height="500" viewBox="0 0 100 50">/);
    expect(svg.indexOf('#0000ff')).toBeLessThan(svg.indexOf('#ff0000'));
    expect(svg).not.toContain('#000000');
    expect(svg).not.toMatch(/<script|on\w+=|href/i);
  });
});

describe('vẽ đường thật bằng imagetracerjs', () => {
  it('hình vuông đen trên nền trắng → một đường viền khép kín đúng vị trí', () => {
    const img = image(32, 32, (x, y) => (x >= 8 && x < 24 && y >= 8 && y < 24 ? [0, 0, 0, 255] : [255, 255, 255, 255]));
    binarize(img.data, 128);
    const p = traceParams(sanitizeOptions({ preset: 'lineart' }));
    const traced = traceLayers(img, [BLACK, WHITE], p, (k) => k === 0);
    expect(traced.layers).toHaveLength(1);
    const paths = traced.layers[0]!.paths;
    expect(paths).toHaveLength(1);
    const xs = paths[0]!.flatMap((s) => [s.x1, s.x2]);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(7);
    expect(Math.max(...xs)).toBeLessThanOrEqual(25);
    const { svg } = tracedToSvg(traced, { outW: 32, outH: 32, stroke: false });
    expect(svg).toContain('fill="#000000"');
  });
  it('vòng tròn có lỗ: đường ngoài + đường lỗ trong cùng lớp (evenodd)', () => {
    const img = image(40, 40, (x, y) => {
      const r = Math.hypot(x - 20, y - 20);
      return r < 15 && r > 7 ? [200, 0, 0, 255] : [0, 0, 0, 0];
    });
    normalizeAlpha(img.data);
    const pal = pickPalette(img.data, 40, 40, 4);
    const traced = traceLayers(img, pal, traceParams(sanitizeOptions({ detail: 5 })), (_k, c) => c.a >= 13);
    expect(traced.layers).toHaveLength(1);
    expect(traced.layers[0]!.paths.length).toBe(2);
    expect(tracedToSvg(traced, { outW: 40, outH: 40, stroke: true }).svg).toContain('fill-rule="evenodd"');
  });
  it('mã công cụ không chèn SVG vào DOM, chỉ hiển thị qua <img>', () => {
    const src = readFileSync(new URL('./Tool.tsx', import.meta.url), 'utf8');
    expect(src).not.toMatch(/innerHTML|dangerouslySetInnerHTML|DOMParser|appendChild|<object|<iframe|<embed/);
  });
});
