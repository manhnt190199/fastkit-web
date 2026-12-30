import { describe, expect, it } from 'vitest';
import { fracToVisual, mmToPt, normRot, originForCenter, rotatedOffset, toUserSpace, visualSize } from './geometry';
import { detectPaper, paperPt, PAPERS } from './paper';
import { hexToRgb01 } from './font';

const box = { x: 10, y: 20, width: 600, height: 800 };

describe('hình học trang', () => {
  it('kích thước hiển thị theo góc xoay', () => {
    expect(visualSize(box, 0)).toEqual({ w: 600, h: 800 });
    expect(visualSize(box, 90)).toEqual({ w: 800, h: 600 });
    expect(normRot(-90)).toBe(270);
  });
  it('góc dưới-trái khi nhìn ứng với đúng góc của trang', () => {
    expect(toUserSpace(box, 0, 0, 0)).toEqual({ x: 10, y: 20 });
    // Xoay 90° theo chiều kim đồng hồ: góc dưới-trái khi nhìn là góc dưới-phải gốc
    expect(toUserSpace(box, 90, 0, 0)).toEqual({ x: 610, y: 20 });
    expect(toUserSpace(box, 180, 0, 0)).toEqual({ x: 610, y: 820 });
    expect(toUserSpace(box, 270, 0, 0)).toEqual({ x: 10, y: 820 });
    expect(toUserSpace(box, 90, 800, 600)).toEqual({ x: 10, y: 820 });
  });
  it('độ dời sau khi xoay', () => {
    expect(rotatedOffset(100, 50, -90)).toEqual({ dx: 0, dy: 100 });
    expect(rotatedOffset(100, 50, 0)).toEqual({ dx: 0, dy: 0 });
    const o = rotatedOffset(100, 50, -180);
    expect(o.dx).toBeCloseTo(100);
    expect(o.dy).toBeCloseTo(50);
  });
  it('gốc vẽ để tâm khối nằm đúng chỗ', () => {
    expect(originForCenter(50, 50, 20, 10, 0)).toEqual({ x: 40, y: 45 });
    const r = originForCenter(50, 50, 20, 10, 90);
    expect(r.x).toBeCloseTo(55);
    expect(r.y).toBeCloseTo(40);
  });
  it('tỉ lệ (gốc trên-trái) → toạ độ hiển thị (gốc dưới-trái)', () => {
    expect(fracToVisual({ x: 0.1, y: 0.2, w: 0.5, h: 0.25 }, 600, 800)).toEqual({ u: 60, v: 440, w: 300, h: 200 });
  });
  it('màu hex', () => {
    expect(hexToRgb01('#ff0000')).toEqual([1, 0, 0]);
    expect(hexToRgb01('0f0')).toEqual([0, 1, 0]);
    expect(hexToRgb01('xyz')).toEqual([0, 0, 0]);
  });
});

describe('khổ giấy', () => {
  it('nhận diện A4, A5 ngang, Letter, có dung sai', () => {
    expect(detectPaper(595.28, 841.89).paper?.id).toBe('a4');
    expect(detectPaper(612, 792).paper?.id).toBe('letter');
    const a5 = detectPaper(595, 420);
    expect(a5.paper?.id).toBe('a5');
    expect(a5.landscape).toBe(true);
    expect(detectPaper(mmToPt(211.5), mmToPt(295.8)).paper?.id).toBe('a4');
    expect(detectPaper(mmToPt(200), mmToPt(200)).paper).toBeNull();
  });
  it('mọi khổ chuẩn nhận diện lại được chính nó', () => {
    for (const p of PAPERS) {
      const s = paperPt(p, false);
      expect(detectPaper(s.width, s.height).paper?.id).toBe(p.id);
    }
  });
});
