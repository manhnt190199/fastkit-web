/**
 * Đọc và xoá metadata ảnh (EXIF, GPS, XMP, IPTC, comment, chunk văn bản PNG…) mà KHÔNG mã hoá lại ảnh:
 * chỉ cắt bỏ các khối metadata, dữ liệu ảnh nén giữ nguyên từng byte → không giảm chất lượng.
 *
 * - JPEG: bỏ APP1 (Exif, XMP), APP13 (IPTC/Photoshop), COM, các APPn khác và dữ liệu thừa sau EOI
 *   (ảnh phụ MPF của điện thoại có thể chứa EXIF/GPS riêng). GIỮ APP0 JFIF, APP2 ICC_PROFILE, APP14 Adobe.
 * - PNG: bỏ tEXt, zTXt, iTXt, eXIf, tIME. Giữ iCCP, sRGB, gAMA, cHRM, pHYs… CRC từng chunk giữ nguyên.
 * - WebP: bỏ chunk EXIF, XMP, cập nhật cờ VP8X và kích thước RIFF.
 * - Orientation ≠ 1: (tuỳ chọn) ghi lại khối EXIF tối thiểu chỉ chứa Orientation để ảnh không bị xoay sai.
 *
 * Toàn bộ là hàm thuần trên Uint8Array → chạy được trong Node (test) lẫn trình duyệt.
 */

export type MetaKind = 'jpeg' | 'png' | 'webp';

export interface GpsCoord {
  lat: number;
  lon: number;
}

export interface ImageMeta {
  /** Có khối EXIF (APP1 Exif / eXIf / chunk EXIF). */
  exif: boolean;
  /** Có thư mục GPS trong EXIF (kể cả khi không đọc được toạ độ). */
  gpsPresent: boolean;
  gps: GpsCoord | null;
  make?: string;
  model?: string;
  lens?: string;
  /** Ngày chụp (DateTimeOriginal, hoặc DateTime nếu không có). Dạng "YYYY:MM:DD HH:MM:SS". */
  dateTime?: string;
  software?: string;
  artist?: string;
  copyright?: string;
  /** 1..8, mặc định 1 (không xoay). */
  orientation: number;
  xmp: boolean;
  iptc: boolean;
  comment: boolean;
  /** Từ khoá chunk văn bản PNG (tEXt/zTXt/iTXt), VD "Software", "Comment". */
  textKeys: string[];
  /** Khối metadata khác tìm thấy (MPF, tIME, dữ liệu sau EOI…). */
  other: string[];
}

export class MetaError extends Error {
  code = 'decode' as const;
}

const fail = (msg: string): never => {
  throw new MetaError(msg);
};

// ───────────────────────────── tiện ích byte ─────────────────────────────

const u16be = (b: Uint8Array, o: number) => (b[o]! << 8) | b[o + 1]!;
const u32be = (b: Uint8Array, o: number) =>
  ((b[o]! << 24) | (b[o + 1]! << 16) | (b[o + 2]! << 8) | b[o + 3]!) >>> 0;
const u32le = (b: Uint8Array, o: number) =>
  (b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16) | (b[o + 3]! << 24)) >>> 0;
const ascii = (b: Uint8Array, o: number, n: number) =>
  String.fromCharCode(...b.subarray(o, Math.min(b.length, o + n)));
