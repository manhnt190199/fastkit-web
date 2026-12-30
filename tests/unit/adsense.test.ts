import { describe, expect, it } from 'vitest';
import { parseAdsensePubId } from '@/config/site';

describe('parseAdsensePubId', () => {
  it('nhận pub-… và ca-pub-…, trả về dạng pub-…', () => {
    expect(parseAdsensePubId('pub-3201369511355218')).toBe('pub-3201369511355218');
    expect(parseAdsensePubId(' ca-pub-3201369511355218 ')).toBe('pub-3201369511355218');
  });
  it('chưa đặt → chuỗi rỗng', () => {
    expect(parseAdsensePubId(undefined)).toBe('');
    expect(parseAdsensePubId('')).toBe('');
  });
  it('sai dạng → báo lỗi', () => {
    expect(() => parseAdsensePubId('pub-abc')).toThrow();
    expect(() => parseAdsensePubId('<script>')).toThrow();
  });
});
