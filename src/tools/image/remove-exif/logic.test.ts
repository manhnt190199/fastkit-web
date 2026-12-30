import { describe, expect, it } from 'vitest';
import type { ImageMeta } from '@/lib/image/exif';
import { describeMeta, isClean } from './logic';

const base: ImageMeta = {
  exif: false,
  gpsPresent: false,
  gps: null,
  orientation: 1,
  xmp: false,
  iptc: false,
  comment: false,
  textKeys: [],
  other: [],
};

describe('mô tả metadata', () => {
  it('GPS đứng đầu, có toạ độ', () => {
    const f = describeMeta(
      {
        ...base,
        exif: true,
        gpsPresent: true,
        gps: { lat: 21.025, lon: 105.85 },
        make: 'Apple',
        model: 'iPhone 15',
        dateTime: '2024:05:01 08:30:00',
      },
      'vi',
    );
    expect(f[0]).toEqual({ level: 'gps', label: 'Vị trí GPS', value: '21.025000, 105.850000' });
    expect(f.find((x) => x.label === 'Máy chụp')?.value).toBe('Apple iPhone 15');
    expect(f.find((x) => x.label === 'Ngày chụp')?.value).toBe('2024-05-01 08:30');
  });
  it('không lặp tên hãng', () => {
    const f = describeMeta({ ...base, exif: true, make: 'Canon', model: 'Canon EOS R6' }, 'en');
    expect(f.find((x) => x.label === 'Camera')?.value).toBe('Canon EOS R6');
  });
  it('ảnh sạch → không có phát hiện; isClean chấp nhận orientation', () => {
    expect(describeMeta(base, 'vi')).toEqual([]);
    expect(isClean({ ...base, exif: true, orientation: 6 })).toBe(true);
    expect(isClean({ ...base, gpsPresent: true })).toBe(false);
  });
});
