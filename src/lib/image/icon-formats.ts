/**
 * Bộ mã hoá file icon, hàm thuần (không DOM), có test: dùng cho Tạo favicon và Chuyển ảnh sang ICO.
 *
 * ICO (Windows) — little-endian:
 *   ICONDIR 6 byte (dự trữ 0, kiểu 1 = icon, số ảnh) → mỗi ảnh một ICONDIRENTRY 16 byte → dữ liệu ảnh.
 *   Dữ liệu mỗi ảnh là PNG (Windows Vista trở lên, mọi trình duyệt hiện đại) HOẶC bitmap DIB 32 bit
 *   (BITMAPINFOHEADER, chiều cao ghi gấp đôi, điểm ảnh BGRA từ dưới lên + mặt nạ AND 1 bit) — dạng tương thích
 *   rộng nhất. Microsoft khuyên: cỡ 256 lưu PNG cho nhẹ, cỡ nhỏ lưu bitmap.
 *
 * ICNS (macOS) — big-endian:
 *   'icns' + tổng độ dài (4 byte) → các khối: mã loại OSType 4 ký tự + độ dài khối (gồm 8 byte đầu) + PNG.
 */

export const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export const isPng = (b: Uint8Array) => b.length >= 8 && PNG_SIGNATURE.every((v, i) => b[i] === v);

/** Dữ liệu là bitmap DIB của icon (bắt đầu bằng BITMAPINFOHEADER: biSize = 40, little-endian). */
export const isIconDib = (b: Uint8Array) =>
  b.length >= 40 && b[0] === 40 && b[1] === 0 && b[2] === 0 && b[3] === 0;

// ───────────────────────────── ICO ─────────────────────────────

export interface IcoImage {
  /** Cạnh ảnh vuông (1..256). */
  size: number;
  /** PNG, hoặc bitmap DIB tạo bằng encodeIcoBitmap(). */
  data: Uint8Array;
}

/** Số byte một hàng của mặt nạ AND 1 bit (mỗi hàng đệm đủ bội số 32 bit). */
export const andMaskRowBytes = (width: number) => Math.ceil(width / 32) * 4;

/** Ngưỡng alpha: điểm ảnh có alpha < ngưỡng được đánh dấu "trong suốt" trong mặt nạ AND (cho phần mềm cũ). */
export const AND_MASK_ALPHA_THRESHOLD = 128;

/**
 * Ảnh RGBA (thứ tự hàng từ trên xuống, như ImageData của canvas, alpha KHÔNG nhân trước) → bitmap DIB 32 bit
 * dùng trong file ICO:
 *  - BITMAPINFOHEADER 40 byte: biWidth = w, biHeight = 2h (ảnh màu + mặt nạ), planes 1, 32 bit/điểm, BI_RGB (0),
 *    biSizeImage = số byte ảnh màu + mặt nạ, các trường còn lại 0.
 *  - Ảnh màu: h hàng × w × 4 byte, thứ tự B G R A, hàng DƯỚI CÙNG ghi trước.
 *  - Mặt nạ AND: h hàng, mỗi điểm 1 bit (1 = trong suốt), bit cao nhất là điểm bên trái, mỗi hàng đệm tới
 *    bội số 4 byte, cũng từ dưới lên. Điểm ảnh hoàn toàn trong suốt được ghi màu 0 để vẽ kiểu XOR cũ vẫn sạch.
 */
