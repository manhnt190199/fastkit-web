import { describe, expect, it } from 'vitest';
import { crc32, readMetadata, setJpegDpi, stripMetadata, formatExifDate, parseTiff } from './exif';

const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const cat = (...parts: (Uint8Array | number[])[]) => {
  const arrs = parts.map((p) => (p instanceof Uint8Array ? p : Uint8Array.from(p)));
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of arrs) {
    out.set(a, o);
    o += a.length;
  }
  return out;
};
const indexOfSeq = (b: Uint8Array, seq: Uint8Array, from = 0) => {
  outer: for (let i = from; i + seq.length <= b.length; i++) {
    for (let j = 0; j < seq.length; j++) if (b[i + j] !== seq[j]) continue outer;
    return i;
  }
  return -1;
};
const countSeq = (b: Uint8Array, seq: Uint8Array) => {
  let n = 0;
  for (let i = indexOfSeq(b, seq); i >= 0; i = indexOfSeq(b, seq, i + 1)) n++;
  return n;
};

/** TIFF big-endian: IFD0 (Make, Model, Orientation=6, GPS ptr) + GPS IFD (21°1'30"N, 105°51'0"E). */
function buildTiff(): Uint8Array {
  const b = new Uint8Array(170);
  const v = new DataView(b.buffer);
  b.set([0x4d, 0x4d, 0, 42, 0, 0, 0, 8]);
  const entry = (
    at: number,
    tag: number,
    type: number,
    count: number,
    value: number,
    inlineShort = false,
  ) => {
    v.setUint16(at, tag);
    v.setUint16(at + 2, type);
    v.setUint32(at + 4, count);
    if (inlineShort) v.setUint16(at + 8, value);
    else v.setUint32(at + 8, value);
  };
  // IFD0 @8
  v.setUint16(8, 4);
  entry(10, 0x010f, 2, 6, 62); // Make → @62
  entry(22, 0x0110, 2, 4, 0);
  b.set(enc('EOS\0'), 30); // Model inline
  entry(34, 0x0112, 3, 1, 6, true); // Orientation = 6
  entry(46, 0x8825, 4, 1, 68); // GPS IFD @68
  v.setUint32(58, 0);
  b.set(enc('Canon\0'), 62);
  // GPS IFD @68
  v.setUint16(68, 4);
  entry(70, 1, 2, 2, 0);
  b.set(enc('N\0'), 78);
  entry(82, 2, 5, 3, 122);
  entry(94, 3, 2, 2, 0);
  b.set(enc('E\0'), 102);
  entry(106, 4, 5, 3, 146);
  v.setUint32(118, 0);
  [21, 1, 1, 1, 30, 1].forEach((x, i) => v.setUint32(122 + i * 4, x));
  [105, 1, 51, 1, 0, 1].forEach((x, i) => v.setUint32(146 + i * 4, x));
  return b;
}

const seg = (marker: number, payload: Uint8Array) =>
  cat([0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 255], payload);

const EXIF_ID = enc('Exif\0\0');
const APP0_JFIF = seg(0xe0, cat(enc('JFIF\0'), [1, 1, 0, 0, 1, 0, 1, 0, 0]));
const APP2_ICC = seg(0xe2, cat(enc('ICC_PROFILE\0'), [1, 1], new Uint8Array(20).fill(7)));
const APP14_ADOBE = seg(0xee, cat(enc('Adobe'), [0, 100, 0, 0, 0, 0, 1]));
// Dữ liệu quét: có byte nhồi FF 00, RST (FF D0), và một DHT giữa các lần quét có chứa FF D9 trong payload.
const SCAN = cat(
  seg(0xda, Uint8Array.from([1, 1, 0, 0, 63, 0])),
  [0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd0, 0x78],
  seg(0xc4, Uint8Array.from([0x10, 0xff, 0xd9, 0x01])),
  seg(0xda, Uint8Array.from([1, 1, 0, 0, 63, 0])),
  [0x9a, 0xbc, 0xff, 0x00],
  [0xff, 0xd9],
);

function buildJpeg(): Uint8Array {
  return cat(
    [0xff, 0xd8],
    APP0_JFIF,
    seg(0xe1, cat(EXIF_ID, buildTiff())),
    seg(0xe1, enc('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>')),
    APP2_ICC,
    seg(0xed, enc('Photoshop 3.0\0 8BIM')),
    seg(0xfe, enc('mot binh luan')),
    APP14_ADOBE,
    seg(0xdb, new Uint8Array(65).fill(1)), // DQT
    seg(0xc0, Uint8Array.from([8, 0, 16, 0, 16, 1, 1, 0x11, 0])), // SOF0 16×16
    SCAN,
    // Ảnh phụ MPF sau EOI cũng có EXIF → phải bị bỏ
    [0xff, 0xd8],
    seg(0xe1, cat(EXIF_ID, buildTiff())),
    new Uint8Array(32),
  );
}

