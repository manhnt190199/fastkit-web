import { describe, expect, it } from 'vitest';
import { autoLandscape, fitInCell, nupCells, nupGrid, sheetCount } from './logic';

describe('N-up', () => {
  it('lưới theo số trang và hướng', () => {
    expect(nupGrid(2, true)).toEqual({ cols: 2, rows: 1 });
    expect(nupGrid(2, false)).toEqual({ cols: 1, rows: 2 });
    expect(nupGrid(6, false)).toEqual({ cols: 2, rows: 3 });
    expect(nupGrid(8, true)).toEqual({ cols: 4, rows: 2 });
    expect(nupGrid(9, false)).toEqual({ cols: 3, rows: 3 });
  });
  it('ô theo hàng và theo cột, có lề và khoảng cách', () => {
    const row = nupCells(100, 200, 2, 2, 10, 4, 'row');
    expect(row[0]).toEqual({ x: 10, y: 102, w: 38, h: 88 });
    expect(row[1]!.x).toBe(52);
    expect(row[1]!.y).toBe(102);
    expect(row[2]!.x).toBe(10);
    expect(row[2]!.y).toBe(10);
    const col = nupCells(100, 200, 2, 2, 10, 4, 'column');
    expect(col[1]).toEqual(row[2]);
  });
  it('thu nhỏ vừa ô và căn giữa', () => {
    const f = fitInCell({ x: 0, y: 0, w: 100, h: 100 }, 200, 100);
    expect(f.scale).toBe(0.5);
    expect(f.x).toBe(0);
    expect(f.y).toBe(25);
  });
  it('tự chọn hướng: 2 trang dọc A4 → tờ ngang', () => {
    expect(autoLandscape(2, 595, 842, 595, 842)).toBe(true);
    expect(autoLandscape(4, 595, 842, 595, 842)).toBe(false);
    expect(sheetCount(5, 4)).toBe(2);
  });
});
