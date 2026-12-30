import { describe, expect, it } from 'vitest';
import { rectToPixels, redactedPages } from './logic';

describe('che thông tin PDF', () => {
  it('danh sách trang có ô che', () => {
    expect(redactedPages([{ page: 3, x: 0, y: 0, w: 1, h: 1 }, { page: 1, x: 0, y: 0, w: 1, h: 1 }, { page: 3, x: 0, y: 0, w: 1, h: 1 }])).toEqual([1, 3]);
  });
  it('làm tròn ra ngoài và kẹp trong ảnh', () => {
    const r = rectToPixels({ x: 0.101, y: 0.2, w: 0.3, h: 0.1 }, 1000, 500, 1);
    // Luôn phủ trọn vùng 101..401 × 100..150
    expect(r.x).toBeLessThanOrEqual(100);
    expect(r.y).toBeLessThanOrEqual(99);
    expect(r.x + r.w).toBeGreaterThanOrEqual(402);
    expect(r.y + r.h).toBeGreaterThanOrEqual(151);
    expect(rectToPixels({ x: 0.9, y: 0.9, w: 0.2, h: 0.2 }, 100, 100, 2)).toEqual({ x: 88, y: 88, w: 12, h: 12 });
  });
});
