import { describe, expect, it } from 'vitest';
import {
  DEFAULT_OPTIONS,
  icnsPlan,
  icoPlan,
  iconLayout,
  nativeIconSize,
  pngPlan,
  renderSizes,
  sanitizeOptions,
  upscaledSizes,
} from './logic';

describe('tuỳ chọn', () => {
  it('mặc định: đủ 7 cỡ, chỉ xuất ICO, 256 PNG + bitmap', () => {
    expect(sanitizeOptions(null)).toEqual(DEFAULT_OPTIONS);
    expect(DEFAULT_OPTIONS.sizes).toEqual([16, 24, 32, 48, 64, 128, 256]);
  });
  it('làm sạch giá trị lạ', () => {
    const o = sanitizeOptions({
      fit: 'x',
      padding: 99,
      radius: -5,
      bgColor: 'red',
      sizes: [300, 32, 16, '48'],
      ico: false,
      icns: false,
      png: false,
    });
    expect(o.fit).toBe('contain');
    expect(o.padding).toBe(30);
    expect(o.radius).toBe(0);
    expect(o.bgColor).toBe('#ffffff');
    expect(o.sizes).toEqual([16, 32]);
    // Không chọn định dạng nào → quay về ICO
    expect(o.ico).toBe(true);
    expect(sanitizeOptions({ sizes: [] }).sizes).toHaveLength(7);
    expect(sanitizeOptions({ ico: false, icns: true }).ico).toBe(false);
  });
});

describe('bố cục trong ô vuông', () => {
  const base = { padding: 0, radius: 0, background: 'transparent' as const };
  it('giữ nguyên: cả ảnh nằm trong ô, căn giữa', () => {
    const l = iconLayout(200, 100, 100, { ...base, fit: 'contain' });
    expect(l.draw).toEqual({ x: 0, y: 25, w: 100, h: 50 });
    expect(l.clip).toEqual(l.draw);
    expect(l.tile).toEqual(l.draw);
  });
  it('cắt vuông: phủ kín, lấy phần giữa', () => {
    const l = iconLayout(200, 100, 100, { ...base, fit: 'cover' });
    expect(l.draw).toEqual({ x: -50, y: 0, w: 200, h: 100 });
    expect(l.clip).toEqual({ x: 0, y: 0, w: 100, h: 100 });
  });
  it('khoảng đệm, bo góc, màu nền', () => {
    const l = iconLayout(100, 100, 100, { fit: 'cover', padding: 10, radius: 50, background: 'color' });
    expect(l.clip).toEqual({ x: 10, y: 10, w: 80, h: 80 });
    expect(l.tile).toEqual({ x: 0, y: 0, w: 100, h: 100 });
    expect(l.radius).toBe(50);
    const t = iconLayout(100, 100, 100, { fit: 'cover', padding: 10, radius: 25, background: 'transparent' });
    expect(t.tile).toEqual({ x: 10, y: 10, w: 80, h: 80 });
    expect(t.radius).toBe(20);
  });
});

describe('cỡ dựng được từ ảnh gốc', () => {
  it('theo cạnh ngắn (cắt vuông) hoặc cạnh dài (giữ nguyên), tính cả khoảng đệm', () => {
    expect(nativeIconSize(400, 200, 'cover', 0)).toBe(200);
    expect(nativeIconSize(400, 200, 'contain', 0)).toBe(400);
    expect(nativeIconSize(160, 160, 'contain', 10)).toBe(200);
    expect(nativeIconSize(10, 10, 'cover', 0, true)).toBe(Infinity);
  });
  it('cảnh báo các cỡ bị phóng to', () => {
    expect(upscaledSizes([16, 32, 128, 256], 100)).toEqual([128, 256]);
    expect(upscaledSizes([16, 256], 256)).toEqual([]);
  });
});

describe('kế hoạch từng định dạng', () => {
  it('ICO: từ nhỏ đến lớn, 256 PNG, còn lại bitmap; tuỳ chọn tất cả PNG', () => {
    expect(icoPlan([256, 16, 48], false)).toEqual([
      { size: 16, format: 'bmp' },
      { size: 48, format: 'bmp' },
      { size: 256, format: 'png' },
    ]);
    expect(icoPlan([16, 256], true).map((e) => e.format)).toEqual(['png', 'png']);
  });
  it('ICNS: ảnh lớn → đủ 8 khối (không dùng icp4/5/6); ảnh nhỏ → bỏ khối lớn hơn ảnh nhưng giữ tới 128 px', () => {
    expect(icnsPlan(1024).use).toHaveLength(8);
    expect(icnsPlan(Infinity).skipped).toEqual([]);
    const p = icnsPlan(300);
    expect(p.use).toEqual(['ic11', 'ic12', 'ic07', 'ic13', 'ic08']);
    expect(p.skipped).toEqual(['ic14', 'ic09', 'ic10']);
    expect(icnsPlan(40).use).toEqual(['ic11', 'ic12', 'ic07']);
  });
  it('PNG: cỡ đã chọn + 512/1024 khi ảnh đủ lớn', () => {
    expect(pngPlan([32, 16], 600)).toEqual([16, 32, 512]);
    expect(pngPlan([256], 5000)).toEqual([256, 512, 1024]);
  });
  it('mỗi cỡ chỉ vẽ một lần cho mọi định dạng', () => {
    expect(renderSizes({ sizes: [16, 256], ico: true, icns: false, png: false }, 2000)).toEqual([16, 256]);
    expect(renderSizes({ sizes: [16, 24], ico: true, icns: true, png: true }, 2000)).toEqual([
      16, 24, 32, 64, 128, 256, 512, 1024,
    ]);
  });
});
