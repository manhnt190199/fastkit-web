import { describe, expect, it } from 'vitest';
import { findPageCuts, markBlankRows, planFit, shrinkBox } from './logic';

/** Tạo ảnh RGBA width×height: các hàng trong `ink` có một điểm đen. */
function image(width: number, height: number, ink: (y: number) => boolean): Uint8ClampedArray {
  const a = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    if (ink(y)) a.set([10, 10, 10, 255], (y * width + Math.floor(width / 2)) * 4);
  return a;
}

describe('markBlankRows', () => {
  it('đánh dấu hàng trắng, theo dải có offset', () => {
    const out = new Uint8Array(6);
    markBlankRows(
      image(8, 3, (y) => y === 1),
      8,
      3,
      out,
      3,
      1,
    );
    expect([...out]).toEqual([0, 0, 0, 1, 0, 1]);
  });

  it('màu nhạt gần trắng vẫn coi là trắng', () => {
    const a = new Uint8ClampedArray(4 * 4).fill(250);
    const out = new Uint8Array(1);
    markBlankRows(a, 4, 1, out);
    expect(out[0]).toBe(1);
  });
});

describe('findPageCuts', () => {
  it('ảnh vừa một trang → không cắt', () => {
    expect(findPageCuts(new Uint8Array(100), 100, 100)).toEqual([]);
  });

  it('cắt ở giữa khoảng trắng gần đáy trang nhất', () => {
    // dòng chữ cao 10, cách nhau 5 hàng trắng: chữ ở y mod 15 < 10
    const total = 300;
    const blank = Uint8Array.from({ length: total }, (_, y) => (y % 15 >= 10 ? 1 : 0));
    const cuts = findPageCuts(blank, total, 100);
    expect(cuts.length).toBeGreaterThanOrEqual(3);
    for (const c of cuts) expect(blank[c]).toBe(1); // không cắt ngang chữ
    expect(cuts[0]).toBeLessThanOrEqual(100);
    expect(cuts[0]).toBeGreaterThan(60);
    // mỗi đoạn ≤ trang
    const all = [0, ...cuts, total];
    for (let i = 1; i < all.length; i++) expect(all[i]! - all[i - 1]!).toBeLessThanOrEqual(100);
  });

  it('không có hàng trắng → cắt đúng khổ trang', () => {
    expect(findPageCuts(new Uint8Array(250), 250, 100)).toEqual([100, 200]);
  });

  it('không cắt quá cao (trang tối thiểu đầy 60%)', () => {
    const blank = new Uint8Array(200);
    blank[10] = 1; // chỉ có hàng trắng rất gần đầu trang
    expect(findPageCuts(blank, 200, 100)).toEqual([100]);
  });
});

describe('planFit / shrinkBox', () => {
  it('chọn cách đưa vào trang', () => {
    expect(planFit(1000, 1000)).toBe('exact');
    expect(planFit(1015, 1000)).toBe('exact');
    expect(planFit(1100, 1000)).toBe('shrink');
    expect(planFit(1400, 1000)).toBe('split');
    expect(planFit(1140, 1000, 0.15)).toBe('shrink');
  });

  it('thu nhỏ giữ tỉ lệ, canh giữa ngang', () => {
    const b = shrinkBox(600, 800, 600, 1000);
    expect(b.h).toBeCloseTo(800);
    expect(b.w).toBeCloseTo(480);
    expect(b.x).toBeCloseTo(60);
    expect(b.top).toBe(0);
  });
});