describe('EXIF — JPEG', () => {
  it('đọc được GPS, hãng máy, orientation, XMP, IPTC, comment', () => {
    const m = readMetadata(buildJpeg(), 'jpeg');
    expect(m.exif).toBe(true);
    expect(m.make).toBe('Canon');
    expect(m.model).toBe('EOS');
    expect(m.orientation).toBe(6);
    expect(m.gpsPresent).toBe(true);
    expect(m.gps).toEqual({ lat: 21.025, lon: 105.85 });
    expect(m.xmp && m.iptc && m.comment).toBe(true);
    expect(m.other).toContain('trailer');
  });

  it('xoá metadata: chỉ còn APP1 tối thiểu chứa orientation, dữ liệu ảnh giữ nguyên byte', () => {
    const src = buildJpeg();
    const out = stripMetadata(src, 'jpeg');
    // Chỉ còn đúng 1 "Exif\0\0" — trong APP1 tối thiểu
    expect(countSeq(out, EXIF_ID)).toBe(1);
    const at = indexOfSeq(out, EXIF_ID);
    expect(out[at - 4]).toBe(0xff);
    expect(out[at - 3]).toBe(0xe1);
    const len = (out[at - 2]! << 8) | out[at - 1]!;
    expect(len).toBe(2 + 6 + 26); // khối tối thiểu
    const m = readMetadata(out, 'jpeg');
    expect(m.orientation).toBe(6);
    expect(m.gps).toBeNull();
    expect(m.gpsPresent).toBe(false);
    expect(m.make).toBeUndefined();
    expect(m.xmp || m.iptc || m.comment).toBe(false);
    expect(countSeq(out, enc('Photoshop'))).toBe(0);
    expect(countSeq(out, enc('mot binh luan'))).toBe(0);
    // Giữ JFIF, ICC, Adobe
    expect(indexOfSeq(out, APP0_JFIF)).toBe(2);
    expect(indexOfSeq(out, APP2_ICC)).toBeGreaterThan(0);
    expect(indexOfSeq(out, APP14_ADOBE)).toBeGreaterThan(0);
    // Dữ liệu từ SOS tới EOI giống hệt, và file kết thúc ngay sau EOI
    const sos = indexOfSeq(out, Uint8Array.from([0xff, 0xda]));
    expect(Array.from(out.subarray(sos))).toEqual(Array.from(SCAN));
    const srcSos = indexOfSeq(src, Uint8Array.from([0xff, 0xda]));
    expect(Array.from(out.subarray(sos))).toEqual(Array.from(src.subarray(srcSos, srcSos + SCAN.length)));
  });

  it('không giữ orientation → không còn EXIF nào', () => {
    const out = stripMetadata(buildJpeg(), 'jpeg', { keepOrientation: false });
    expect(countSeq(out, EXIF_ID)).toBe(0);
    expect(readMetadata(out, 'jpeg').exif).toBe(false);
  });

  it('JPEG hỏng → ném lỗi thay vì trả kết quả sai', () => {
    expect(() => stripMetadata(Uint8Array.from([0xff, 0xd8, 0x12, 0x34]), 'jpeg')).toThrow();
  });

  it('setJpegDpi ghi 300 DPI vào JFIF', () => {
    const out = setJpegDpi(cat([0xff, 0xd8], APP0_JFIF, [0xff, 0xd9]), 300);
    expect(out[13]).toBe(1);
    expect((out[14]! << 8) | out[15]!).toBe(300);
    expect((out[16]! << 8) | out[17]!).toBe(300);
    const inserted = setJpegDpi(Uint8Array.from([0xff, 0xd8, 0xff, 0xdb, 0, 2]), 300);
    expect(String.fromCharCode(...inserted.subarray(6, 10))).toBe('JFIF');
    expect((inserted[14]! << 8) | inserted[15]!).toBe(300);
  });
});

// ───────────── PNG ─────────────
const be32 = (v: number) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
function chunk(type: string, data: Uint8Array) {
  const body = cat(enc(type), data);
  return cat(be32(data.length), body, be32(crc32(body)));
}
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const IHDR = chunk('IHDR', Uint8Array.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]));
const IDAT = chunk('IDAT', Uint8Array.from([0x78, 0x9c, 0x63, 0x60, 0, 0, 0, 2, 0, 1]));
const PHYS = chunk('pHYs', Uint8Array.from([0, 0, 11, 19, 0, 0, 11, 19, 1]));

function buildPng(orientation = 1) {
  const tiff = buildTiff();
  if (orientation === 1) tiff[43] = 1; // Orientation = 1 (byte thấp của SHORT big-endian tại 34+8)
  return cat(
    PNG_SIG,
    IHDR,
    PHYS,
    chunk('tEXt', enc('Software\0Photo App 1.0')),
    chunk('iTXt', enc('XML:com.adobe.xmp\0\0\0\0\0<x/>')),
    chunk('eXIf', tiff),
    chunk('tIME', Uint8Array.from([7, 232, 5, 1, 8, 30, 0])),
    IDAT,
    chunk('IEND', new Uint8Array(0)),
  );
}

