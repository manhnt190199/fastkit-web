import { describe, expect, it } from 'vitest';
import {
  andMaskRowBytes,
  encodeIcns,
  encodeIco,
  encodeIcoBitmap,
  ICNS_TYPES,
  isIconDib,
  isPng,
  PNG_SIGNATURE,
  readIcns,
  readIcoHeader,
} from './icon-formats';

const fakePng = (len: number) => {
  const b = new Uint8Array(len);
  b.set(PNG_SIGNATURE);
  for (let i = 8; i < len; i++) b[i] = i & 255;
  return b;
};
const le32 = (b: Uint8Array, at: number) => new DataView(b.buffer, b.byteOffset).getUint32(at, true);
const be32 = (b: Uint8Array, at: number) => new DataView(b.buffer, b.byteOffset).getUint32(at, false);
const ascii = (b: Uint8Array, at: number) => String.fromCharCode(...b.slice(at, at + 4));

describe('ICO: ảnh PNG nhúng', () => {
  it('ghi đúng phần đầu ICONDIR + ICONDIRENTRY', () => {
    const a = fakePng(20);
    const b = fakePng(30);
    const c = fakePng(40);
    const ico = encodeIco([
      { size: 16, data: a },
      { size: 32, data: b },
      { size: 256, data: c },
    ]);
    // ICONDIR: reserved 0, type 1, count 3
    expect([...ico.slice(0, 6)]).toEqual([0, 0, 1, 0, 3, 0]);
    // Entry 1: 16×16, 0 màu, dự trữ 0, planes 1, 32 bpp, 20 byte, offset 6 + 48 = 54
    expect([...ico.slice(6, 22)]).toEqual([16, 16, 0, 0, 1, 0, 32, 0, 20, 0, 0, 0, 54, 0, 0, 0]);
    // Entry 3: 256 ghi là 0
    expect(ico[38]).toBe(0);
    expect(ico[39]).toBe(0);
    expect(ico.length).toBe(54 + 20 + 30 + 40);
    const h = readIcoHeader(ico);
    expect(h.count).toBe(3);
    expect(h.entries.map((e) => [e.size, e.bytes, e.offset, e.bpp, e.format])).toEqual([
      [16, 20, 54, 32, 'png'],
      [32, 30, 74, 32, 'png'],
      [256, 40, 104, 32, 'png'],
    ]);
    // Dữ liệu PNG nằm đúng chỗ
    expect([...ico.slice(74, 104)]).toEqual([...b]);
  });
  it('từ chối dữ liệu lạ hoặc kích thước sai', () => {
    expect(() => encodeIco([])).toThrow();
    expect(() => encodeIco([{ size: 16, data: new Uint8Array(20) }])).toThrow();
    expect(() => encodeIco([{ size: 300, data: fakePng(20) }])).toThrow();
    expect(() => encodeIco([{ size: 0, data: fakePng(20) }])).toThrow();
    expect(isPng(fakePng(8))).toBe(true);
    expect(isPng(new Uint8Array(8))).toBe(false);
  });
});

