import { describe, expect, it } from 'vitest';
import { clampSize, containRect, coverCrop, dragFocus, PRESETS } from './logic';

describe('ảnh mạng xã hội', () => {
  it('vừa khung: căn giữa, giữ tỉ lệ', () => {
    expect(containRect(2000, 1000, 1080, 1080)).toEqual({ x: 0, y: 270, w: 1080, h: 540 });
    expect(containRect(1000, 2000, 1600, 900)).toEqual({ x: 575, y: 0, w: 450, h: 900 });
  });
  it('lấp đầy: vùng cắt đúng tỉ lệ, theo điểm lấy nét, không ra ngoài ảnh', () => {
    expect(coverCrop(4000, 3000, 1080, 1080)).toEqual({ x: 500, y: 0, w: 3000, h: 3000 });
    expect(coverCrop(4000, 3000, 1080, 1080, 0, 0.5)).toEqual({ x: 0, y: 0, w: 3000, h: 3000 });
    expect(coverCrop(4000, 3000, 1080, 1080, 1, 0.5).x).toBe(1000);
    const c = coverCrop(1000, 1000, 1500, 500, 0.5, 0.9);
    expect(c.w / c.h).toBeCloseTo(3);
    expect(c.y + c.h).toBeLessThanOrEqual(1000);
  });
  it('kéo ảnh đổi điểm lấy nét', () => {
    const crop = coverCrop(4000, 3000, 1080, 1080);
    // khung hiển thị 300 px ↔ 3000 px nguồn → 1 px = 10 px; kéo phải 50 px → tâm lùi 500 px
    const f = dragFocus(50, 0, 300, crop, 4000, 3000);
    expect(f.x).toBeCloseTo((2000 - 500) / 4000);
    expect(f.y).toBeCloseTo(0.5);
  });
  it('danh sách cỡ hợp lệ, không trùng id', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    for (const p of PRESETS) expect(p.w * p.h).toBeGreaterThan(100_000);
    expect(clampSize(5)).toBe(16);
    expect(clampSize(99999)).toBe(8000);
  });
});
