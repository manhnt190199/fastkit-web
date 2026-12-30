import { describe, expect, it } from 'vitest';
import { belowAbsoluteZero, CATEGORY_IDS, clean, convert, convertAll, formatSmart, unitsOf } from './logic';

describe('hệ số theo định nghĩa', () => {
  it('độ dài', () => {
    expect(convert(1, 'in', 'cm', 'length')).toBe(2.54);
    expect(convert(1, 'ft', 'in', 'length')).toBe(12);
    expect(convert(1, 'mi', 'km', 'length')).toBe(1.609344);
    expect(convert(1, 'mi', 'ft', 'length')).toBe(5280);
    expect(convert(1, 'nmi', 'm', 'length')).toBe(1852);
    expect(convert(1, 'km', 'mm', 'length')).toBe(1e6);
  });
  it('khối lượng (có đơn vị Việt Nam)', () => {
    expect(convert(1, 'lb', 'kg', 'mass')).toBe(0.45359237);
    expect(convert(1, 'lb', 'oz', 'mass')).toBe(16);
    expect(convert(1, 'lang', 'g', 'mass')).toBe(100);
    expect(convert(1, 'yen', 'kg', 'mass')).toBe(10);
    expect(convert(1, 'ta', 'kg', 'mass')).toBe(100);
    expect(convert(1, 't', 'ta', 'mass')).toBe(10);
    expect(convert(1, 'luong', 'chi', 'mass')).toBe(10);
    expect(convert(1, 'chi', 'g', 'mass')).toBe(3.75);
    expect(convert(1, 'st', 'lb', 'mass')).toBe(14);
  });
  it('diện tích theo vùng', () => {
    expect(convert(1, 'sao', 'm2', 'area', 'north')).toBe(360);
    expect(convert(1, 'sao', 'm2', 'area', 'central')).toBe(500);
    expect(convert(1, 'mau', 'm2', 'area', 'north')).toBe(3600);
    expect(convert(1, 'mau', 'sao', 'area', 'central')).toBe(10);
    expect(convert(1, 'thuoc', 'm2', 'area', 'north')).toBe(24);
    expect(convert(1, 'ha', 'sao', 'area', 'central')).toBe(20);
    expect(convert(1, 'cong', 'm2', 'area')).toBe(1000);
    expect(convert(1, 'congcay', 'm2', 'area')).toBe(1296);
    expect(convert(1, 'acre', 'm2', 'area')).toBe(4046.8564224);
    expect(convert(1, 'ha', 'm2', 'area')).toBe(10_000);
    expect(convert(1, 'km2', 'ha', 'area')).toBe(100);
    expect(convert(1, 'ft2', 'in2', 'area')).toBe(144);
  });
  it('thể tích', () => {
    expect(convert(1, 'gal', 'l', 'volume')).toBe(3.785411784);
    expect(convert(1, 'gal', 'in3', 'volume')).toBe(231);
    expect(convert(1, 'm3', 'l', 'volume')).toBe(1000);
    expect(convert(1, 'cup', 'floz', 'volume')).toBe(8);
    expect(convert(1, 'tbsp', 'tsp', 'volume')).toBe(3);
    expect(convert(1, 'bbl', 'gal', 'volume')).toBe(42);
    expect(convert(1, 'ft3', 'in3', 'volume')).toBe(1728);
  });
  it('nhiệt độ (affine)', () => {
    expect(convert(100, 'c', 'f', 'temperature')).toBe(212);
    expect(convert(-40, 'f', 'c', 'temperature')).toBe(-40);
    expect(convert(0, 'c', 'k', 'temperature')).toBe(273.15);
    expect(convert(37, 'c', 'f', 'temperature')).toBe(98.6);
    expect(convert(0, 'k', 'r', 'temperature')).toBe(0);
    expect(convert(491.67, 'r', 'c', 'temperature')).toBe(0);
    expect(belowAbsoluteZero(-300, 'c')).toBe(true);
    expect(belowAbsoluteZero(-273.15, 'c')).toBe(false);
  });
  it('tốc độ', () => {
    expect(convert(36, 'kmh', 'ms', 'speed')).toBe(10);
    expect(convert(1, 'mph', 'kmh', 'speed')).toBe(1.609344);
    expect(convert(1, 'kn', 'kmh', 'speed')).toBe(1.852);
  });
  it('dữ liệu: KB khác KiB', () => {
    expect(convert(1, 'KiB', 'B', 'data')).toBe(1024);
    expect(convert(1, 'KB', 'B', 'data')).toBe(1000);
    expect(convert(1, 'GiB', 'MiB', 'data')).toBe(1024);
    expect(convert(1, 'B', 'bit', 'data')).toBe(8);
    expect(convert(100, 'mbit', 'MB', 'data')).toBe(12.5);
    expect(convert(1, 'TB', 'GiB', 'data')).toBe(931.322574615);
  });
  it('thời gian, áp suất, năng lượng', () => {
    expect(convert(1, 'd', 'h', 'time')).toBe(24);
    expect(convert(1, 'yr', 'd', 'time')).toBe(365.2425);
    expect(convert(1, 'wk', 'min', 'time')).toBe(10_080);
    expect(convert(1, 'atm', 'torr', 'pressure')).toBe(760);
    expect(convert(1, 'atm', 'mmhg', 'pressure')).toBeCloseTo(760, 3);
    expect(convert(1, 'bar', 'kpa', 'pressure')).toBe(100);
    expect(convert(1, 'psi', 'pa', 'pressure')).toBe(6894.75729317);
    expect(convert(1, 'kwh', 'mj', 'energy')).toBe(3.6);
    expect(convert(1, 'kcal', 'kj', 'energy')).toBe(4.184);
    expect(convert(1, 'wh', 'j', 'energy')).toBe(3600);
  });
});

describe('tổng quát', () => {
  it('mọi nhóm: id duy nhất, đổi qua lại ra giá trị cũ', () => {
    for (const cat of CATEGORY_IDS) {
      const list = unitsOf(cat);
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
      for (const a of list) {
        const all = convertAll(12.5, a.id, cat);
        for (const { unit, value } of all) expect(convert(value, unit.id, a.id, cat)).toBeCloseTo(12.5, 6);
      }
    }
  });
  it('khử nhiễu dấu phẩy động', () => {
    expect(clean(0.1 + 0.2)).toBe(0.3);
    expect(convert(0.1, 'm', 'cm', 'length')).toBe(10);
  });
  it('định dạng', () => {
    expect(formatSmart(1234567.5, 'vi')).toBe('1.234.567,5');
    expect(formatSmart(1234567.5, 'en')).toBe('1,234,567.5');
    expect(formatSmart(1.602176634e-19, 'vi')).toBe('1,602177 × 10⁻¹⁹');
    expect(formatSmart(2.5e18, 'en')).toBe('2.5 × 10¹⁸');
    expect(formatSmart(0, 'vi')).toBe('0');
    expect(formatSmart(NaN, 'vi')).toBe('—');
  });
});
