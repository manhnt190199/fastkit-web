import { describe, expect, it } from 'vitest';
import { dedupe, medianCut, paletteCss, paletteJson, sampleSize } from './logic';

function img(colors: [number, number, number, number][], counts: number[]): Uint8ClampedArray {
  const out: number[] = [];
  colors.forEach((c, i) => {
    for (let k = 0; k < counts[i]!; k++) out.push(...c);
  });
  return new Uint8ClampedArray(out);
}

describe('bảng màu median cut', () => {
  it('tách đúng hai màu, xếp theo tỉ lệ', () => {
    const d = img(
      [
        [255, 0, 0, 255],
        [0, 0, 255, 255],
      ],
      [30, 70],
    );
    const p = medianCut(d, 2);
    expect(p.map((s) => s.hex)).toEqual(['#0000FF', '#FF0000']);
    expect(p[0]!.share).toBeCloseTo(0.7);
  });
  it('ba nhóm màu, mỗi nhóm có biến thể nhỏ', () => {
    const d = img(
      [
        [250, 250, 250, 255],
        [245, 245, 245, 255],
        [20, 120, 40, 255],
        [24, 124, 44, 255],
        [200, 30, 30, 255],
      ],
      [40, 40, 30, 30, 20],
    );
    const p = medianCut(d, 3);
    expect(p).toHaveLength(3);
    expect(p[0]!.hex).toBe('#F8F8F8'); // trung bình 250 & 245
    expect(p.map((s) => s.hex)).toContain('#C81E1E');
  });
  it('bỏ qua điểm ảnh trong suốt; tất định', () => {
    const d = img(
      [
        [0, 0, 0, 0],
        [10, 200, 10, 255],
      ],
      [100, 5],
    );
    const a = medianCut(d, 4);
    expect(a).toEqual([{ r: 10, g: 200, b: 10, hex: '#0AC80A', share: 1 }]);
    expect(medianCut(d, 4)).toEqual(a);
    expect(medianCut(new Uint8ClampedArray(8), 3)).toEqual([]);
  });
  it('xuất CSS / JSON và gộp trùng', () => {
    const list = [
      { r: 1, g: 2, b: 3, hex: '#010203', share: 0.25 },
      { r: 1, g: 2, b: 3, hex: '#010203', share: 0.25 },
      { r: 255, g: 255, b: 255, hex: '#FFFFFF', share: 0.5 },
    ];
    expect(dedupe(list)).toHaveLength(2);
    expect(paletteCss(dedupe(list))).toContain('--color-1: #010203;');
    expect(JSON.parse(paletteJson(list))[2]).toEqual({ hex: '#FFFFFF', rgb: [255, 255, 255], share: 50 });
  });
  it('kích thước lấy mẫu', () => {
    expect(sampleSize(4000, 2000)).toEqual({ w: 200, h: 100 });
    expect(sampleSize(50, 40)).toEqual({ w: 50, h: 40 });
  });
});