const startsWithAscii = (b: Uint8Array, o: number, s: string) => ascii(b, o, s.length) === s;

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const be32 = (v: number) => Uint8Array.of((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
const le32 = (v: number) => Uint8Array.of(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255);
const asciiBytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

/** CRC-32 (dùng cho chunk PNG). */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(b: Uint8Array, start = 0, end = b.length): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ b[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ───────────────────────────── TIFF / EXIF ─────────────────────────────

/** Khối TIFF tối thiểu (little-endian) chỉ có IFD0 với 1 thẻ Orientation. 26 byte. */
export function minimalOrientationTiff(orientation: number): Uint8Array {
  const o = orientation & 0xff;
  // "II" 42 | offset IFD0 = 8 | 1 entry | tag 0x0112, SHORT, count 1, value | next IFD = 0
  return Uint8Array.of(
    0x49,
    0x49,
    0x2a,
    0x00,
    8,
    0,
    0,
    0,
    1,
    0,
    0x12,
    0x01,
    3,
    0,
    1,
    0,
    0,
    0,
    o,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
  );
}

interface TiffInfo {
  orientation: number;
  make?: string;
  model?: string;
  lens?: string;
  dateTime?: string;
  software?: string;
  artist?: string;
  copyright?: string;
  gpsPresent: boolean;
  gps: GpsCoord | null;
}

const TYPE_SIZE: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  6: 1,
  7: 1,
  8: 2,
  9: 4,
  10: 8,
  11: 4,
  12: 8,
};

interface Entry {
  type: number;
  count: number;
  /** Vị trí dữ liệu (tương đối với đầu TIFF). */
  at: number;
}

/** Đọc khối TIFF (EXIF). Mọi truy cập đều kiểm tra biên; dữ liệu hỏng → bỏ qua phần hỏng, không ném lỗi. */
export function parseTiff(b: Uint8Array): TiffInfo {
  const info: TiffInfo = { orientation: 1, gpsPresent: false, gps: null };
  if (b.length < 8) return info;
  const le = b[0] === 0x49 && b[1] === 0x49;
  if (!le && !(b[0] === 0x4d && b[1] === 0x4d)) return info;
  const u16 = (o: number) => (o + 2 <= b.length ? (le ? b[o]! | (b[o + 1]! << 8) : u16be(b, o)) : -1);
  const u32 = (o: number) => (o + 4 <= b.length ? (le ? u32le(b, o) : u32be(b, o)) : -1);
  if (u16(2) !== 42) return info;

  const seen = new Set<number>();
  const readIfd = (off: number): Map<number, Entry> => {
    const map = new Map<number, Entry>();
    if (off < 8 || off + 2 > b.length || seen.has(off)) return map;
    seen.add(off);
    const n = Math.min(u16(off), 500);
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12;
      if (e + 12 > b.length) break;
      const type = u16(e + 2);
      const count = u32(e + 4);
      const size = (TYPE_SIZE[type] ?? 0) * count;
      if (!size || size > b.length) continue;
      const at = size <= 4 ? e + 8 : u32(e + 8);
      if (at < 0 || at + size > b.length) continue;
      map.set(u16(e), { type, count, at });
    }
    return map;
  };
  const str = (e: Entry | undefined): string | undefined => {
    if (!e || (e.type !== 2 && e.type !== 7 && e.type !== 1)) return undefined;
    let raw = b.subarray(e.at, e.at + Math.min(e.count, 256));
    const nul = raw.indexOf(0);
    if (nul >= 0) raw = raw.subarray(0, nul);
    const s = new TextDecoder('utf-8', { fatal: false }).decode(raw).trim();
    return s || undefined;
  };
  const short = (e: Entry | undefined) => (e && e.type === 3 ? u16(e.at) : -1);
  const rationals = (e: Entry | undefined, n: number): number[] | null => {
    if (!e || (e.type !== 5 && e.type !== 10) || e.count < n) return null;
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const num = u32(e.at + i * 8);
      const den = u32(e.at + i * 8 + 4);
      if (den <= 0) return null;
      out.push(num / den);
    }
    return out;
  };

  const ifd0 = readIfd(u32(4));
  const o = short(ifd0.get(0x0112));
  if (o >= 1 && o <= 8) info.orientation = o;
  info.make = str(ifd0.get(0x010f));
  info.model = str(ifd0.get(0x0110));
  info.software = str(ifd0.get(0x0131));
  info.dateTime = str(ifd0.get(0x0132));
  info.artist = str(ifd0.get(0x013b));
  info.copyright = str(ifd0.get(0x8298));

  const exifPtr = ifd0.get(0x8769);
  if (exifPtr && exifPtr.type === 4) {
    const exif = readIfd(u32(exifPtr.at));
    info.dateTime = str(exif.get(0x9003)) ?? info.dateTime;
    info.lens = str(exif.get(0xa434));
  }
  const gpsPtr = ifd0.get(0x8825);
  if (gpsPtr && gpsPtr.type === 4) {
    const gps = readIfd(u32(gpsPtr.at));
    info.gpsPresent = gps.size > 0;
    const lat = rationals(gps.get(2), 3);
    const lon = rationals(gps.get(4), 3);
    if (lat && lon) {
      let la = lat[0]! + lat[1]! / 60 + lat[2]! / 3600;
      let lo = lon[0]! + lon[1]! / 60 + lon[2]! / 3600;
      if (str(gps.get(1))?.toUpperCase() === 'S') la = -la;
      if (str(gps.get(3))?.toUpperCase() === 'W') lo = -lo;
      if (Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) {
        info.gps = { lat: Math.round(la * 1e6) / 1e6, lon: Math.round(lo * 1e6) / 1e6 };
      }
    }
  }
  return info;
}

