import { describe, expect, it } from 'vitest';
import { analyzeSms, isGsmChar } from './logic';
import { removeAccents } from '@/lib/vn/diacritics';

describe('sms-counter', () => {
  it('rỗng', () => {
    expect(analyzeSms('')).toMatchObject({ encoding: 'GSM-7', units: 0, segments: 0, remaining: 160 });
  });
  it('GSM-7: 160 là 1 tin, 161 là 2 tin', () => {
    expect(analyzeSms('a'.repeat(160))).toMatchObject({ encoding: 'GSM-7', segments: 1, remaining: 0 });
    expect(analyzeSms('a'.repeat(161))).toMatchObject({ segments: 2, perSegment: 153, remaining: 153 * 2 - 161 });
    expect(analyzeSms('a'.repeat(306))).toMatchObject({ segments: 2, remaining: 0 });
    expect(analyzeSms('a'.repeat(307))).toMatchObject({ segments: 3 });
  });
  it('ký tự bảng mở rộng tính 2', () => {
    const r = analyzeSms('€[]');
    expect(r).toMatchObject({ encoding: 'GSM-7', units: 6, chars: 3, extChars: 3 });
    expect(analyzeSms('a'.repeat(158) + '€')).toMatchObject({ units: 160, segments: 1 });
    expect(analyzeSms('a'.repeat(159) + '€')).toMatchObject({ units: 161, segments: 2 });
    // ESC + ký tự không bị tách: 152 + € (2) → phần 1 chỉ chứa 152, € sang phần 2
    expect(analyzeSms('a'.repeat(152) + '€' + 'a'.repeat(10))).toMatchObject({ segments: 2, remaining: 153 - 12 });
  });
  it('UCS-2: 70 là 1 tin, 71 là 2 tin; tiếng Việt có dấu buộc UCS-2', () => {
    expect(analyzeSms('ạ'.repeat(70))).toMatchObject({ encoding: 'UCS-2', segments: 1, remaining: 0 });
    expect(analyzeSms('ạ'.repeat(71))).toMatchObject({ segments: 2, perSegment: 67, remaining: 63 });
    const r = analyzeSms('Xin chào bạn');
    expect(r.encoding).toBe('UCS-2');
    expect(r.nonGsm).toEqual([{ char: 'ạ', count: 1 }]);
    // à, é thuộc GSM-7
    expect(analyzeSms('à é').encoding).toBe('GSM-7');
  });
  it('emoji tính 2 đơn vị UTF-16, không bị tách đôi', () => {
    expect(analyzeSms('😀')).toMatchObject({ encoding: 'UCS-2', units: 2, chars: 1 });
    expect(analyzeSms('😀'.repeat(35))).toMatchObject({ units: 70, segments: 1 });
    expect(analyzeSms('a'.repeat(68) + '😀')).toMatchObject({ units: 70, segments: 1 });
    expect(analyzeSms('a'.repeat(66) + '😀' + 'a'.repeat(5))).toMatchObject({ units: 73, segments: 2, remaining: 60 });
  });
  it('bỏ dấu đưa về GSM-7', () => {
    expect(analyzeSms(removeAccents('Cảm ơn quý khách đã đặt hàng')).encoding).toBe('GSM-7');
    expect(isGsmChar('đ')).toBe(false);
    expect(isGsmChar('\n')).toBe(true);
  });
});