export function encodeIcoBitmap(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): Uint8Array {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 256 ||
    height > 256
  )
    throw new Error(`Kích thước bitmap ICO không hợp lệ: ${width}×${height}`);
  if (rgba.length !== width * height * 4) throw new Error('Độ dài dữ liệu RGBA không khớp kích thước');
  const xorBytes = width * height * 4;
  const maskRow = andMaskRowBytes(width);
  const andBytes = maskRow * height;
  const out = new Uint8Array(40 + xorBytes + andBytes);
  const v = new DataView(out.buffer);
  v.setUint32(0, 40, true); // biSize
  v.setInt32(4, width, true); // biWidth
  v.setInt32(8, height * 2, true); // biHeight: ảnh màu + mặt nạ
  v.setUint16(12, 1, true); // biPlanes
  v.setUint16(14, 32, true); // biBitCount
  v.setUint32(16, 0, true); // biCompression = BI_RGB
  v.setUint32(20, xorBytes + andBytes, true); // biSizeImage
  // biXPelsPerMeter, biYPelsPerMeter, biClrUsed, biClrImportant = 0 (đã là 0)
  const maskStart = 40 + xorBytes;
  for (let y = 0; y < height; y++) {
    const srcRow = y * width * 4;
    const dstRow = height - 1 - y; // từ dưới lên
    const xorRow = 40 + dstRow * width * 4;
    const andRow = maskStart + dstRow * maskRow;
    for (let x = 0; x < width; x++) {
      const s = srcRow + x * 4;
      const a = rgba[s + 3]!;
      const d = xorRow + x * 4;
      if (a > 0) {
        out[d] = rgba[s + 2]!; // B
        out[d + 1] = rgba[s + 1]!; // G
        out[d + 2] = rgba[s]!; // R
        out[d + 3] = a;
      }
      if (a < AND_MASK_ALPHA_THRESHOLD) {
        const k = andRow + (x >> 3);
        out[k] = (out[k] ?? 0) | (0x80 >> (x & 7));
      }
    }
  }
  return out;
}

/**
 * Ghép nhiều ảnh vuông (PNG hoặc bitmap DIB) thành file .ico, giữ nguyên thứ tự truyền vào.
 * ICONDIRENTRY: rộng, cao (0 nghĩa là 256), số màu 0, dự trữ 0, planes 1, 32 bit/điểm, độ dài dữ liệu, vị trí dữ liệu.
 */
export function encodeIco(images: IcoImage[]): Uint8Array {
  if (!images.length || images.length > 255) throw new Error('ICO cần 1..255 ảnh');
  for (const im of images) {
    if (!Number.isInteger(im.size) || im.size < 1 || im.size > 256)
      throw new Error(`Kích thước ICO không hợp lệ: ${im.size}`);
    if (!isPng(im.data) && !isIconDib(im.data))
      throw new Error('Dữ liệu ảnh ICO phải là PNG hoặc bitmap DIB');
  }
  const headerLen = 6 + 16 * images.length;
  const total = headerLen + images.reduce((s, im) => s + im.data.length, 0);
  const out = new Uint8Array(total);
  const v = new DataView(out.buffer);
  v.setUint16(0, 0, true);
  v.setUint16(2, 1, true);
  v.setUint16(4, images.length, true);
  let offset = headerLen;
  images.forEach((im, i) => {
    const e = 6 + 16 * i;
    out[e] = im.size === 256 ? 0 : im.size;
    out[e + 1] = im.size === 256 ? 0 : im.size;
    out[e + 2] = 0;
    out[e + 3] = 0;
    v.setUint16(e + 4, 1, true);
    v.setUint16(e + 6, 32, true);
    v.setUint32(e + 8, im.data.length, true);
    v.setUint32(e + 12, offset, true);
    out.set(im.data, offset);
    offset += im.data.length;
  });
  return out;
}

export interface IcoEntryInfo {
  size: number;
  bpp: number;
  bytes: number;
  offset: number;
  format: 'png' | 'bmp' | 'unknown';
}

