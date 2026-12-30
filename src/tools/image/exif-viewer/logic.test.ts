import { describe, expect, it } from 'vitest';
import {
  dmsToDeg,
  findTiff,
  flashFired,
  formatDate,
  formatDecimal,
  formatDms,
  formatExposure,
  isEmpty,
  parseExif,
} from './logic';

type Entry = { tag: number; type: 2 | 3 | 4 | 5; value: string | number[] };

/** Dựng khối TIFF big-endian với IFD0 → Exif IFD + GPS IFD. */
function buildTiff(ifd0: Entry[], exif: Entry[], gps: Entry[]): Uint8Array {
  const buf: number[] = [0x4d, 0x4d, 0, 42, 0, 0, 0, 8];
  const w16 = (o: number, v: number) => ((buf[o] = (v >> 8) & 255), (buf[o + 1] = v & 255));
  const w32 = (o: number, v: number) => {
    buf[o] = (v >>> 24) & 255;
    buf[o + 1] = (v >>> 16) & 255;
    buf[o + 2] = (v >>> 8) & 255;
    buf[o + 3] = v & 255;
  };
  const writeIfd = (entries: Entry[]): number => {
    const start = buf.length;
    const n = entries.length;
    for (let i = 0; i < 2 + n * 12 + 4; i++) buf.push(0);
    w16(start, n);
    entries.forEach((e, i) => {
      const p = start + 2 + i * 12;
      let bytes: number[] = [];
      if (e.type === 2) bytes = [...new TextEncoder().encode(e.value as string), 0];
      else
        for (const v of e.value as number[]) {
          if (e.type === 3) bytes.push((v >> 8) & 255, v & 255);
          else if (e.type === 4) bytes.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
          else {
            const den = 1000;
            const num = Math.round(v * den);
            bytes.push((num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255, 0, 0, 3, 232);
          }
        }
      const count = e.type === 2 ? bytes.length : (e.value as number[]).length;
      w16(p, e.tag);
      w16(p + 2, e.type);
      w32(p + 4, count);
      if (bytes.length <= 4) bytes.forEach((b, k) => (buf[p + 8 + k] = b));
      else {
        w32(p + 8, buf.length);
        buf.push(...bytes);
        if (buf.length & 1) buf.push(0);
      }
    });
    return start;
  };
  // IFD0 trước, với con trỏ điền sau
  const ifd0Start = writeIfd([...ifd0, { tag: 0x8769, type: 4, value: [0] }, { tag: 0x8825, type: 4, value: [0] }]);
  const exifStart = writeIfd(exif);
  const gpsStart = writeIfd(gps);
  const n = ifd0.length;
  w32(ifd0Start + 2 + n * 12 + 8, exifStart);
  w32(ifd0Start + 2 + (n + 1) * 12 + 8, gpsStart);
  return new Uint8Array(buf);
}

const TIFF = buildTiff(
  [
    { tag: 0x010f, type: 2, value: 'Canon' },
    { tag: 0x0110, type: 2, value: 'Canon EOS R6' },
    { tag: 0x0112, type: 3, value: [6] },
  ],
  [
    { tag: 0x829a, type: 5, value: [0.004] },
    { tag: 0x829d, type: 5, value: [2.8] },
    { tag: 0x8827, type: 3, value: [400] },
    { tag: 0x9003, type: 2, value: '2024:05:01 08:30:15' },
    { tag: 0x9209, type: 3, value: [16] },
    { tag: 0x920a, type: 5, value: [50] },
    { tag: 0xa434, type: 2, value: 'RF50mm F1.8 STM' },
  ],
  [
    { tag: 1, type: 2, value: 'N' },
    { tag: 2, type: 5, value: [21, 1, 42.6] },
    { tag: 3, type: 2, value: 'E' },
    { tag: 4, type: 5, value: [105, 48, 17.3] },
  ],
);

function jpegWith(tiff: Uint8Array): Uint8Array {
  const len = tiff.length + 8;
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe0, 0, 4, 0, 0, // APP0 rỗng
    0xff, 0xe1, (len >> 8) & 255, len & 255, 0x45, 0x78, 0x69, 0x66, 0, 0,
    ...tiff,
    0xff, 0xda, 0, 2,
  ]);
}

describe('đọc EXIF', () => {
  it('JPEG: máy, ống kính, thông số, GPS', () => {
    const d = parseExif(jpegWith(TIFF), 'jpeg')!;
    expect(d.make).toBe('Canon');
    expect(d.model).toBe('Canon EOS R6');
    expect(d.lens).toBe('RF50mm F1.8 STM');
    expect(d.orientation).toBe(6);
    expect(d.iso).toBe(400);
    expect(d.fNumber).toBeCloseTo(2.8);
    expect(formatExposure(d.exposureTime!)).toBe('1/250 s');
    expect(d.focalLength).toBe(50);
    expect(flashFired(d.flash!)).toBe(false);
    expect(formatDate(d.dateTimeOriginal)).toBe('2024-05-01 08:30:15');
    expect(d.gpsPresent).toBe(true);
    expect(d.gps!.lat).toBeCloseTo(21.0285, 4);
    expect(d.gps!.lon).toBeCloseTo(105.8048, 4);
    expect(formatDecimal(d.gps!)).toBe('21.028500, 105.804806');
    expect(formatDms(d.gps!)).toBe('21°01′42.6″N 105°48′17.3″E');
  });
  it('PNG eXIf và WebP EXIF', () => {
    const len = TIFF.length;
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      (len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255, 0x65, 0x58, 0x49, 0x66,
      ...TIFF, 0, 0, 0, 0,
    ]);
    expect(parseExif(png, 'png')?.model).toBe('Canon EOS R6');
    const body = [...new TextEncoder().encode('Exif'), 0, 0, ...TIFF];
    const webp = new Uint8Array([
      ...new TextEncoder().encode('RIFF'), 0, 0, 0, 0, ...new TextEncoder().encode('WEBP'),
      ...new TextEncoder().encode('EXIF'), body.length & 255, (body.length >> 8) & 255, 0, 0, ...body,
    ]);
    expect(findTiff(webp, 'webp')?.[0]).toBe(0x4d);
    expect(parseExif(webp, 'webp')?.make).toBe('Canon');
  });
  it('không có EXIF / dữ liệu hỏng', () => {
    expect(parseExif(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]), 'jpeg')).toBeNull();
    const broken = jpegWith(TIFF.slice(0, 30));
    const d = parseExif(broken, 'jpeg');
    expect(d).not.toBeNull();
    expect(isEmpty({ gpsPresent: false, gps: null })).toBe(true);
  });
  it('định dạng hiển thị', () => {
    expect(dmsToDeg([10, 30, 0], 'S')).toBe(-10.5);
    expect(formatExposure(2.5)).toBe('2.5 s');
    expect(formatDate('2024:01:02 03:04:05', '+07:00')).toBe('2024-01-02 03:04:05 (UTC+07:00)');
  });
});
