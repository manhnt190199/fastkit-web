/** Kiểm tra nhanh: 6 công cụ phong thủy render được (SSR) với giá trị mặc định và hiện đúng kết quả chính. */
import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import LifeElement from '../life-element/Tool';
import HouseDirection from '../house-direction/Tool';
import HouseBuildingAge from '../house-building-age/Tool';
import Couple from '../couple-compatibility/Tool';
import LicensePlate from '../license-plate/Tool';
import Phone from '../phone-number-fengshui/Tool';
import { resolveBirth } from './birth';

const html = (C: (p: { toolId: string; locale: 'vi' }) => unknown) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  render(h(C as any, { toolId: 'x', locale: 'vi' }));

describe('render mặc định', () => {
  it('xem cung mệnh 1990 nam', () => {
    const s = html(LifeElement);
    expect(s).toContain('Canh Ngọ');
    expect(s).toContain('Lộ Bàng Thổ');
    expect(s).toContain('Khảm');
    expect(s).toContain('/xem-huong-nha-hop-tuoi');
  });
  it('hướng nhà: la bàn có 8 hướng', () => {
    const s = html(HouseDirection);
    expect(s.match(/<path[^>]*fill-(emerald|rose)-100/g)?.length).toBe(8);
    expect(s.match(/<path[^>]*fill-emerald-100/g)?.length).toBe(4);
    expect(s).toContain('Sinh Khí');
    expect(s).not.toMatch(/style="/);
  });
  it('tuổi làm nhà: bảng 15 năm', () => {
    const s = html(HouseBuildingAge);
    expect(s).toContain('Bảng 15 năm tới');
    expect(s).toContain('Kim Lâu');
  });
  it('vợ chồng 1990 – 1992: 4/8 = 5/10', () => {
    const s = html(Couple);
    expect(s).toContain('Canh Ngọ');
    expect(s).toContain('Nhâm Thân');
    expect(s).toContain('5/10');
    expect(s).toContain('Trung bình');
  });
  it('biển số 30A-123.45', () => {
    const s = html(LicensePlate);
    expect(s).toContain('Hà Nội');
    expect(s).toContain('Hỏa Lôi Phệ Hạp');
    expect(s).toContain('Thuần Ly');
    expect(s).toContain('8 nút');
  });
  it('số điện thoại 0912 345 678', () => {
    const s = html(Phone);
    expect(s).toContain('Vinaphone');
    expect(s).toContain('Sơn Thủy Mông');
    expect(s).toContain('Sơn Phong Cổ');
  });
});

describe('đổi ngày sinh dương lịch sang năm âm', () => {
  it('sinh 20/01/1990 (trước Tết Canh Ngọ 27/01/1990) thuộc năm Kỷ Tỵ 1989', () => {
    const r = resolveBirth({ mode: 'date', date: '1990-01-20', year: '', gender: 'male' });
    expect(r.ok && r.lunarYear).toBe(1989);
    expect(r.ok && r.pillar).toBe('Kỷ Tỵ');
  });
  it('sinh 27/01/1990 (mùng 1 Tết) thuộc năm Canh Ngọ', () => {
    const r = resolveBirth({ mode: 'date', date: '1990-01-27', year: '', gender: 'male' });
    expect(r.ok && r.lunarYear).toBe(1990);
  });
  it('lỗi năm', () => {
    expect(resolveBirth({ mode: 'year', year: '199', date: '', gender: 'male' }).ok).toBe(false);
    expect(resolveBirth({ mode: 'year', year: '1850', date: '', gender: 'male' }).ok).toBe(false);
    const e = resolveBirth({ mode: 'year', year: '', date: '', gender: 'male' });
    expect(!e.ok && e.empty).toBe(true);
  });
});
