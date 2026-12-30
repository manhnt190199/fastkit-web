import { describe, expect, it } from 'vitest';
import { fontPx, hitTest, layoutBlock, moveBox, newBox, splitLines } from './logic';

describe('bố cục chữ', () => {
  it('khối nhiều dòng có tâm đúng chỗ', () => {
    const b = layoutBlock([100, 60], 20, 'center', 200, 100);
    expect(b.w).toBe(100);
    expect(b.h).toBe(50);
    expect(b.x).toBe(150);
    expect(b.y).toBe(75);
    expect(b.lines).toEqual([
      { x: 200, y: 87.5 },
      { x: 200, y: 112.5 },
    ]);
  });
  it('căn trái/phải dùng mép khối', () => {
    expect(layoutBlock([100], 20, 'left', 200, 100).lines[0]!.x).toBe(150);
    expect(layoutBlock([100], 20, 'right', 200, 100).lines[0]!.x).toBe(250);
  });
  it('tách dòng, giữ chữ tiếng Việt', () => {
    expect(splitLines('Chúc mừng\r\nnăm mới')).toEqual(['Chúc mừng', 'năm mới']);
  });
  it('cỡ chữ theo cạnh ngắn', () => {
    expect(fontPx(10, 2000, 1000)).toBe(100);
    expect(fontPx(0, 10, 10)).toBe(4);
  });
  it('chạm chọn ô trên cùng', () => {
    const boxes = [
      { id: 1, rect: { x: 0, y: 0, w: 100, h: 100 } },
      { id: 2, rect: { x: 50, y: 50, w: 100, h: 100 } },
    ];
    expect(hitTest(boxes, 75, 75)).toBe(2);
    expect(hitTest(boxes, 10, 10)).toBe(1);
    expect(hitTest(boxes, 300, 300)).toBeNull();
    expect(hitTest(boxes, 155, 155, 10)).toBe(2);
  });
  it('di chuyển giữ trong ảnh', () => {
    const b = newBox('A');
    expect(moveBox(b, 1, -1)).toMatchObject({ x: 1, y: 0 });
    expect(moveBox(b, 0.1, 0.1).x).toBeCloseTo(0.6);
  });
});