const emptyMeta = (): ImageMeta => ({
  exif: false,
  gpsPresent: false,
  gps: null,
  orientation: 1,
  xmp: false,
  iptc: false,
  comment: false,
  textKeys: [],
  other: [],
});

function mergeTiff(meta: ImageMeta, tiff: Uint8Array) {
  if (meta.exif) return; // chỉ đọc khối EXIF đầu tiên
  meta.exif = true;
  const t = parseTiff(tiff);
  Object.assign(meta, t);
}

/** Bỏ tiền tố "Exif\0\0" nếu có (một số phần mềm ghi vào chunk PNG/WebP). */
const stripExifPrefix = (b: Uint8Array) => (startsWithAscii(b, 0, 'Exif\0\0') ? b.subarray(6) : b);

// ───────────────────────────── JPEG ─────────────────────────────

interface JpegSeg {
  marker: number;
  start: number;
  end: number;
}

interface JpegLayout {
  segs: JpegSeg[];
  /** Vị trí marker SOS đầu tiên (FF DA). */
  scanStart: number;
  /** Vị trí ngay sau EOI (hoặc cuối file nếu thiếu EOI). */
  eoiEnd: number;
}

function parseJpeg(b: Uint8Array): JpegLayout {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) fail('not jpeg');
  const segs: JpegSeg[] = [];
  let i = 2;
  let scanStart = -1;
  while (i + 1 < b.length) {
    if (b[i] !== 0xff) fail('bad marker');
    // Byte đệm FF FF…
    while (b[i + 1] === 0xff && i + 2 < b.length) i++;
    const m = b[i + 1]!;
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
      i += 2;
      continue;
    }
    if (m === 0xd9) return { segs, scanStart: i, eoiEnd: i + 2 }; // ảnh không có dữ liệu quét
    if (m === 0xda) {
      scanStart = i;
      break;
    }
    if (i + 4 > b.length) fail('truncated');
    const len = u16be(b, i + 2);
    if (len < 2 || i + 2 + len > b.length) fail('bad segment length');
    segs.push({ marker: m, start: i, end: i + 2 + len });
    i += 2 + len;
  }
  if (scanStart < 0) fail('no image data');
  return { segs, scanStart, eoiEnd: findEoi(b, scanStart) };
}

/**
 * Tìm EOI sau SOS. Trong dữ liệu nén, byte FF luôn đi kèm 00 (byte nhồi) hoặc RSTn;
 * các marker khác (DHT, SOS của ảnh progressive…) có độ dài → nhảy qua để không nhận nhầm FF D9 trong payload.
 */
