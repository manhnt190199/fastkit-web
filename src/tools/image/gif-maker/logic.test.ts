import { describe, expect, it } from 'vitest';
import { clampDelay, encodeGif, gifSize, placeFrame, repeatFor, sanitize } from './logic';

const frame = (w: number, h: number, rgb: [number, number, number]) => {
  const d = new Uint8Array(w * h * 4);
  for (let i = 0; i < d.length; i += 4) d.set([...rgb, 255], i);
  return d;
};

describe('tạo GIF', () => {
  it('thời gian khung và số lần lặp', () => {
    expect(clampDelay(5)).toBe(20);
    expect(clampDelay(333)).toBe(330);
    expect(clampDelay(99999)).toBe(10000);
    expect(repeatFor(0)).toBe(0);
    expect(repeatFor(1)).toBe(-1);
    expect(repeatFor(3)).toBe(2);
  });
  it('kích thước theo ảnh đầu tiên hoặc vuông', () => {
    expect(gifSize({ size: 480, aspect: 'first' }, 1600, 900)).toEqual({ w: 480, h: 270 });
    expect(gifSize({ size: 320, aspect: 'square' }, 1600, 900)).toEqual({ w: 320, h: 320 });
  });
  it('đặt ảnh vào khung', () => {
    expect(placeFrame(200, 100, 100, 100, 'contain')).toEqual({ x: 0, y: 25, w: 100, h: 50 });
    expect(placeFrame(200, 100, 100, 100, 'cover')).toEqual({ x: -50, y: 0, w: 200, h: 100 });
  });
  it('mã hoá ra file GIF89a hợp lệ, có vòng lặp', () => {
    const bytes = encodeGif([frame(4, 3, [255, 0, 0]), frame(4, 3, [0, 0, 255])], 4, 3, 200, 0);
    expect(new TextDecoder().decode(bytes.slice(0, 6))).toBe('GIF89a');
    // Kích thước màn hình logic (little-endian)
    expect([bytes[6], bytes[7], bytes[8], bytes[9]]).toEqual([4, 0, 3, 0]);
    expect(new TextDecoder().decode(bytes)).toContain('NETSCAPE2.0');
    expect(bytes[bytes.length - 1]).toBe(0x3b);
    // Hai khung hình → hai khối Graphic Control Extension (0x21 0xF9), thời gian 20 (×10 ms)
    let gce = 0;
    for (let i = 0; i + 5 < bytes.length; i++)
      if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 4) {
        gce++;
        expect(bytes[i + 4]).toBe(20);
      }
    expect(gce).toBe(2);
  });
  it('làm sạch tuỳ chọn', () => {
    expect(sanitize({ size: 9999, delay: 1, loops: -2 })).toMatchObject({ size: 480, delay: 20, loops: 0 });
  });
});
