import { describe, expect, it } from 'vitest';
import { numberToVietnameseWords } from '@/lib/vn/number-to-words';
import { addVat, removeVat } from './logic';

describe('VAT xuôi', () => {
  it('10%, 8%, 5%, 0%', () => {
    expect(addVat(1_000_000, 10)).toEqual({ base: 1_000_000, vat: 100_000, total: 1_100_000, rate: 10 });
    expect(addVat(1_000_000, 8)).toEqual({ base: 1_000_000, vat: 80_000, total: 1_080_000, rate: 8 });
    expect(addVat(333_333, 5)!.vat).toBe(16_667); // 16.666,65 → 16.667
    expect(addVat(500_000, 0)!.total).toBe(500_000);
  });
  it('làm tròn tới đồng', () => {
    expect(addVat(12_345, 8)!.vat).toBe(988); // 987,6
    expect(addVat(1_005, 10)!.vat).toBe(101); // 100,5 → 101
  });
  it('thuế suất không hợp lệ', () => {
    expect(addVat(100, -1)).toBeNull();
    expect(addVat(100, 101)).toBeNull();
    expect(addVat(NaN, 10)).toBeNull();
  });
});

describe('VAT ngược', () => {
  it('tách giá trước thuế', () => {
    expect(removeVat(1_100_000, 10)).toEqual({ base: 1_000_000, vat: 100_000, total: 1_100_000, rate: 10 });
    expect(removeVat(1_080_000, 8)).toEqual({ base: 1_000_000, vat: 80_000, total: 1_080_000, rate: 8 });
    // 100.000 ÷ 1,08 = 92.592,59… → 92.593; thuế = 7.407
    expect(removeVat(100_000, 8)).toEqual({ base: 92_593, vat: 7_407, total: 100_000, rate: 8 });
  });
  it('giá + thuế luôn bằng tổng', () => {
    for (const t of [1, 99, 12_345, 999_999, 123_456_789]) {
      for (const r of [0, 5, 8, 10, 7.5]) {
        const x = removeVat(t, r)!;
        expect(x.base + x.vat).toBe(t);
      }
    }
  });
});

describe('số tiền bằng chữ', () => {
  it('dùng logic đọc số có sẵn', () => {
    expect(numberToVietnameseWords(1_080_000n, { suffix: 'đồng' })).toBe('Một triệu không trăm tám mươi nghìn đồng');
  });
});