describe('ICO: bitmap DIB 32 bit', () => {
  it('số byte mỗi hàng mặt nạ AND đệm tới bội số 32 bit', () => {
    expect(andMaskRowBytes(1)).toBe(4);
    expect(andMaskRowBytes(16)).toBe(4);
    expect(andMaskRowBytes(24)).toBe(4);
    expect(andMaskRowBytes(32)).toBe(4);
    expect(andMaskRowBytes(33)).toBe(8);
    expect(andMaskRowBytes(48)).toBe(8);
    expect(andMaskRowBytes(256)).toBe(32);
  });

  it('ảnh 2×2: header, BGRA từ dưới lên, mặt nạ AND theo alpha', () => {
    // Hàng trên: đỏ đặc, trong suốt hoàn toàn (RGB rác phải bị xoá). Hàng dưới: xanh lá alpha 128, xanh dương alpha 127.
    const rgba = new Uint8ClampedArray([255, 0, 0, 255, 10, 20, 30, 0, 0, 255, 0, 128, 0, 0, 255, 127]);
    const dib = encodeIcoBitmap(rgba, 2, 2);
    expect(dib.length).toBe(40 + 16 + 8);
    expect(isIconDib(dib)).toBe(true);
    // BITMAPINFOHEADER
    // prettier-ignore
    expect([...dib.slice(0, 40)]).toEqual([
      40, 0, 0, 0, // biSize
      2, 0, 0, 0, // biWidth
      4, 0, 0, 0, // biHeight = 2 × cao (ảnh màu + mặt nạ)
      1, 0, // biPlanes
      32, 0, // biBitCount
      0, 0, 0, 0, // BI_RGB
      24, 0, 0, 0, // biSizeImage = 16 (màu) + 8 (mặt nạ)
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // độ phân giải, bảng màu: 0
    ]);
    // Ảnh màu: hàng DƯỚI ghi trước, thứ tự B G R A
    expect([...dib.slice(40, 48)]).toEqual([0, 255, 0, 128, 255, 0, 0, 127]);
    expect([...dib.slice(48, 56)]).toEqual([0, 0, 255, 255, 0, 0, 0, 0]);
    // Mặt nạ AND (1 = trong suốt, bit cao = điểm bên trái), mỗi hàng 4 byte, hàng dưới trước
    expect([...dib.slice(56, 60)]).toEqual([0b0100_0000, 0, 0, 0]); // alpha 128 → đặc, alpha 127 → trong suốt
    expect([...dib.slice(60, 64)]).toEqual([0b0100_0000, 0, 0, 0]); // đỏ đặc, điểm trong suốt
  });

  it('hàng rộng 33 px: bit thứ 33 sang byte thứ 5, phần đệm giữ 0', () => {
    const rgba = new Uint8Array(33 * 4); // toàn bộ trong suốt
    const dib = encodeIcoBitmap(rgba, 33, 1);
    expect(dib.length).toBe(40 + 33 * 4 + 8);
    expect(le32(dib, 8)).toBe(2);
    expect([...dib.slice(40 + 132)]).toEqual([0xff, 0xff, 0xff, 0xff, 0x80, 0, 0, 0]);
    expect(dib.slice(40, 40 + 132).every((x) => x === 0)).toBe(true);
  });

  it('độ dài chuẩn của icon 16, 32, 48 px', () => {
    const len = (n: number) => encodeIcoBitmap(new Uint8Array(n * n * 4).fill(255), n, n).length;
    expect(len(16)).toBe(1128);
    expect(len(32)).toBe(4264);
    expect(len(48)).toBe(9640);
  });

  it('ảnh đặc hoàn toàn → mặt nạ toàn 0', () => {
    const dib = encodeIcoBitmap(new Uint8Array(16 * 16 * 4).fill(255), 16, 16);
    expect(dib.slice(40 + 1024).every((x) => x === 0)).toBe(true);
    expect(le32(dib, 20)).toBe(1024 + 64);
  });

  it('ICO trộn bitmap (cỡ nhỏ) và PNG (256)', () => {
    const dib = encodeIcoBitmap(new Uint8Array(16 * 16 * 4), 16, 16);
    const png = fakePng(50);
    const ico = encodeIco([
      { size: 16, data: dib },
      { size: 256, data: png },
    ]);
    const h = readIcoHeader(ico);
    expect(h.entries.map((e) => [e.size, e.format, e.bytes, e.offset])).toEqual([
      [16, 'bmp', 1128, 38],
      [256, 'png', 50, 38 + 1128],
    ]);
    // Mục 16 px: rộng 16, cao 16 (trong ICONDIRENTRY ghi chiều cao thật, không gấp đôi)
    expect([...ico.slice(6, 10)]).toEqual([16, 16, 0, 0]);
  });

  it('từ chối kích thước sai hoặc dữ liệu thiếu', () => {
    expect(() => encodeIcoBitmap(new Uint8Array(16), 2, 3)).toThrow();
    expect(() => encodeIcoBitmap(new Uint8Array(257 * 257 * 4), 257, 257)).toThrow();
    expect(() => encodeIcoBitmap(new Uint8Array(0), 0, 0)).toThrow();
  });
});

describe('ICNS', () => {
  it('mã loại → cỡ ảnh đúng bảng của Apple', () => {
    const map = Object.fromEntries(ICNS_TYPES.map((t) => [t.type, t.px]));
    expect(map).toEqual({
      icp4: 16,
      icp5: 32,
      icp6: 64,
      ic07: 128,
      ic08: 256,
      ic09: 512,
      ic10: 1024,
      ic11: 32,
      ic12: 64,
      ic13: 256,
      ic14: 512,
    });
  });

  it('ghi header big-endian và các khối PNG', () => {
    const a = fakePng(20);
    const b = fakePng(33);
    const icns = encodeIcns([
      { type: 'icp4', png: a },
      { type: 'ic10', png: b },
    ]);
    const total = 8 + 8 + 20 + 8 + 33;
    expect(icns.length).toBe(total);
    expect(ascii(icns, 0)).toBe('icns');
    expect(be32(icns, 4)).toBe(total);
    expect([...icns.slice(4, 8)]).toEqual([0, 0, 0, total]);
    expect(ascii(icns, 8)).toBe('icp4');
    expect(be32(icns, 12)).toBe(28);
    expect([...icns.slice(16, 36)]).toEqual([...a]);
    expect(ascii(icns, 36)).toBe('ic10');
    expect(be32(icns, 40)).toBe(41);
    expect([...icns.slice(44)]).toEqual([...b]);
    expect(readIcns(icns)).toEqual({
      length: total,
      entries: [
        { type: 'icp4', offset: 8, bytes: 28 },
        { type: 'ic10', offset: 36, bytes: 41 },
      ],
    });
  });

  it('từ chối dữ liệu không hợp lệ', () => {
    expect(() => encodeIcns([])).toThrow();
    expect(() => encodeIcns([{ type: 'icp4', png: new Uint8Array(20) }])).toThrow();
    expect(() =>
      encodeIcns([
        { type: 'ic07', png: fakePng(10) },
        { type: 'ic07', png: fakePng(10) },
      ]),
    ).toThrow();
    expect(() => encodeIcns([{ type: 'xxxx' as 'ic07', png: fakePng(10) }])).toThrow();
    expect(() => readIcns(new Uint8Array(8))).toThrow();
  });
});