function findEoi(b: Uint8Array, from: number): number {
  const n = b.length;
  let i = from;
  while (i + 1 < n) {
    if (b[i] !== 0xff) {
      i++;
      continue;
    }
    const m = b[i + 1]!;
    if (m === 0xff) {
      i++;
      continue;
    }
    if (m === 0x00 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
      i += 2;
      continue;
    }
    if (m === 0xd9) return i + 2;
    if (i + 4 > n) return n;
    i += 2 + u16be(b, i + 2);
  }
  return n;
}

const APP0 = 0xe0;
const APP1 = 0xe1;
const APP2 = 0xe2;
const APP13 = 0xed;
const APP14 = 0xee;
const COM = 0xfe;

function readJpegMeta(b: Uint8Array): ImageMeta {
  const meta = emptyMeta();
  const { segs, eoiEnd } = parseJpeg(b);
  for (const s of segs) {
    const d = s.start + 4;
    const data = b.subarray(d, s.end);
    if (s.marker === APP1) {
      if (startsWithAscii(data, 0, 'Exif\0')) mergeTiff(meta, data.subarray(6));
      else if (startsWithAscii(data, 0, 'http://ns.adobe.com/')) meta.xmp = true;
      else meta.other.push('APP1');
    } else if (s.marker === APP13) meta.iptc = true;
    else if (s.marker === COM) meta.comment = true;
    else if (s.marker === APP2 && !startsWithAscii(data, 0, 'ICC_PROFILE\0')) {
      meta.other.push(startsWithAscii(data, 0, 'MPF\0') ? 'MPF' : 'APP2');
    } else if (s.marker === APP0 && !startsWithAscii(data, 0, 'JFIF\0')) {
      meta.other.push(startsWithAscii(data, 0, 'JFXX\0') ? 'JFXX' : 'APP0');
    } else if (s.marker > APP2 && s.marker <= 0xef && s.marker !== APP13 && s.marker !== APP14) {
      meta.other.push(`APP${s.marker - APP0}`);
    }
  }
  if (b.length - eoiEnd > 16) meta.other.push('trailer');
  return meta;
}

/** Có giữ segment JPEG này không (danh sách trắng). */
function keepJpegSeg(b: Uint8Array, s: JpegSeg): boolean {
  const m = s.marker;
  const d = s.start + 4;
  if (m === COM) return false;
  if (m >= APP0 && m <= 0xef) {
    if (m === APP0) return startsWithAscii(b, d, 'JFIF\0');
    if (m === APP2) return startsWithAscii(b, d, 'ICC_PROFILE\0');
    if (m === APP14) return startsWithAscii(b, d, 'Adobe');
    return false; // APP1 (Exif/XMP), APP13 (IPTC) và các APPn khác
  }
  return true; // DQT, SOF, DHT, DRI…
}

function jpegOrientationSeg(orientation: number): Uint8Array {
  const tiff = minimalOrientationTiff(orientation);
  const len = 2 + 6 + tiff.length;
  return concat([Uint8Array.of(0xff, APP1, len >> 8, len & 255), asciiBytes('Exif\0\0'), tiff]);
}

function stripJpeg(b: Uint8Array, orientation: number): Uint8Array {
  const { segs, scanStart, eoiEnd } = parseJpeg(b);
  const parts: Uint8Array[] = [Uint8Array.of(0xff, 0xd8)];
  const kept = segs.filter((s) => keepJpegSeg(b, s));
  const ori = orientation !== 1 ? jpegOrientationSeg(orientation) : null;
  // APP1 tối thiểu đặt ngay sau APP0 JFIF (nếu có), không thì ngay sau SOI.
  let inserted = !ori;
  kept.forEach((s, idx) => {
    if (!inserted && !(idx === 0 && s.marker === APP0)) {
      parts.push(ori!);
      inserted = true;
    }
    parts.push(b.subarray(s.start, s.end));
  });
  if (!inserted) parts.push(ori!);
  // Dữ liệu ảnh từ SOS tới EOI: sao chép nguyên vẹn. Bỏ phần thừa sau EOI.
  parts.push(b.subarray(scanStart, eoiEnd));
  return concat(parts);
}

