import { describe, expect, it } from 'vitest';
import { alignX, fillPlaceholders, formatToday } from './logic';

describe('thêm chữ vào PDF', () => {
  it('thay mã ngày/trang/tổng', () => {
    expect(fillPlaceholders('Trang {page}/{total} – {date}', { date: '07/12/2026', page: 3, total: 9 })).toBe('Trang 3/9 – 07/12/2026');
    expect(fillPlaceholders('{NGAY} {Trang} {tong}', { date: 'd', page: 1, total: 2 })).toBe('d 1 2');
    expect(fillPlaceholders('{khac}', { date: 'd', page: 1, total: 2 })).toBe('{khac}');
  });
  it('định dạng ngày', () => {
    const d = new Date(2026, 11, 7);
    expect(formatToday('vi', d)).toBe('07/12/2026');
    expect(formatToday('en', d)).toBe('Dec 7, 2026');
  });
  it('căn lề', () => {
    expect(alignX('left', 600, 100, 20)).toBe(20);
    expect(alignX('center', 600, 100, 20)).toBe(250);
    expect(alignX('right', 600, 100, 20)).toBe(480);
  });
});
