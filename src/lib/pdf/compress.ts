/**
 * Nén PDF chế độ "giữ chữ" — chạy trong Web Worker:
 *  1. Ảnh JPEG (DCTDecode) RGB/xám: decode bằng createImageBitmap, thu nhỏ nếu vượt DPI mục tiêu
 *     (ước lượng từ cạnh dài của trang chứa ảnh), mã hoá lại JPEG theo mức chất lượng.
 *  2. Ảnh Flate DeviceRGB/DeviceGray 8 bit (không SMask/Mask/Decode) → thử chuyển sang JPEG.
 *  3. Stream chưa nén (không có /Filter) → nén Flate.
 * Chỉ thay khi kết quả NHỎ HƠN. Ảnh có SMask, mặt nạ, CMYK, màu đặc biệt, EXIF xoay… được giữ nguyên.
 */
import {
  PDFArray,
  PDFDict,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
  type PDFDocument,
  type PDFObject,
} from '@cantoo/pdf-lib';
import { unzlibSync, inflateSync, zlibSync } from 'fflate';
import { LIMITS } from '@/config/limits';
import { readJpegInfo } from './jpeg';

export type CompressLevel = 'low' | 'medium' | 'high';

/** low = nén nhẹ (đẹp nhất), high = nén mạnh (nhỏ nhất). */
export const LEVEL_SETTINGS: Record<CompressLevel, { dpi: number; quality: number }> = {
  low: { dpi: 200, quality: 0.82 },
  medium: { dpi: 150, quality: 0.7 },
  high: { dpi: 100, quality: 0.55 },
};

export interface CompressStats {
  images: number;
  imagesReplaced: number;
  streamsCompressed: number;
  /** false nếu trình duyệt không có OffscreenCanvas trong worker (chỉ tối ưu cấu trúc). */
  imageSupport: boolean;
}

const N = (s: string) => PDFName.of(s);
const A4_LONG_SIDE = 842;

/**
 * Bỏ bộ lọc dự đoán PNG (Predictor ≥ 10) của dữ liệu Flate. Mỗi hàng có 1 byte loại bộ lọc đầu dòng.
 * Trả null nếu dữ liệu không đủ dài / bộ lọc không hợp lệ.
 */
export function unpredictPng(data: Uint8Array, colors: number, columns: number, rows: number): Uint8Array | null {
  const bpp = colors; // 8 bit/kênh
  const rowLen = colors * columns;
  if (data.length < (rowLen + 1) * rows) return null;
  const out = new Uint8Array(rowLen * rows);
  for (let y = 0; y < rows; y++) {
    const type = data[y * (rowLen + 1)]!;
    const src = y * (rowLen + 1) + 1;
    const dst = y * rowLen;
    const prev = dst - rowLen;
    for (let x = 0; x < rowLen; x++) {
      const raw = data[src + x]!;
      const a = x >= bpp ? out[dst + x - bpp]! : 0;
      const b = y > 0 ? out[prev + x]! : 0;
      const c = x >= bpp && y > 0 ? out[prev + x - bpp]! : 0;
      let v: number;
      switch (type) {
        case 0:
          v = raw;
          break;
        case 1:
          v = raw + a;
          break;
        case 2:
          v = raw + b;
          break;
        case 3:
          v = raw + ((a + b) >> 1);
          break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          v = raw + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default:
          return null;
      }
      out[dst + x] = v & 0xff;
    }
  }
  return out;
}

/** Tỉ lệ thu nhỏ (≤ 1) để ảnh không vượt DPI mục tiêu so với cạnh dài trang (point). */
export function downscaleFactor(width: number, height: number, pageLongSidePt: number, dpi: number): number {
  const maxPx = Math.max(64, Math.round((pageLongSidePt / 72) * dpi));
  const longest = Math.max(width, height);
  return longest > maxPx ? maxPx / longest : 1;
}

function nameOf(o: PDFObject | undefined): string | null {
  return o instanceof PDFName ? o.decodeText() : null;
}
function numOf(o: PDFObject | undefined): number | null {
  return o instanceof PDFNumber ? o.asNumber() : null;
}

/** Ghi nhận cạnh dài lớn nhất của trang chứa mỗi ảnh (kể cả ảnh nằm trong Form XObject). */
function mapImagesToPages(doc: PDFDocument): Map<PDFRef, number> {
  const ctx = doc.context;
  const result = new Map<PDFRef, number>();
  const visitResources = (res: PDFDict | undefined, longSide: number, seen: Set<PDFRef>, depth: number) => {
    if (!res || depth > 8) return;
    const xobjs = res.lookupMaybe(N('XObject'), PDFDict);
    if (!xobjs) return;
    for (const v of xobjs.values()) {
      if (!(v instanceof PDFRef) || seen.has(v)) continue;
      seen.add(v);
      const obj = ctx.lookup(v);
      if (!(obj instanceof PDFStream)) continue;
      const sub = nameOf(obj.dict.get(N('Subtype')));
      if (sub === 'Image') result.set(v, Math.max(result.get(v) ?? 0, longSide));
      else if (sub === 'Form') visitResources(obj.dict.lookupMaybe(N('Resources'), PDFDict), longSide, seen, depth + 1);
    }
  };
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    visitResources(page.node.Resources(), Math.max(width, height), new Set(), 0);
  }
  return result;
}

