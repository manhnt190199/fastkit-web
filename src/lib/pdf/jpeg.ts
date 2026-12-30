/**
 * Đọc nhanh thông tin JPEG từ header (hàm thuần, không decode):
 * - EXIF Orientation (1 = không xoay). Trình xem PDF BỎ QUA EXIF, nên JPEG có Orientation ≠ 1
 *   phải được vẽ lại (đã xoay đúng) trước khi nhúng vào PDF.
 * - Số kênh màu (1 = xám, 3 = YCbCr/RGB, 4 = CMYK) và kích thước từ khung SOF.
 */

export interface JpegInfo {
  orientation: number;
  components: number;
  width: number;
  height: number;
}

function exifOrientation(b: Uint8Array, start: number, end: number): number {
  // "Exif\0\0"
  if (end - start < 14 || b[start] !== 0x45 || b[start + 1] !== 0x78 || b[start + 2] !== 0x69 || b[start + 3] !== 0x66)
    return 1;
  const t = start + 6; // đầu TIFF header
  const le = b[t] === 0x49 && b[t + 1] === 0x49;
  if (!le && !(b[t] === 0x4d && b[t + 1] === 0x4d)) return 1;
  const u16 = (o: number) => (le ? b[o]! | (b[o + 1]! << 8) : (b[o]! << 8) | b[o + 1]!);
  const u32 = (o: number) => (le ? u16(o) + u16(o + 2) * 65536 : u16(o) * 65536 + u16(o + 2));
  const ifd = t + u32(t + 4);
  if (ifd + 2 > end) return 1;
  const count = u16(ifd);
  for (let i = 0; i < count; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > end) break;
    if (u16(e) === 0x0112) {
      const v = u16(e + 8);
      return v >= 1 && v <= 8 ? v : 1;
    }
  }
  return 1;
}

/** Trả null nếu không phải JPEG hợp lệ (không tìm thấy SOF). */
export function readJpegInfo(b: Uint8Array): JpegInfo | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let orientation = 1;
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1]!;
    if (marker === 0xff) {
      i++; // byte đệm
      continue;
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      i += 2;
      continue;
    }
    const len = (b[i + 2]! << 8) | b[i + 3]!;
    if (len < 2) return null;
    const segStart = i + 4;
    const segEnd = Math.min(b.length, i + 2 + len);
    if (marker === 0xe1) orientation = exifOrientation(b, segStart, segEnd);
    // SOF0..SOF15, trừ DHT (C4), JPG (C8), DAC (CC)
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (segStart + 6 > b.length) return null;
      const height = (b[segStart + 1]! << 8) | b[segStart + 2]!;
      const width = (b[segStart + 3]! << 8) | b[segStart + 4]!;
      const components = b[segStart + 5]!;
      return { orientation, components, width, height };
    }
    if (marker === 0xda || marker === 0xd9) return null; // tới dữ liệu ảnh mà chưa thấy SOF
    i += 2 + len;
  }
  return null;
}