/** Đọc lại mục lục file ICO (dùng cho test và kiểm tra). */
export function readIcoHeader(b: Uint8Array): { count: number; entries: IcoEntryInfo[] } {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 6 || v.getUint16(0, true) !== 0 || v.getUint16(2, true) !== 1)
    throw new Error('Không phải file ICO');
  const count = v.getUint16(4, true);
  if (b.length < 6 + 16 * count) throw new Error('File ICO bị cắt cụt');
  const entries = Array.from({ length: count }, (_, i): IcoEntryInfo => {
    const e = 6 + 16 * i;
    const bytes = v.getUint32(e + 8, true);
    const offset = v.getUint32(e + 12, true);
    const data = b.subarray(offset, offset + bytes);
    return {
      size: b[e] || 256,
      bpp: v.getUint16(e + 6, true),
      bytes,
      offset,
      format: isPng(data) ? 'png' : isIconDib(data) ? 'bmp' : 'unknown',
    };
  });
  return { count, entries };
}

// ───────────────────────────── ICNS ─────────────────────────────

/** Các khối PNG của ICNS (mã OSType → cạnh ảnh thật, tính bằng pixel). */
export const ICNS_TYPES = [
  { type: 'icp4', px: 16, label: '16' },
  { type: 'ic11', px: 32, label: '16@2x' },
  { type: 'icp5', px: 32, label: '32' },
  { type: 'ic12', px: 64, label: '32@2x' },
  { type: 'icp6', px: 64, label: '64' },
  { type: 'ic07', px: 128, label: '128' },
  { type: 'ic13', px: 256, label: '128@2x' },
  { type: 'ic08', px: 256, label: '256' },
  { type: 'ic14', px: 512, label: '256@2x' },
  { type: 'ic09', px: 512, label: '512' },
  { type: 'ic10', px: 1024, label: '512@2x' },
] as const;

export type IcnsType = (typeof ICNS_TYPES)[number]['type'];

export interface IcnsImage {
  type: IcnsType;
  png: Uint8Array;
}

const writeOsType = (out: Uint8Array, at: number, s: string) => {
  for (let i = 0; i < 4; i++) out[at + i] = s.charCodeAt(i);
};

/** Ghép các ảnh PNG thành file .icns (mỗi mã loại chỉ một lần). */
export function encodeIcns(images: IcnsImage[]): Uint8Array {
  if (!images.length) throw new Error('ICNS cần ít nhất 1 ảnh');
  const known = new Set<string>(ICNS_TYPES.map((t) => t.type));
  const seen = new Set<string>();
  for (const im of images) {
    if (!known.has(im.type)) throw new Error(`Mã loại ICNS không hỗ trợ: ${im.type}`);
    if (seen.has(im.type)) throw new Error(`Trùng mã loại ICNS: ${im.type}`);
    seen.add(im.type);
    if (!isPng(im.png)) throw new Error('Dữ liệu ICNS phải là PNG');
  }
  const total = 8 + images.reduce((s, im) => s + 8 + im.png.length, 0);
  const out = new Uint8Array(total);
  const v = new DataView(out.buffer);
  writeOsType(out, 0, 'icns');
  v.setUint32(4, total, false);
  let at = 8;
  for (const im of images) {
    writeOsType(out, at, im.type);
    v.setUint32(at + 4, 8 + im.png.length, false);
    out.set(im.png, at + 8);
    at += 8 + im.png.length;
  }
  return out;
}

/** Đọc danh sách khối trong file .icns (dùng cho test và kiểm tra). */
export function readIcns(b: Uint8Array): {
  length: number;
  entries: { type: string; offset: number; bytes: number }[];
} {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const tag = (at: number) => String.fromCharCode(b[at]!, b[at + 1]!, b[at + 2]!, b[at + 3]!);
  if (b.length < 8 || tag(0) !== 'icns') throw new Error('Không phải file ICNS');
  const length = v.getUint32(4, false);
  if (length !== b.length) throw new Error('Độ dài ICNS không khớp');
  const entries: { type: string; offset: number; bytes: number }[] = [];
  let at = 8;
  while (at + 8 <= length) {
    const bytes = v.getUint32(at + 4, false);
    if (bytes < 8 || at + bytes > length) throw new Error('Khối ICNS hỏng');
    entries.push({ type: tag(at), offset: at, bytes });
    at += bytes;
  }
  return { length, entries };
}