/** Số kênh màu của ảnh nếu là RGB/xám đơn giản; null nếu không chắc chắn. */
function simpleChannels(doc: PDFDocument, dict: PDFDict): 1 | 3 | null {
  const cs = doc.context.lookup(dict.get(N('ColorSpace')));
  const name = nameOf(cs);
  if (name === 'DeviceRGB') return 3;
  if (name === 'DeviceGray') return 1;
  if (cs instanceof PDFArray && cs.size() === 2 && nameOf(cs.get(0)) === 'ICCBased') {
    const icc = doc.context.lookup(cs.get(1));
    if (icc instanceof PDFStream) {
      const n = numOf(icc.dict.get(N('N')));
      if (n === 3) return 3;
      if (n === 1) return 1;
    }
  }
  return null;
}

function singleFilter(dict: PDFDict): string | null | undefined {
  const f = dict.get(N('Filter'));
  if (f === undefined) return undefined;
  if (f instanceof PDFName) return f.decodeText();
  if (f instanceof PDFArray && f.size() === 1) return nameOf(f.get(0));
  return null; // chuỗi nhiều bộ lọc: bỏ qua
}

/** Có thể thay ảnh này không (không mặt nạ, không Decode, 8 bit). */
function eligibleImage(dict: PDFDict): boolean {
  if (dict.has(N('SMask')) || dict.has(N('Mask')) || dict.has(N('Decode'))) return false;
  const smaskInData = numOf(dict.get(N('SMaskInData')));
  if (smaskInData) return false;
  const im = dict.get(N('ImageMask'));
  if (im && im.toString() === 'true') return false;
  if (numOf(dict.get(N('BitsPerComponent'))) !== 8) return false;
  return true;
}

function canUseCanvas(): boolean {
  try {
    return typeof OffscreenCanvas !== 'undefined' && !!new OffscreenCanvas(1, 1).getContext('2d');
  } catch {
    return false;
  }
}

async function encodeJpeg(src: CanvasImageSource, w: number, h: number, tw: number, th: number, quality: number) {
  const canvas = new OffscreenCanvas(tw, th);
  const g = canvas.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, tw, th);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, w, h, 0, 0, tw, th);
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
  return new Uint8Array(await blob.arrayBuffer());
}

/** Đọc dữ liệu pixel thô của ảnh Flate (đã bỏ predictor). */
function flatePixels(stream: PDFRawStream, w: number, h: number, ch: number): Uint8Array | null {
  let raw: Uint8Array;
  try {
    raw = unzlibSync(stream.contents);
  } catch {
    try {
      raw = inflateSync(stream.contents);
    } catch {
      return null;
    }
  }
  const parms = stream.dict.lookupMaybe(N('DecodeParms'), PDFDict);
  const predictor = parms ? (numOf(parms.get(N('Predictor'))) ?? 1) : 1;
  if (predictor >= 10) {
    const colors = numOf(parms?.get(N('Colors'))) ?? 1;
    const columns = numOf(parms?.get(N('Columns'))) ?? 1;
    const bpc = numOf(parms?.get(N('BitsPerComponent'))) ?? 8;
    if (colors !== ch || columns !== w || bpc !== 8) return null;
    return unpredictPng(raw, ch, w, h);
  }
  if (predictor !== 1) return null; // TIFF predictor: bỏ qua
  return raw.length >= w * h * ch ? raw : null;
}

function toRgba(px: Uint8Array, w: number, h: number, ch: 1 | 3): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0, k = 0; i < w * h; i++, j += ch, k += 4) {
    if (ch === 3) {
      out[k] = px[j]!;
      out[k + 1] = px[j + 1]!;
      out[k + 2] = px[j + 2]!;
    } else {
      out[k] = out[k + 1] = out[k + 2] = px[j]!;
    }
    out[k + 3] = 255;
  }
  return out;
}