/** Ghi mật độ điểm ảnh (DPI) vào JFIF APP0 — giúp phần mềm in hiểu đúng kích thước thật. */
export function setJpegDpi(b: Uint8Array, dpi: number): Uint8Array {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return b;
  const d = Math.max(1, Math.min(65535, Math.round(dpi)));
  if (b[2] === 0xff && b[3] === APP0 && startsWithAscii(b, 6, 'JFIF\0') && b.length > 18) {
    const out = b.slice();
    out[13] = 1; // đơn vị: chấm/inch
    out[14] = d >> 8;
    out[15] = d & 255;
    out[16] = d >> 8;
    out[17] = d & 255;
    return out;
  }
  const app0 = concat([
    Uint8Array.of(0xff, APP0, 0, 16),
    asciiBytes('JFIF\0'),
    Uint8Array.of(1, 1, 1, d >> 8, d & 255, d >> 8, d & 255, 0, 0),
  ]);
  return concat([b.subarray(0, 2), app0, b.subarray(2)]);
}

// ───────────────────────────── PNG ─────────────────────────────

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

interface PngChunk {
  type: string;
  start: number;
  end: number;
}

function parsePng(b: Uint8Array): PngChunk[] {
  if (b.length < 8 || !PNG_SIG.every((v, i) => b[i] === v)) fail('not png');
  const chunks: PngChunk[] = [];
  let i = 8;
  while (i + 12 <= b.length) {
    const len = u32be(b, i);
    const end = i + 12 + len;
    if (end > b.length) fail('bad chunk length');
    const type = ascii(b, i + 4, 4);
    chunks.push({ type, start: i, end });
    i = end;
    if (type === 'IEND') break;
  }
  if (!chunks.some((c) => c.type === 'IEND')) fail('no IEND');
  return chunks;
}

const PNG_DROP = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const body = concat([asciiBytes(type), data]);
  return concat([be32(data.length), body, be32(crc32(body))]);
}

function readPngMeta(b: Uint8Array): ImageMeta {
  const meta = emptyMeta();
  for (const c of parsePng(b)) {
    const data = b.subarray(c.start + 8, c.end - 4);
    if (c.type === 'eXIf') mergeTiff(meta, stripExifPrefix(data));
    else if (c.type === 'tEXt' || c.type === 'zTXt' || c.type === 'iTXt') {
      const nul = data.indexOf(0);
      const key = ascii(data, 0, Math.min(nul < 0 ? data.length : nul, 79));
      if (key === 'XML:com.adobe.xmp') meta.xmp = true;
      else if (key && !meta.textKeys.includes(key)) meta.textKeys.push(key);
    } else if (c.type === 'tIME') meta.other.push('tIME');
  }
  return meta;
}

function stripPng(b: Uint8Array, orientation: number): Uint8Array {
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let inserted = orientation === 1;
  for (const c of parsePng(b)) {
    if (PNG_DROP.has(c.type)) continue;
    // eXIf phải đứng trước IDAT
    if (!inserted && c.type === 'IDAT') {
      parts.push(pngChunk('eXIf', minimalOrientationTiff(orientation)));
      inserted = true;
    }
    parts.push(b.subarray(c.start, c.end));
  }
  return concat(parts);
}

// ───────────────────────────── WebP ─────────────────────────────

interface RiffChunk {
  id: string;
  start: number;
  /** Hết dữ liệu (chưa tính byte đệm). */
  dataEnd: number;
  /** Hết chunk (kể cả byte đệm nếu kích thước lẻ). */
  end: number;
}

