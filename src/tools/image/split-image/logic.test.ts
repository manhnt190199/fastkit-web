import { describe, expect, it } from 'vitest';
import { squareTilesCrop, tileName, tileRects } from './logic';

describe('chia lưới', () => {
  it('ô liền khít, phủ kín ảnh', () => {
    const tiles = tileRects({ x: 0, y: 0, w: 1000, h: 501 }, 3, 3);
    expect(tiles).toHaveLength(9);
    const area = tiles.reduce((s, t) => s + t.w * t.h, 0);
    expect(area).toBe(1000 * 501);
    expect(tiles[0]).toMatchObject({ row: 1, col: 1, x: 0, y: 0 });
    expect(tiles[8]!.x + tiles[8]!.w).toBe(1000);
    expect(tiles[8]!.y + tiles[8]!.h).toBe(501);
    expect(tiles[1]!.x).toBe(tiles[0]!.w);
  });
  it('3×1 cho Instagram panorama', () => {
    const t = tileRects({ x: 0, y: 0, w: 3240, h: 1080 }, 1, 3);
    expect(t.map((x) => [x.x, x.w, x.h])).toEqual([
      [0, 1080, 1080],
      [1080, 1080, 1080],
      [2160, 1080, 1080],
    ]);
  });
  it('cắt giữa để ô vuông', () => {
    expect(squareTilesCrop(4000, 1000, 1, 3)).toEqual({ x: 500, y: 0, w: 3000, h: 1000 });
    expect(squareTilesCrop(900, 1200, 3, 3)).toEqual({ x: 0, y: 150, w: 900, h: 900 });
    expect(squareTilesCrop(300, 100, 1, 3)).toEqual({ x: 0, y: 0, w: 300, h: 100 });
  });
  it('tên file theo vị trí, đệm số 0', () => {
    const [t] = tileRects({ x: 0, y: 0, w: 10, h: 10 }, 1, 1);
    expect(tileName('anh', t!, 3, 3, 'jpg', { row: 'hang', col: 'cot' })).toBe('anh_hang1_cot1.jpg');
    expect(tileName('a', { ...t!, row: 2, col: 3 }, 10, 10, 'png')).toBe('a_r02_c03.png');
  });
  it('giới hạn số hàng/cột', () => {
    expect(tileRects({ x: 0, y: 0, w: 100, h: 100 }, 50, 0)).toHaveLength(10);
  });
});