/** Nén lại ảnh trong tài liệu (sửa trực tiếp `doc`). */
export async function compressImages(
  doc: PDFDocument,
  level: CompressLevel,
  progress: (v: number) => void,
): Promise<CompressStats> {
  const { dpi, quality } = LEVEL_SETTINGS[level];
  const ctx = doc.context;
  const stats: CompressStats = { images: 0, imagesReplaced: 0, streamsCompressed: 0, imageSupport: canUseCanvas() };
  const pageOf = mapImagesToPages(doc);
  const objects = ctx.enumerateIndirectObjects();

  // Gom ứng viên trước để báo tiến độ chính xác
  const images: [PDFRef, PDFRawStream][] = [];
  for (const [ref, obj] of objects) {
    if (!(obj instanceof PDFRawStream)) continue;
    const dict = obj.dict;
    if (nameOf(dict.get(N('Subtype'))) === 'Image') {
      stats.images++;
      images.push([ref, obj]);
      continue;
    }
    // Stream chưa nén (nội dung trang, font…) → Flate, trừ Metadata (XMP nên để dạng thô) và XRef.
    const type = nameOf(dict.get(N('Type')));
    if (dict.has(N('Filter')) || type === 'Metadata' || type === 'XRef' || obj.contents.length < 512) continue;
    const z = zlibSync(obj.contents, { level: 6 });
    if (z.length < obj.contents.length * 0.95) {
      obj.dict.set(N('Filter'), N('FlateDecode'));
      obj.dict.delete(N('DecodeParms'));
      obj.updateContents(z);
      stats.streamsCompressed++;
    }
  }

  if (!stats.imageSupport) return stats;

  for (let idx = 0; idx < images.length; idx++) {
    const [ref, stream] = images[idx]!;
    progress(idx / images.length);
    try {
      const replaced = await recompressOne(doc, ref, stream, pageOf.get(ref) ?? A4_LONG_SIDE, dpi, quality);
      if (replaced) stats.imagesReplaced++;
    } catch {
      // Ảnh lỗi/không decode được: giữ nguyên, không làm hỏng cả tài liệu.
    }
  }
  progress(1);
  return stats;
}

async function recompressOne(
  doc: PDFDocument,
  ref: PDFRef,
  stream: PDFRawStream,
  pageLongSide: number,
  dpi: number,
  quality: number,
): Promise<boolean> {
  const dict = stream.dict;
  if (!eligibleImage(dict)) return false;
  const w = numOf(dict.get(N('Width')));
  const h = numOf(dict.get(N('Height')));
  if (!w || !h || w < 16 || h < 16 || w * h > LIMITS.maxImagePixels) return false;
  const ch = simpleChannels(doc, dict);
  if (!ch) return false;
  const filter = singleFilter(dict);
  const original = stream.contents.length;
  if (original < 8 * 1024) return false; // ảnh nhỏ: không đáng
  const f = downscaleFactor(w, h, pageLongSide, dpi);
  const tw = Math.max(1, Math.round(w * f));
  const th = Math.max(1, Math.round(h * f));
  if (tw > LIMITS.maxCanvasSide || th > LIMITS.maxCanvasSide) return false;

  let jpeg: Uint8Array | null;
  if (filter === 'DCTDecode') {
    if (dict.has(N('DecodeParms'))) return false; // ColorTransform đặc biệt
    const info = readJpegInfo(stream.contents);
    // Chỉ JPEG 1/3 kênh, không xoay EXIF (trình xem PDF bỏ qua EXIF, trình duyệt thì không)
    if (!info || info.orientation !== 1 || (info.components !== 1 && info.components !== 3)) return false;
    if (info.width !== w || info.height !== h) return false;
    const bmp = await createImageBitmap(new Blob([stream.contents as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }), {
      imageOrientation: 'none',
    });
    try {
      if (bmp.width !== w || bmp.height !== h) return false;
      jpeg = await encodeJpeg(bmp, w, h, tw, th, quality);
    } finally {
      bmp.close();
    }
  } else if (filter === 'FlateDecode' && original >= 32 * 1024) {
    const px = flatePixels(stream, w, h, ch);
    if (!px) return false;
    const canvas = new OffscreenCanvas(w, h);
    const g = canvas.getContext('2d');
    if (!g) return false;
    g.putImageData(new ImageData(toRgba(px, w, h, ch), w, h), 0, 0);
    jpeg = await encodeJpeg(canvas, w, h, tw, th, quality);
    canvas.width = canvas.height = 0;
  } else {
    return false;
  }
  if (!jpeg || jpeg.length >= original * 0.95) return false;

  // Ảnh mới: giữ các khoá phụ (Intent, Interpolate, Metadata…), thay khoá mô tả dữ liệu.
  const ctx = doc.context;
  const replace = new Set(['Filter', 'DecodeParms', 'Length', 'Width', 'Height', 'BitsPerComponent', 'ColorSpace']);
  const extra: Record<string, PDFObject> = {};
  for (const [k, v] of dict.entries()) if (!replace.has(k.decodeText())) extra[k.decodeText()] = v;
  // Canvas luôn xuất JPEG 3 kênh → ảnh xám chuyển thành DeviceRGB; ảnh ICC RGB giữ profile.
  const colorSpace = ch === 3 ? dict.get(N('ColorSpace'))! : N('DeviceRGB');
  const next = ctx.stream(jpeg, {
    ...extra,
    Type: 'XObject',
    Subtype: 'Image',
    Width: tw,
    Height: th,
    BitsPerComponent: 8,
    ColorSpace: colorSpace,
    Filter: 'DCTDecode',
  });
  ctx.assign(ref, next);
  return true;
}
