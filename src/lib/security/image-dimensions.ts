/**
 * Đọc kích thước ảnh từ HEADER, không decode — để chặn ảnh "bom" (VD 30000×30000 nặng vài KB
 * nhưng decode ra 3,6 GB RAM) TRƯỚC khi đưa vào createImageBitmap / canvas.
 */
import type { FileKind } from '@/tools/registry';

export interface Dimensions {
  width: number;
  height: number;
}

/** Số byte đầu file đủ để đọc header của hầu hết ảnh (JPEG có thể cần đọc thêm, xem readDimensions). */
const HEAD = 256 * 1024;

const u16be = (b: Uint8Array, o: number) => (b[o]! << 8) | b[o + 1]!;
const u16le = (b: Uint8Array, o: number) => b[o]! | (b[o + 1]! << 8);
const u24le = (b: Uint8Array, o: number) => b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16);
const u32be = (b: Uint8Array, o: number) => ((b[o]! << 24) | (b[o + 1]! << 16) | (b[o + 2]! << 8) | b[o + 3]!) >>> 0;
const i32le = (b: Uint8Array, o: number) => b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16) | (b[o + 3]! << 24);

export function parseDimensions(kind: FileKind, b: Uint8Array): Dimensions | null {
  try {
    switch (kind) {
      case 'png':
        // IHDR luôn là chunk đầu tiên
        if (b.length < 24) return null;
        return { width: u32be(b, 16), height: u32be(b, 20) };
      case 'gif':
        if (b.length < 10) return null;
        return { width: u16le(b, 6), height: u16le(b, 8) };
      case 'bmp': {
        if (b.length < 26) return null;
        const dib = u16le(b, 14);
        if (dib === 12) return { width: u16le(b, 18), height: u16le(b, 20) };
        return { width: Math.abs(i32le(b, 18)), height: Math.abs(i32le(b, 22)) };
      }
      case 'webp':
        return parseWebp(b);
      case 'jpeg':
        return parseJpeg(b);
      case 'heic':
      case 'avif':
        return parseIspe(b);
      default:
        return null;
    }
  } catch {
    return null;
  }
}

function parseWebp(b: Uint8Array): Dimensions | null {
  if (b.length < 30) return null;
  const chunk = String.fromCharCode(b[12]!, b[13]!, b[14]!, b[15]!);
  if (chunk === 'VP8X') return { width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
  if (chunk === 'VP8 ') return { width: u16le(b, 26) & 0x3fff, height: u16le(b, 28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = b[21]! | (b[22]! << 8) | (b[23]! << 16) | (b[24]! << 24);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

function parseJpeg(b: Uint8Array): Dimensions | null {
  let o = 2;
  while (o + 9 < b.length) {
    if (b[o] !== 0xff) {
      o++;
      continue;
    }
    const marker = b[o + 1]!;
    if (marker === 0xff) {
      o++;
      continue;
    }
    // SOF0..SOF15 trừ DHT(C4), JPG(C8), DAC(CC)
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: u16be(b, o + 5), width: u16be(b, o + 7) };
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      o += 2;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return null; // tới dữ liệu ảnh mà chưa thấy SOF
    o += 2 + u16be(b, o + 2);
  }
  return null;
}

/** HEIC/AVIF: tìm box "ispe" (image spatial extents). Lấy giá trị lớn nhất (ảnh chính, không phải thumbnail). */
function parseIspe(b: Uint8Array): Dimensions | null {
  let best: Dimensions | null = null;
  for (let i = 4; i + 16 <= b.length; i++) {
    if (b[i] === 0x69 && b[i + 1] === 0x73 && b[i + 2] === 0x70 && b[i + 3] === 0x65) {
      // [size 4][ispe 4][version+flags 4][width 4][height 4]
      const width = u32be(b, i + 8);
      const height = u32be(b, i + 12);
      if (width > 0 && height > 0 && (!best || width * height > best.width * best.height)) best = { width, height };
    }
  }
  return best;
}

/** Đọc kích thước từ file (chỉ đọc phần đầu). JPEG có thể có EXIF lớn → đọc tối đa 2 MB. */
export async function readDimensions(file: Blob, kind: FileKind): Promise<Dimensions | null> {
  let head = new Uint8Array(await file.slice(0, HEAD).arrayBuffer());
  let d = parseDimensions(kind, head);
  if (!d && (kind === 'jpeg' || kind === 'heic' || kind === 'avif') && file.size > HEAD) {
    head = new Uint8Array(await file.slice(0, 2 * 1024 * 1024).arrayBuffer());
    d = parseDimensions(kind, head);
  }
  return d;
}
