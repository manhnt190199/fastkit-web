import { describe, expect, it } from 'vitest';
import {
  aspectOf,
  coversFrame,
  drawParams,
  guideFor,
  initialView,
  layoutSheet,
  mmToPt,
  photoPx,
  SHEET_10x15,
  SHEET_A4,
  SIZES,
  zoomView,
  panView,
  clampView,
} from './logic';

describe('kích thước ảnh thẻ ở 300 DPI', () => {
  it('cm → pixel', () => {
    expect(photoPx(SIZES['3x4'])).toEqual({ width: 354, height: 472 });
    expect(photoPx(SIZES['4x6'])).toEqual({ width: 472, height: 709 });
    expect(photoPx(SIZES['2x3'])).toEqual({ width: 236, height: 354 });
    expect(photoPx(SIZES['35x45'])).toEqual({ width: 413, height: 531 });
    expect(photoPx(SIZES['2x2in'])).toEqual({ width: 600, height: 600 });
  });
  it('đường căn chỉnh nằm trong khung, theo thứ tự đỉnh đầu < mắt < cằm', () => {
    for (const s of Object.values(SIZES)) {
      const g = guideFor(s);
      expect(g.crown).toBeGreaterThan(0);
      expect(g.crown).toBeLessThan(g.eye);
      expect(g.eye).toBeLessThan(g.chin);
      expect(g.chin).toBeLessThan(1);
      expect(g.faceRx).toBeGreaterThan(0.15);
      expect(g.faceRx).toBeLessThan(0.5);
    }
    // 2×2 inch: mắt cách đáy 56–69% chiều cao
    const us = guideFor(SIZES['2x2in']);
    expect(1 - us.eye).toBeGreaterThanOrEqual(0.56);
    expect(1 - us.eye).toBeLessThanOrEqual(0.69);
  });
});

describe('trang in 10×15 cm (4×6 inch)', () => {
  it('3×4: 9 ảnh, giấy dọc 1200×1800 px', () => {
    const l = layoutSheet(SHEET_10x15, SIZES['3x4']);
    expect(l).toMatchObject({ width: 1200, height: 1800, cols: 3, rows: 3, count: 9, landscape: false });
    expect(l.photoW).toBe(354);
  });
  it('4×6: 4 ảnh; 2×3: xoay giấy ngang được 18 ảnh', () => {
    expect(layoutSheet(SHEET_10x15, SIZES['4x6'])).toMatchObject({ count: 4, landscape: false });
    const l = layoutSheet(SHEET_10x15, SIZES['2x3']);
    expect(l).toMatchObject({ cols: 6, rows: 3, count: 18, landscape: true, width: 1800, height: 1200 });
  });
  it('mọi ô nằm trong trang, không chồng nhau, lưới căn giữa', () => {
    for (const s of Object.values(SIZES)) {
      const l = layoutSheet(SHEET_10x15, s);
      expect(l.count).toBeGreaterThan(0);
      for (const c of l.cells) {
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(c.x + l.photoW).toBeLessThanOrEqual(l.width);
        expect(c.y + l.photoH).toBeLessThanOrEqual(l.height);
      }
      for (let i = 1; i < l.cells.length; i++) {
        const a = l.cells[i - 1]!;
        const b = l.cells[i]!;
        if (a.y === b.y) expect(b.x - a.x).toBeGreaterThanOrEqual(l.photoW);
      }
      const first = l.cells[0]!;
      const last = l.cells[l.cells.length - 1]!;
      expect(Math.abs(first.x - (l.width - (last.x + l.photoW)))).toBeLessThanOrEqual(1);
    }
  });
  it('A4: 3×4 được nhiều ảnh, đổi mm → pt', () => {
    const l = layoutSheet(SHEET_A4, SIZES['3x4']);
    expect(l.count).toBe(36); // 6 cột × 6 hàng
    expect(mmToPt(25.4)).toBeCloseTo(72);
  });
});

describe('kéo / zoom / xoay ảnh dưới khung', () => {
  const A = aspectOf(SIZES['3x4']);
  it('mặc định ảnh phủ kín khung', () => {
    const v = initialView(A);
    expect(coversFrame(v, 3000, 4000, A)).toBe(true);
    expect(coversFrame(v, 4000, 3000, A)).toBe(true);
    // kéo lệch → lộ nền
    expect(coversFrame(panView(v, 0.3, 0, A), 3000, 4000, A)).toBe(false);
    // xoay ở zoom 1 → lộ góc; zoom lên thì phủ lại
    const r = { ...v, rot: 8 };
    expect(coversFrame(r, 3000, 4000, A)).toBe(false);
    expect(coversFrame({ ...r, zoom: 1.3 }, 3000, 4000, A)).toBe(true);
  });
  it('zoom quanh tâm giữ tâm, có giới hạn', () => {
    const v = zoomView(initialView(A), 2, A);
    expect(v.zoom).toBe(2);
    expect(v.cx).toBeCloseTo(0.5);
    expect(v.cy).toBeCloseTo(A / 2);
    expect(zoomView(v, 1000, A).zoom).toBe(8);
    expect(clampView({ cx: 9, cy: -9, zoom: 1, rot: 45 }, A)).toMatchObject({ cx: 1.5, rot: 10 });
  });
  it('thông số vẽ khớp giữa xem trước và xuất (tỉ lệ theo chiều rộng canvas)', () => {
    const v = { cx: 0.5, cy: A / 2, zoom: 1, rot: 0 };
    const out = drawParams(v, 3000, 4000, A, 354);
    expect(out.tx).toBeCloseTo(177);
    expect(out.dw).toBeCloseTo(354);
    expect(out.dh).toBeCloseTo(472);
    const prev = drawParams(v, 3000, 4000, A, 177);
    expect(prev.dw * 2).toBeCloseTo(out.dw);
  });
});