function listChunks(b: Uint8Array) {
  const out: { type: string; ok: boolean; data: number[] }[] = [];
  let i = 8;
  while (i + 12 <= b.length) {
    const len = ((b[i]! << 24) | (b[i + 1]! << 16) | (b[i + 2]! << 8) | b[i + 3]!) >>> 0;
    const type = String.fromCharCode(...b.subarray(i + 4, i + 8));
    const crc =
      ((b[i + 8 + len]! << 24) | (b[i + 9 + len]! << 16) | (b[i + 10 + len]! << 8) | b[i + 11 + len]!) >>> 0;
    out.push({
      type,
      ok: crc32(b, i + 4, i + 8 + len) === crc,
      data: Array.from(b.subarray(i + 8, i + 8 + len)),
    });
    i += 12 + len;
  }
  return out;
}

describe('EXIF — PNG', () => {
  it('đọc chunk văn bản, XMP, eXIf', () => {
    const m = readMetadata(buildPng(), 'png');
    expect(m.textKeys).toEqual(['Software']);
    expect(m.xmp).toBe(true);
    expect(m.gps).toEqual({ lat: 21.025, lon: 105.85 });
    expect(m.other).toContain('tIME');
  });

  it('bỏ tEXt/iTXt/eXIf/tIME, IDAT giữ nguyên, CRC mọi chunk hợp lệ', () => {
    const out = stripMetadata(buildPng(), 'png');
    const chunks = listChunks(out);
    expect(chunks.map((c) => c.type)).toEqual(['IHDR', 'pHYs', 'IDAT', 'IEND']);
    expect(chunks.every((c) => c.ok)).toBe(true);
    expect(indexOfSeq(out, IDAT)).toBeGreaterThan(0);
    expect(countSeq(out, enc('Photo App'))).toBe(0);
  });

  it('orientation ≠ 1 → thêm eXIf tối thiểu trước IDAT, CRC đúng', () => {
    const src = buildPng(6);
    expect(readMetadata(src, 'png').orientation).toBe(6);
    const out = stripMetadata(src, 'png');
    const chunks = listChunks(out);
    expect(chunks.map((c) => c.type)).toEqual(['IHDR', 'pHYs', 'eXIf', 'IDAT', 'IEND']);
    expect(chunks.every((c) => c.ok)).toBe(true);
    const m = readMetadata(out, 'png');
    expect(m.orientation).toBe(6);
    expect(m.gps).toBeNull();
  });
});

// ───────────── WebP ─────────────
const le32 = (v: number) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
const riff = (id: string, data: Uint8Array) =>
  cat(enc(id), le32(data.length), data, data.length & 1 ? [0] : []);

function buildWebp() {
  const vp8x = riff('VP8X', Uint8Array.from([0x08 | 0x04, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  const vp8l = riff('VP8L', Uint8Array.from([0x2f, 0, 0, 0, 0, 1, 2]));
  const exif = riff('EXIF', cat(EXIF_ID, buildTiff()));
  const xmp = riff('XMP ', enc('<x:xmpmeta/>'));
  const body = cat(enc('WEBP'), vp8x, vp8l, exif, xmp);
  return { file: cat(enc('RIFF'), le32(body.length), body), vp8l };
}

describe('EXIF — WebP', () => {
  it('bỏ EXIF/XMP, cập nhật cờ VP8X và kích thước RIFF', () => {
    const { file, vp8l } = buildWebp();
    expect(readMetadata(file, 'webp').gps).toEqual({ lat: 21.025, lon: 105.85 });
    const out = stripMetadata(file, 'webp', { keepOrientation: false });
    expect(String.fromCharCode(...out.subarray(0, 4))).toBe('RIFF');
    const size = out[4]! | (out[5]! << 8) | (out[6]! << 16) | (out[7]! << 24);
    expect(size).toBe(out.length - 8);
    expect(out[20]! & 0x0c).toBe(0); // cờ EXIF + XMP đã tắt
    expect(countSeq(out, enc('EXIF'))).toBe(0);
    expect(countSeq(out, enc('XMP '))).toBe(0);
    expect(indexOfSeq(out, vp8l)).toBeGreaterThan(0);
  });

  it('giữ orientation → còn chunk EXIF tối thiểu và cờ EXIF', () => {
    const out = stripMetadata(buildWebp().file, 'webp');
    expect(out[20]! & 0x08).toBe(0x08);
    const m = readMetadata(out, 'webp');
    expect(m.orientation).toBe(6);
    expect(m.gps).toBeNull();
  });
});

describe('tiện ích', () => {
  it('formatExifDate', () => {
    expect(formatExifDate('2024:05:01 08:30:12')).toBe('2024-05-01 08:30');
    expect(formatExifDate(undefined)).toBeUndefined();
  });
  it('parseTiff chịu được dữ liệu rác', () => {
    expect(parseTiff(Uint8Array.from([1, 2, 3]))).toMatchObject({ orientation: 1, gps: null });
    const junk = Uint8Array.from([0x49, 0x49, 42, 0, 255, 255, 255, 255, 0, 0]);
    expect(parseTiff(junk).orientation).toBe(1);
  });
});
