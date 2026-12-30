import { describe, expect, it } from 'vitest';
import { readJpegInfo } from './jpeg';

/** JPEG tối giản: SOI, APP1 EXIF (Orientation), SOF0, SOS. */
function fakeJpeg(orientation: number | null, le = false, components = 3): Uint8Array {
  const parts: number[] = [0xff, 0xd8];
  if (orientation != null) {
    const u16 = (v: number) => (le ? [v & 0xff, v >> 8] : [v >> 8, v & 0xff]);
    const u32 = (v: number) => (le ? [v & 0xff, (v >> 8) & 0xff, 0, 0] : [0, 0, (v >> 8) & 0xff, v & 0xff]);
    const tiff = [...(le ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8), ...u16(1), ...u16(0x0112), ...u16(3), ...u32(1), ...u16(orientation), 0, 0, ...u32(0)];
    const payload = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
    const len = payload.length + 2;
    parts.push(0xff, 0xe1, len >> 8, len & 0xff, ...payload);
  }
  // SOF0: len, precision, height(2), width(2), components
  const sof = [8, 0, 100, 0x01, 0x2c, components];
  for (let i = 0; i < components; i++) sof.push(i + 1, 0x11, 0);
  parts.push(0xff, 0xc0, (sof.length + 2) >> 8, (sof.length + 2) & 0xff, ...sof);
  parts.push(0xff, 0xda, 0, 2, 0xff, 0xd9);
  return new Uint8Array(parts);
}

describe('readJpegInfo', () => {
  it('đọc kích thước, số kênh; không EXIF → orientation 1', () => {
    expect(readJpegInfo(fakeJpeg(null))).toEqual({ orientation: 1, components: 3, width: 300, height: 100 });
    expect(readJpegInfo(fakeJpeg(null, false, 1))?.components).toBe(1);
  });
  it('đọc EXIF Orientation big-endian và little-endian', () => {
    expect(readJpegInfo(fakeJpeg(6))?.orientation).toBe(6);
    expect(readJpegInfo(fakeJpeg(8, true))?.orientation).toBe(8);
    expect(readJpegInfo(fakeJpeg(1, true))?.orientation).toBe(1);
  });
  it('không phải JPEG → null', () => {
    expect(readJpegInfo(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
    expect(readJpegInfo(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]))).toBeNull();
  });
});