function parseWebp(b: Uint8Array): RiffChunk[] {
  if (b.length < 20 || !startsWithAscii(b, 0, 'RIFF') || !startsWithAscii(b, 8, 'WEBP')) fail('not webp');
  const total = Math.min(b.length, 8 + u32le(b, 4));
  const chunks: RiffChunk[] = [];
  let i = 12;
  while (i + 8 <= total) {
    const size = u32le(b, i + 4);
    const dataEnd = i + 8 + size;
    if (dataEnd > b.length) fail('bad chunk size');
    const end = Math.min(b.length, dataEnd + (size & 1));
    chunks.push({ id: ascii(b, i, 4), start: i, dataEnd, end });
    i = end;
  }
  if (!chunks.length) fail('empty webp');
  return chunks;
}

const VP8X_EXIF = 0x08;
const VP8X_XMP = 0x04;

function readWebpMeta(b: Uint8Array): ImageMeta {
  const meta = emptyMeta();
  for (const c of parseWebp(b)) {
    if (c.id === 'EXIF') mergeTiff(meta, stripExifPrefix(b.subarray(c.start + 8, c.dataEnd)));
    else if (c.id === 'XMP ') meta.xmp = true;
  }
  return meta;
}

function riffChunk(id: string, data: Uint8Array): Uint8Array {
  const pad = data.length & 1 ? Uint8Array.of(0) : new Uint8Array(0);
  return concat([asciiBytes(id), le32(data.length), data, pad]);
}

function stripWebp(b: Uint8Array, orientation: number): Uint8Array {
  const parts: Uint8Array[] = [];
  const keepOri = orientation !== 1;
  let hasVp8x = false;
  for (const c of parseWebp(b)) {
    if (c.id === 'EXIF' || c.id === 'XMP ') continue;
    if (c.id === 'VP8X' && c.dataEnd - c.start >= 9) {
      hasVp8x = true;
      const chunk = b.slice(c.start, c.end);
      chunk[8] = (chunk[8]! & ~(VP8X_EXIF | VP8X_XMP)) | (keepOri ? VP8X_EXIF : 0);
      parts.push(chunk);
      continue;
    }
    parts.push(b.subarray(c.start, c.end));
  }
  // EXIF chỉ hợp lệ khi có VP8X (định dạng mở rộng); chunk EXIF đặt sau dữ liệu ảnh.
  if (keepOri && hasVp8x) parts.push(riffChunk('EXIF', minimalOrientationTiff(orientation)));
  const body = concat(parts);
  return concat([asciiBytes('RIFF'), le32(body.length + 4), asciiBytes('WEBP'), body]);
}

// ───────────────────────────── API chung ─────────────────────────────

/** Đọc metadata. Ném MetaError nếu cấu trúc file hỏng. */
export function readMetadata(b: Uint8Array, kind: MetaKind): ImageMeta {
  if (kind === 'jpeg') return readJpegMeta(b);
  if (kind === 'png') return readPngMeta(b);
  return readWebpMeta(b);
}

export interface StripOptions {
  /** Giữ lại thẻ Orientation (nếu ≠ 1) trong khối EXIF tối thiểu. Mặc định true. */
  keepOrientation?: boolean;
}

/** Xoá metadata, KHÔNG mã hoá lại ảnh. Ném MetaError nếu cấu trúc file hỏng. */
export function stripMetadata(b: Uint8Array, kind: MetaKind, opts: StripOptions = {}): Uint8Array {
  const keep = opts.keepOrientation ?? true;
  const orientation = keep ? readMetadata(b, kind).orientation : 1;
  if (kind === 'jpeg') return stripJpeg(b, orientation);
  if (kind === 'png') return stripPng(b, orientation);
  return stripWebp(b, orientation);
}

/** Có thông tin riêng tư nào đáng chú ý không (để hiển thị cảnh báo). */
export function hasAnyMetadata(m: ImageMeta): boolean {
  return m.exif || m.xmp || m.iptc || m.comment || m.textKeys.length > 0 || m.other.length > 0;
}

/** "2024:05:01 08:30:00" → "2024-05-01 08:30". */
export function formatExifDate(s: string | undefined): string | undefined {
  if (!s) return undefined;
  const m = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2})/.exec(s);
  return m ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}` : s;
}
